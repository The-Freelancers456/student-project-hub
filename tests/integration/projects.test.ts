import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { toProjectData, projectSchema } from "../../src/features/projects/schemas";
import { listProjectInvitations } from "../../src/features/projects/server/member-repository";
import * as members from "../../src/features/projects/server/member-service";
import {
  findProjectBySlug,
  listActivity,
  listNotes,
} from "../../src/features/projects/server/project-repository";
import * as projects from "../../src/features/projects/server/project-service";
import type { ProjectRole } from "../../src/features/projects/policy";
import { db } from "../../src/server/db";
import { waitForMailLink } from "../support/mail";

const outbox = process.env.MAIL_OUTBOX_DIR!;
const created: string[] = [];

const projectData = (title: string) =>
  toProjectData(
    projectSchema.parse({
      title,
      summary: "",
      problem: "",
      startDate: "",
      dueDate: "",
      repositoryUrl: "",
      technologies: "React, PostgreSQL",
    }),
  );

async function person(emailVerified = true) {
  const email = `proj-${randomUUID()}@example.test`;
  const user = await db.user.create({ data: { name: "Asha", email, emailVerified } });
  created.push(user.id);
  return { id: user.id, name: user.name, email, emailVerified };
}

type Person = Awaited<ReturnType<typeof person>>;

const newProject = async (owner: Person) =>
  projects.createProject(owner.id, projectData(`Project ${randomUUID()}`));

const tokenFor = async (email: string) =>
  new URL(await waitForMailLink(outbox, email, /Invitation/)).pathname.split("/").at(-1)!;

const pendingId = async (projectId: string, email: string) =>
  (await listProjectInvitations(projectId)).find((item) => item.email === email)!.id;

async function join(projectId: string, inviter: Person, role: ProjectRole) {
  const joiner = await person();
  await members.invite(inviter, projectId, { email: joiner.email, role });
  await members.acceptInvitation(joiner, await pendingId(projectId, joiner.email));
  return joiner;
}

const note = { title: "Meeting", body: "Line one\nLine two" };
const milestone = { title: "Review", description: null, dueDate: null, status: "PENDING" as const };

afterAll(async () => {
  await db.project.deleteMany({ where: { members: { some: { userId: { in: created } } } } });
  await db.user.deleteMany({ where: { id: { in: created } } });
  await db.rateLimit.deleteMany({ where: { key: { startsWith: "public:invite" } } });
  await db.$disconnect();
});

describe("project access", () => {
  it("is invisible and read-only to outsiders", async () => {
    const owner = await person();
    const outsider = await person();
    const { id, slug } = await newProject(owner);

    expect(await findProjectBySlug(slug, outsider.id)).toBeNull();
    const attempts = [
      projects.editProject(outsider.id, id, projectData("Taken over")),
      projects.changeStatus(outsider.id, id, "COMPLETED"),
      projects.deleteProject(outsider.id, id, "anything"),
      projects.addNote(outsider.id, id, note),
      projects.addMilestone(outsider.id, id, milestone),
      members.invite(outsider, id, { email: outsider.email, role: "MEMBER" }),
      members.changeRole(outsider.id, id, owner.id, "MEMBER"),
      members.removeMember(outsider.id, id, owner.id),
    ];
    // Attached together, so no rejection is left unhandled while others are awaited.
    await Promise.all(attempts.map((attempt) => expect(attempt).rejects.toThrow("not found")));
  });

  it("does not let an item ID from another project be used", async () => {
    const owner = await person();
    const attacker = await person();
    const target = await newProject(owner);
    const own = await newProject(attacker);
    await projects.addNote(owner.id, target.id, note);
    await projects.addMilestone(owner.id, target.id, milestone);
    const noteId = (await listNotes(target.id))[0]!.id;
    const milestoneId = (await db.milestone.findFirstOrThrow({ where: { projectId: target.id } }))
      .id;

    const attempts = [
      projects.editNote(attacker.id, own.id, noteId, note),
      projects.removeNote(attacker.id, own.id, noteId),
      projects.editMilestone(attacker.id, own.id, milestoneId, milestone),
      projects.removeMilestone(attacker.id, own.id, milestoneId),
    ];
    await Promise.all(attempts.map((attempt) => expect(attempt).rejects.toThrow("not found")));
    expect((await listNotes(target.id))[0]!.plainText).toBe(note.body);
  });

  it("enforces roles", async () => {
    const owner = await person();
    const { id } = await newProject(owner);
    const member = await join(id, owner, "MEMBER");
    const reviewer = await join(id, owner, "REVIEWER");
    const leader = await join(id, owner, "LEADER");

    await expect(projects.addNote(reviewer.id, id, note)).rejects.toThrow("role");
    await expect(projects.editProject(member.id, id, projectData("Nope"))).rejects.toThrow("role");
    await expect(
      members.invite(member, id, { email: "x@example.test", role: "MEMBER" }),
    ).rejects.toThrow("role");
    await expect(members.changeRole(leader.id, id, leader.id, "OWNER")).rejects.toThrow("role");
    await expect(members.removeMember(leader.id, id, owner.id)).rejects.toThrow("role");
    await expect(
      members.invite(leader, id, { email: "y@example.test", role: "LEADER" }),
    ).rejects.toThrow("role");

    await projects.addNote(owner.id, id, note);
    const noteId = (await listNotes(id))[0]!.id;
    await expect(projects.editNote(member.id, id, noteId, note)).rejects.toThrow("role");
    await projects.editNote(leader.id, id, noteId, { ...note, body: "Moderated" });
  });

  it("hides a deleted project and requires the exact title", async () => {
    const owner = await person();
    const { id, slug } = await newProject(owner);
    const { title } = (await findProjectBySlug(slug, owner.id))!;

    await expect(projects.deleteProject(owner.id, id, "wrong")).rejects.toThrow("exactly");
    await projects.deleteProject(owner.id, id, title);
    expect(await findProjectBySlug(slug, owner.id)).toBeNull();
    await expect(projects.addNote(owner.id, id, note)).rejects.toThrow("not found");
  });
});

