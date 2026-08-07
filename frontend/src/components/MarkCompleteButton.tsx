import { useState } from 'react';
import { Check } from 'lucide-react';
import { updateTaskStatus } from '../api-client';
import type { Task } from '../types';

interface MarkCompleteButtonProps {
  task: Task;
  onStatusChange: (taskId: string, newStatus: 'Completed') => void;
}

export default function MarkCompleteButton({ task, onStatusChange }: MarkCompleteButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!task.canComplete || task.status === 'Completed') {
    return null;
  }

  const handleClick = async () => {
    setIsLoading(true);
    setError(null);

    try {
      await updateTaskStatus(task.id, { status: 'Completed' });
      onStatusChange(task.id, 'Completed');
    } catch (err) {
      setError('Failed to update');
      console.error('Failed to mark task as completed:', err);
      // Reset error after 3 seconds
      setTimeout(() => setError(null), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      className={`action-btn ${isLoading ? 'loading' : ''}`}
      onClick={handleClick}
      disabled={isLoading}
      title={error || 'Mark as Completed'}
    >
      {!isLoading && <Check size={14} />}
      <span>{error || 'Mark as Completed'}</span>
    </button>
  );
}
