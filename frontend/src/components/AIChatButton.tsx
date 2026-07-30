import { BASE } from "../api-client";

export default function AIChatButton() {
  return (
    <button className="ai-chat-btn" type="button" aria-label="AI Chat">
      <img
        src={`${BASE}/icons/group-2061.svg`}
        alt=""
        width="28"
        height="28"
        style={{ filter: "brightness(0) invert(1)" }}
      />
    </button>
  );
}