describe("membership rules", () => {
  it("always keeps an owner, even when two owners leave at once", async () => {
    const owner = await person();
    const { id } = await newProject(owner);
    await expect(members.removeMember(owner.id, id, owner.id)).rejects.toThrow("owner");
    await expect(members.changeRole(owner.id, id, owner.id, "MEMBER")).rejects.toThrow("owner");

    const second = await join(id, owner, "MEMBER");
    await members.changeRole(owner.id, id, second.id, "OWNER");
    const results = await Promise.allSettled([
      members.removeMember(owner.id, id, owner.id),
      members.removeMember(second.id, id, second.id),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await db.projectMember.count({ where: { projectId: id, role: "OWNER" } })).toBe(1);
  });

  it("allows one guide", async () => {
    const owner = await person();
    const { id } = await newProject(owner);
    await join(id, owner, "GUIDE");
    await expect(
      members.invite(owner, id, { email: "g2@example.test", role: "GUIDE" }),
    ).rejects.toThrow("guide");
  });
});

describe("invitations", () => {
  it("work only for the invited, verified address, once", async () => {
    const owner = await person();
    const { id } = await newProject(owner);
    const invitee = await person();
    const stranger = await person();
    await members.invite(owner, id, { email: invitee.email, role: "MEMBER" });
    const token = await tokenFor(invitee.email);
    const invitationId = await pendingId(id, invitee.email);

    const stored = await db.invitation.findUniqueOrThrow({ where: { id: invitationId } });
    expect(stored.tokenHash).not.toBe(token);
    expect((await members.invitationByToken(stranger, token)).state).toBe("other-account");
    expect(await members.invitationsFor({ ...invitee, emailVerified: false })).toEqual([]);
    await expect(members.acceptInvitation(stranger, invitationId)).rejects.toThrow("available");
    await expect(
      members.acceptInvitation({ ...invitee, emailVerified: false }, invitationId),
    ).rejects.toThrow("available");

    await members.acceptInvitation(invitee, invitationId);
    expect((await members.invitationByToken(invitee, token)).state).toBe("invalid");
    await expect(members.acceptInvitation(invitee, invitationId)).rejects.toThrow("available");
  });

  it("stop working when revoked, expired, replaced or the inviter loses the right", async () => {
    const owner = await person();
    const { id } = await newProject(owner);
    const invitee = await person();
    const invite = async (inviter: Person) => {
      await members.invite(inviter, id, { email: invitee.email, role: "MEMBER" });
      return pendingId(id, invitee.email);
    };
    const refused = (invitationId: string) =>
      expect(members.acceptInvitation(invitee, invitationId)).rejects.toThrow("available");

    const first = await invite(owner);
    const second = await invite(owner);
    await refused(first);

    await members.revokeInvitation(owner.id, id, second);
    await refused(second);

    const third = await invite(owner);
    await db.invitation.update({ where: { id: third }, data: { expiresAt: new Date(0) } });
    await refused(third);

    const leader = await join(id, owner, "LEADER");
    const fourth = await invite(leader);
    await members.removeMember(owner.id, id, leader.id);
    await refused(fourth);
    expect(await db.projectMember.count({ where: { projectId: id, userId: invitee.id } })).toBe(0);
  });

  it("record history without exposing addresses", async () => {
    const owner = await person();
    const { id } = await newProject(owner);
    await members.invite(owner, id, { email: "private@example.test", role: "MEMBER" });
    const history = await listActivity(id);
    expect(history.map((entry) => entry.action)).toEqual(["member.invited", "project.created"]);
    expect(JSON.stringify(history)).not.toContain("private@example.test");
  });
});
