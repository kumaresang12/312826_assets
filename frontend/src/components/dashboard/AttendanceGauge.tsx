interface AttendanceGaugeProps {
  percentage: number;
  threshold?: number;
  size?: number;
}

export function AttendanceGauge({ percentage, threshold = 75, size = 150 }: AttendanceGaugeProps) {
  const isBelowThreshold = percentage < threshold;
  const color = isBelowThreshold ? 'var(--color-danger-600)' : 'var(--color-success-600)';
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="attendance-gauge" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        {/* Background circle */}
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke="var(--color-gray-200)"
          strokeWidth="10"
        />
        {/* Progress circle */}
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 50 50)"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
        {/* Text */}
        <text
          x="50"
          y="50"
          textAnchor="middle"
          dominantBaseline="middle"
          style={{ fontSize: '24px', fontWeight: 700, fill: color }}
        >
          {percentage.toFixed(0)}%
        </text>
      </svg>
      <div className="gauge-label" style={{ marginTop: 'var(--space-2)', textAlign: 'center' }}>
        {isBelowThreshold ? (
          <span style={{ color: 'var(--color-danger-600)', fontSize: 'var(--font-size-sm)' }}>
            Below {threshold}% threshold
          </span>
        ) : (
          <span style={{ color: 'var(--color-success-600)', fontSize: 'var(--font-size-sm)' }}>
            On track
          </span>
        )}
      </div>
    </div>
  );
}
