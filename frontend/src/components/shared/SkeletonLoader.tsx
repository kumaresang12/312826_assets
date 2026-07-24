interface SkeletonLoaderProps {
  rows?: number;
  className?: string;
}

export function SkeletonLoader({ rows = 5, className = "" }: SkeletonLoaderProps) {
  return (
    <div className={`skeleton-container ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-row">
          <div className="skeleton skeleton-cell" style={{ width: "15%" }} />
          <div className="skeleton skeleton-cell" style={{ width: "30%" }} />
          <div className="skeleton skeleton-cell" style={{ width: "20%" }} />
          <div className="skeleton skeleton-cell" style={{ width: "15%" }} />
          <div className="skeleton skeleton-cell" style={{ width: "10%" }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card skeleton-card">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-text" />
      <div className="skeleton skeleton-text" style={{ width: "70%" }} />
    </div>
  );
}
