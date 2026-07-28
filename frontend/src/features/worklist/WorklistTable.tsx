import { ChevronDown } from "lucide-react";

import type { WorklistTaskResponse } from "../../types";
import { truncate } from "../../utils/truncate";
import { CompleteTaskButton } from "./CompleteTaskButton";
import { TaskStatusBadge } from "./TaskStatusBadge";

interface WorklistTableProps {
  tasks: WorklistTaskResponse[];
  onCompleted: () => void;
}

export function WorklistTable({ tasks, onCompleted }: WorklistTableProps) {
  return (
    <div className="data-card">
      <table className="worklist-table">
        <thead>
          <tr>
            {['Client', 'Project', 'Step', 'Task', 'Status', 'Action'].map((heading) => (
              <th key={heading} scope="col">
                <button className="sort-button" type="button">
                  <span>{heading}</span>
                  {heading !== "Action" ? <ChevronDown size={14} aria-hidden="true" /> : null}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td title={task.client}>{truncate(task.client, 24)}</td>
              <td title={task.project}>{truncate(task.project, 28)}</td>
              <td title={task.step}>{truncate(task.step, 28)}</td>
              <td title={task.task}>{truncate(task.task, 28)}</td>
              <td><TaskStatusBadge status={task.status} /></td>
              <td><CompleteTaskButton taskId={task.id} canMarkCompleted={task.canMarkCompleted} onCompleted={onCompleted} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
