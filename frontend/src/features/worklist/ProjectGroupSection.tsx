import type { ProjectGroupResponse } from "../../types";
import { formatStepTaskCount } from "../../utils/formatCounts";
import { GroupedTaskRow } from "./GroupedTaskRow";

interface ProjectGroupSectionProps {
  project: ProjectGroupResponse;
  onCompleted: () => void;
}

export function ProjectGroupSection({ project, onCompleted }: ProjectGroupSectionProps) {
  return (
    <section className="project-section">
      <header className="project-section-header">
        <span className="project-name" title={project.project}>{project.project}</span>
        <span className="group-count">{formatStepTaskCount(project.stepCount, project.taskCount)}</span>
      </header>
      <div className="grouped-table-header" role="row">
        <span>Step</span>
        <span>Task</span>
        <span>Status</span>
        <span>Action</span>
      </div>
      {project.tasks.map((task) => (
        <GroupedTaskRow key={task.id} task={task} onCompleted={onCompleted} />
      ))}
    </section>
  );
}
