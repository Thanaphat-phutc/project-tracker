export function getProjectKey(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 4);
  }
  return title.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 4) || "PROJ";
}

export function getIssueKey(projectKey: string, taskId: string): string {
  const num = parseInt(taskId.replace(/\D/g, "").slice(-3) || "1", 10);
  return `${projectKey}-${num}`;
}
