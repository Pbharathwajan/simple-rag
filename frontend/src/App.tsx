import { TopBar } from "./components/TopBar";
import { Toasts } from "./components/ui";
import { Chop } from "./levels/Chop";
import { Embed } from "./levels/Embed";
import { Guide } from "./levels/Guide";
import { HighScore } from "./levels/HighScore";
import { Load } from "./levels/Load";
import { Race } from "./levels/Race";
import { Referee } from "./levels/Referee";
import { StoreProvider, useStore } from "./store";

function Screen() {
  const { level, status } = useStore();
  return (
    <>
      <div className="bg-grid" aria-hidden="true" />
      <TopBar />
      {status && (status.fake_providers || !status.openai_key || !status.typesafe_key) && (
        <div className="mode-banner" role="note">
          {status.fake_providers
            ? "🧪 FAKE MODE: OpenAI and Jev are replaced by local stand-ins (RAG_FAKE_PROVIDERS=true). Numbers are real; models are not."
            : [
                !status.openai_key && "OPENAI_API_KEY is not set: embedding and answers will say so.",
                !status.typesafe_key && "TYPESAFE_API_KEY is not set: the referee keeps the hybrid order.",
              ].filter(Boolean).join(" ")}
        </div>
      )}
      <main className="page">
        {level === "guide" && <Guide />}
        {level === "load" && <Load />}
        {level === "chop" && <Chop />}
        {level === "embed" && <Embed />}
        {level === "race" && <Race />}
        {level === "referee" && <Referee />}
        {level === "score" && <HighScore />}
      </main>
      <Toasts />
    </>
  );
}

export function App() {
  return (
    <StoreProvider>
      <Screen />
    </StoreProvider>
  );
}
