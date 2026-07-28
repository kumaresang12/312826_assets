export function formatCount(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function formatProjectTaskCount(projectCount: number, taskCount: number): string {
  return `${formatCount(projectCount, "project")} · ${formatCount(taskCount, "task")}`;
}

export function formatStepTaskCount(stepCount: number, taskCount: number): string {
  return `${formatCount(stepCount, "step")} · ${formatCount(taskCount, "task")}`;
}
