interface StatusBadgeProps {
  status: string;
  statusClass: string;
}

export default function StatusBadge({ status, statusClass }: StatusBadgeProps) {
  return (
    <div className="status-container">
      <span className={`status-dot ${statusClass}`} />
      <span className="status-text">{status}</span>
    </div>
  );
}
