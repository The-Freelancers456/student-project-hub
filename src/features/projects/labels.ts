import type { ProjectRole } from "./policy";

export const PROJECT_STATUSES = [
  "IDEA",
  "PROPOSAL",
  "APPROVED",
  "IN_PROGRESS",
  "REVIEW",
  "SUBMITTED",
  "COMPLETED",
  "ARCHIVED",
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const MILESTONE_STATUSES = ["PENDING", "IN_PROGRESS", "COMPLETED", "MISSED"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

/** "IN_PROGRESS" to "In progress". */
export const label = (value: string) =>
  value === "TODO" ? "To do" : value.charAt(0) + value.slice(1).toLowerCase().replaceAll("_", " ");

export const roleDescriptions: Record<ProjectRole, string> = {
  OWNER: "Full control, including deleting the project",
  LEADER: "Edits the project and manages members",
  MEMBER: "Works on the project and writes notes",
  GUIDE: "Reviews work, sets status and milestones",
  REVIEWER: "Read-only access",
};

const verbs: Record<string, string> = {
  "project.created": "created the project",
  "project.updated": "updated the project details",
  "project.status": "changed the status to",
  "milestone.created": "added the milestone",
  "milestone.updated": "updated the milestone",
  "milestone.deleted": "deleted the milestone",
  "note.created": "added the note",
  "note.updated": "edited the note",
  "note.deleted": "deleted the note",
  "member.invited": "sent an invitation for the role",
  "member.joined": "joined as",
  "member.role": "changed a role:",
  "member.removed": "removed",
  "member.left": "left the project",
  "task.created": "created the task",
  "task.updated": "updated the task",
  "task.moved": "moved",
  "task.deleted": "deleted the task",
  "task.commented": "commented on",
};

export function describeActivity(action: string, changes: unknown) {
  const subject =
    changes && typeof changes === "object" && "subject" in changes
      ? String(changes.subject)
      : undefined;
  return [verbs[action] ?? action, subject].filter(Boolean).join(" ");
}
