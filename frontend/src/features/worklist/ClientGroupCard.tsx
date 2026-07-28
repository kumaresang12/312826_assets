import type { ClientGroupResponse } from "../../types";
import { formatProjectTaskCount } from "../../utils/formatCounts";
import { ProjectGroupSection } from "./ProjectGroupSection";

interface ClientGroupCardProps {
  client: ClientGroupResponse;
  onCompleted: () => void;
}

export function ClientGroupCard({ client, onCompleted }: ClientGroupCardProps) {
  return (
    <section className="client-group">
      <header className="client-group-header">
        <span className="client-name" title={client.client}>{client.client}</span>
        <span className="group-count">{formatProjectTaskCount(client.projectCount, client.taskCount)}</span>
      </header>
      {client.projects.map((project) => (
        <ProjectGroupSection key={`${client.client}-${project.project}`} project={project} onCompleted={onCompleted} />
      ))}
    </section>
  );
}
