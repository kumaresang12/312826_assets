/**
 * Floating Action Button for AI Chat
 */

import { BASE } from "../api-client";

export default function FloatingActionButton() {
  return (
    <button className="fab" aria-label="Open AI Chat">
      <img
        src={`${BASE}/icons/group-2061.svg`}
        alt=""
        width={28}
        height={28}
      />
    </button>
  );
}
