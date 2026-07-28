export function truncate(value: string, maxLength = 24): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, Math.max(maxLength - 1, 0))}…`;
}
