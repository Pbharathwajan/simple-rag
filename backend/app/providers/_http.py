"""Shared plumbing for outside calls: a time-out, up to 3 attempts with a growing pause, and a count.

Architecture rule 4: every outside call is bounded, retried and counted.
Rule 8: one log line per call (what, how long, tokens), never the text or the keys.
"""

import logging
import time
from dataclasses import dataclass, field

import httpx

log = logging.getLogger("rag.providers")

MAX_ATTEMPTS = 3


class ProviderError(Exception):
    """An outside service failed after all attempts. `message` is plain words for the screen."""

    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass
class CallStats:
    """What one outside call cost: shown on screen (power meter, VAR box)."""

    service: str
    ms: int = 0
    attempts: int = 0
    input_tokens: int = 0
    output_tokens: int = 0
    extra: dict = field(default_factory=dict)


def post_json(service: str, url: str, api_key: str, body: dict, timeout_s: float) -> tuple[dict, CallStats]:
    """POST a JSON body and return (response JSON, stats). Retries on network errors, 429 and 5xx."""
    stats = CallStats(service=service)
    started = time.monotonic()
    last_error = "no attempt made"
    for attempt in range(1, MAX_ATTEMPTS + 1):
        stats.attempts = attempt
        try:
            response = httpx.post(
                url,
                json=body,
                headers={"Authorization": f"Bearer {api_key}"},
                timeout=timeout_s,
            )
            if response.status_code < 400:
                stats.ms = int((time.monotonic() - started) * 1000)
                return response.json(), stats
            last_error = f"{service} answered HTTP {response.status_code}"
            if response.status_code in (401, 403):
                raise ProviderError("bad_key", f"{service} refused the API key (HTTP {response.status_code}).")
            if response.status_code < 500 and response.status_code != 429:
                break  # a client error will not get better by retrying
        except httpx.TimeoutException:
            last_error = f"{service} did not answer within {int(timeout_s)} s"
        except httpx.HTTPError as exc:
            last_error = f"{service} could not be reached ({type(exc).__name__})"
        if attempt < MAX_ATTEMPTS:
            time.sleep(0.5 * 2 ** (attempt - 1))  # 0.5 s, 1 s
    stats.ms = int((time.monotonic() - started) * 1000)
    log.warning("call %s failed after %d attempts in %d ms", service, stats.attempts, stats.ms)
    raise ProviderError("provider_failed", f"{last_error}, after {stats.attempts} attempts.")


def log_call(stats: CallStats) -> None:
    log.info(
        "call %s ms=%d attempts=%d in_tokens=%d out_tokens=%d",
        stats.service, stats.ms, stats.attempts, stats.input_tokens, stats.output_tokens,
    )
