import { BASE } from "../../api-client";

interface PromptLibraryProps {
  onSelect: (prompt: string) => void;
}

const prompts = [
  "Identify the next best move for your client and account",
  "Surface white-space and growth opportunities",
  "Identify next-wave reinvention opportunities in client processes",
];

export function PromptLibrary({ onSelect }: PromptLibraryProps) {
  return (
    <section aria-label="Prompt Library">
      <div className="prompt-library-header">
        <span className="prompt-library-link">Prompt Library <img className="icon" src={`${BASE}/icons/arrow-3-1.svg`} width="14" height="8" alt="" /></span>
      </div>
      <div className="prompt-cards">
        {prompts.map((prompt) => (
          <button className="prompt-card" type="button" key={prompt} onClick={() => onSelect(prompt)}>
            <img className="icon" src={`${BASE}/icons/stars-01.svg`} width="31" height="31" alt="" />
            <span>{prompt}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
