import { useState } from "react";

import { completeTask } from "../../api-client";

interface CompleteTaskButtonProps {
  taskId: string;
  canMarkCompleted: boolean;
  onCompleted: () => void;
}

export function CompleteTaskButton({ taskId, canMarkCompleted, onCompleted }: CompleteTaskButtonProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleComplete() {
    if (!canMarkCompleted || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    try {
      await completeTask(taskId);
      onCompleted();
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!canMarkCompleted) {
    return <button className="complete-button completed" type="button" disabled>Completed</button>;
  }

  return (
    <button className="complete-button" type="button" onClick={handleComplete} disabled={isSubmitting}>
      {isSubmitting ? "Completing..." : "Mark as Completed"}
    </button>
  );
}
