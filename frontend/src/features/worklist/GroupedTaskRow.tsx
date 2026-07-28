import type { GroupedTaskResponse } from "../../types";
import { truncate } from "../../utils/truncate";
import { CompleteTaskButton } from "./CompleteTaskButton";
import { TaskStatusBadge } from "./TaskStatusBadge";

interface GroupedTaskRowProps {
  task: GroupedTaskResponse;
  onCompleted: () => void;
}

export function GroupedTaskRow({ task, onCompleted }: GroupedTaskRowProps) {
  return (
    <div className="grouped-task-row" role="row">
      <span className="truncate" title={task.step}>{truncate(task.step, 34)}</span>
      <span className="truncate" title={task.task}>{truncate(task.task, 28)}</span>
      <TaskStatusBadge status={task.status} />
      <CompleteTaskButton taskId={task.id} canMarkCompleted={task.canMarkCompleted} onCompleted={onCompleted} />
    </div>
  );
}
