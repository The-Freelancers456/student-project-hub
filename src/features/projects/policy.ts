export const PROJECT_ROLES = ["OWNER", "LEADER", "MEMBER", "GUIDE", "REVIEWER"] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

const permissions = {
  "project.update": ["OWNER", "LEADER"],
  "project.status": ["OWNER", "LEADER", "GUIDE"],
  "project.delete": ["OWNER"],
  "milestone.manage": ["OWNER", "LEADER", "GUIDE"],
  "note.write": ["OWNER", "LEADER", "MEMBER", "GUIDE"],
  "note.moderate": ["OWNER", "LEADER"],
  "member.manage": ["OWNER", "LEADER"],
  "task.write": ["OWNER", "LEADER", "MEMBER"],
  "task.delete": ["OWNER", "LEADER"],
  "comment.write": ["OWNER", "LEADER", "MEMBER", "GUIDE"],
  "comment.moderate": ["OWNER", "LEADER"],
} satisfies Record<string, ProjectRole[]>;

export type Permission = keyof typeof permissions;

export const can = (role: ProjectRole, permission: Permission) =>
  (permissions[permission] as ProjectRole[]).includes(role);

/** Roles a leader may change or remove. Owners may change anyone. */
const LEADER_MANAGED: ProjectRole[] = ["MEMBER", "REVIEWER"];

export function canRemove(actor: ProjectRole, target: ProjectRole) {
  if (actor === "OWNER") return true;
  return actor === "LEADER" && LEADER_MANAGED.includes(target);
}

export function assignableRoles(actor: ProjectRole, target: ProjectRole): ProjectRole[] {
  if (actor === "OWNER") return [...PROJECT_ROLES];
  return canRemove(actor, target) ? LEADER_MANAGED : [];
}

/** Ownership is handed over to an existing member, never granted by invitation. */
export function invitableRoles(actor: ProjectRole): ProjectRole[] {
  if (actor === "OWNER") return ["MEMBER", "LEADER", "GUIDE", "REVIEWER"];
  if (actor === "LEADER") return ["MEMBER", "GUIDE", "REVIEWER"];
  return [];
}
