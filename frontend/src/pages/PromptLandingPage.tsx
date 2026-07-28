import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { createChat } from "../api-client";
import { PromptComposer } from "../features/prompt/PromptComposer";
import { PromptLibrary } from "../features/prompt/PromptLibrary";

interface PromptInputState {
  prompt: string;
}

export function PromptLandingPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<PromptInputState>({ prompt: "" });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitPrompt() {
    const prompt = form.prompt.trim();
    if (!prompt) {
      setError("Prompt is required");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await createChat(prompt);
      navigate("/worklist");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create chat");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="prompt-page">
      <div className="prompt-center">
        <div className="hero-row">
          <h1 className="hero-title">Reinvent</h1>
          <span className="hero-kicker">What's Next.</span>
        </div>
        <PromptLibrary onSelect={(prompt) => setForm({ prompt })} />
        <PromptComposer
          value={form.prompt}
          error={error}
          isSubmitting={isSubmitting}
          onChange={(prompt) => setForm({ prompt })}
          onSubmit={submitPrompt}
        />
      </div>
    </div>
  );
}
