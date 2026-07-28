import { ChevronDown, Send } from "lucide-react";

import { BASE } from "../../api-client";

interface PromptComposerProps {
  value: string;
  error: string | null;
  isSubmitting: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function PromptComposer({ value, error, isSubmitting, onChange, onSubmit }: PromptComposerProps) {
  return (
    <form
      className="prompt-composer"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="visually-hidden" htmlFor="prompt-input">Ask anything</label>
      <textarea
        id="prompt-input"
        className="prompt-input"
        placeholder="Ask anything"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
      />
      <div className="prompt-actions">
        <div className="prompt-selectors">
          <span className="selector-pill">Agent <ChevronDown size={18} /></span>
          <span className="selector-pill">Auto <ChevronDown size={18} /></span>
        </div>
        <div className="prompt-buttons">
          <button className="round-icon-button" type="button" aria-label="Add attachment">
            <img className="icon" src={`${BASE}/icons/plus.svg`} width="20" height="20" alt="" />
          </button>
          <button className="round-icon-button" type="button" aria-label="Use microphone">
            <img className="icon" src={`${BASE}/icons/microphone-01.svg`} width="20" height="20" alt="" />
          </button>
          <button className="primary-send-button" type="submit" disabled={isSubmitting} aria-label="Submit prompt">
            <Send size={16} />
          </button>
        </div>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}
