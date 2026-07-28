import type { CSSProperties } from "react";

interface AvatarProps {
  initials: string;
  color: string;
  size?: "sm" | "md" | "lg";
  pending?: boolean;
  style?: CSSProperties;
}

export default function Avatar({
  initials,
  color,
  size = "md",
  pending = false,
  style,
}: AvatarProps) {
  if (pending) {
    return (
      <div className={`avatar ${size} pending`} style={style}>
        ?
      </div>
    );
  }

  return (
    <div
      className={`avatar ${size}`}
      style={{ background: color, ...style }}
    >
      {initials}
    </div>
  );
}
