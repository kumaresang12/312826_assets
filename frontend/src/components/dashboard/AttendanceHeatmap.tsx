interface AttendanceHeatmapItem {
  class_id: string;
  class_name: string;
  section_id: string;
  section_name: string;
  attendance_percentage: number;
  color: string;
}

interface AttendanceHeatmapProps {
  data: AttendanceHeatmapItem[];
}

export function AttendanceHeatmap({ data }: AttendanceHeatmapProps) {
  const getColor = (percentage: number) => {
    if (percentage >= 90) return 'var(--color-success-500)';
    if (percentage >= 75) return 'var(--color-success-300)';
    if (percentage >= 60) return 'var(--color-warning-400)';
    return 'var(--color-danger-400)';
  };

  if (data.length === 0) {
    return <p className="text-muted">No attendance data available</p>;
  }

  return (
    <div className="heatmap-grid">
      {data.map((item, index) => (
        <div
          key={index}
          className="heatmap-cell"
          style={{ backgroundColor: getColor(item.attendance_percentage) }}
          title={`${item.class_name} ${item.section_name}: ${item.attendance_percentage.toFixed(1)}%`}
        >
          <span className="heatmap-label">{item.class_name}</span>
          <span className="heatmap-section">{item.section_name}</span>
          <span className="heatmap-value">{item.attendance_percentage.toFixed(0)}%</span>
        </div>
      ))}
    </div>
  );
}
