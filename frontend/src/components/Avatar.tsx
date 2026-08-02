interface AvatarProps {
  initials: string;
  color?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}

export default function Avatar({ initials, color = "#818CF8", size = "sm" }: AvatarProps) {
  return (
    <div
      className={`avatar avatar-${size}`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  );
}

export function getInitials(name: string): string {
  const parts = name.split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}
