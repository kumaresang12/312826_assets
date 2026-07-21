interface AvatarProps {
  initials: string;
  color: string;
  size?: "sm" | "md" | "lg";
}

export function Avatar({ initials, color, size = "md" }: AvatarProps) {
  const sizeClass = size === "sm" ? "avatar-sm" : size === "lg" ? "avatar-lg" : "";
  
  return (
    <div
      className={`avatar ${sizeClass}`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  );
}

interface AvatarStackProps {
  members: Array<{ initials: string; avatar_color: string }>;
  max?: number;
}

export function AvatarStack({ members, max = 3 }: AvatarStackProps) {
  const visible = members.slice(0, max);
  const overflow = members.length - max;

  return (
    <div className="avatar-stack">
      {visible.map((member, index) => (
        <Avatar
          key={index}
          initials={member.initials}
          color={member.avatar_color}
          size="sm"
        />
      ))}
      {overflow > 0 && (
        <div className="avatar avatar-sm avatar-overflow">
          +{overflow}
        </div>
      )}
    </div>
  );
}
