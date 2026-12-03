import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { projectSchema, toProjectData } from "../../src/features/projects/schemas";
import { listProjectInvitations } from "../../src/features/projects/server/member-repository";
import * as members from "../../src/features/projects/server/member-service";
import * as projects from "../../src/features/projects/server/project-service";
import type { ProjectRole } from "../../src/features/projects/policy";
import { byRank } from "../../src/features/tasks/ordering";
import { taskSchema, type TaskInput } from "../../src/features/tasks/schemas";
import { findTaskByNumber, listTasks } from "../../src/features/tasks/server/task-repository";
import * as tasks from "../../src/features/tasks/server/task-service";
import { db } from "../../src/server/db";

const created: string[] = [];

async function person(name = "Asha") {
  const email = `task-${randomUUID()}@example.test`;
  const user = await db.user.create({ data: { name, email, emailVerified: true } });
  created.push(user.id);
  return { id: user.id, name, email, emailVerified: true };
}

type Person = Awaited<ReturnType<typeof person>>;

async function setup() {
  const owner = await person();
  const { id } = await projects.createProject(
    owner.id,
    toProjectData(
      projectSchema.parse({
        title: `Tasks ${randomUUID()}`,
        summary: "",
        problem: "",
        startDate: "",
        dueDate: "",
        repositoryUrl: "",
        technologies: "",
      }),
    ),
  );
  return { owner, projectId: id };
}

async function join(projectId: string, owner: Person, role: ProjectRole, name?: string) {
  const joiner = await person(name);
  await members.invite(owner, projectId, { email: joiner.email, role });
  const invitation = (await listProjectInvitations(projectId)).find(
    (item) => item.email === joiner.email,
  )!;
  await members.acceptInvitation(joiner, invitation.id);
  return joiner;
}

const values = (override: Partial<TaskInput> = {}) =>
  taskSchema.parse({
    title: "Write tests",
    description: "",
    status: "TODO",
    priority: "NONE",
    startDate: "",
    dueDate: "",
    recurrence: "NONE",
    milestoneId: "",
    assigneeIds: [],
    ...override,
  });

const create = (userId: string, projectId: string, override?: Partial<TaskInput>) =>
  tasks.createTask(userId, projectId, values(override), "Asia/Kolkata");

const refusedAll = (attempts: Array<Promise<unknown>>, message: string) =>
  Promise.all(attempts.map((attempt) => expect(attempt).rejects.toThrow(message)));

const notices = (userId: string) =>
  db.notification.findMany({
    where: { userId, type: { in: ["ASSIGNMENT", "MENTION", "COMMENT"] } },
    orderBy: { createdAt: "asc" },
  });

afterAll(async () => {
  await db.project.deleteMany({ where: { members: { some: { userId: { in: created } } } } });
  await db.user.deleteMany({ where: { id: { in: created } } });
  await db.rateLimit.deleteMany({ where: { key: { startsWith: "public:" } } });
  await db.$disconnect();
});

describe("task access", () => {
  it("refuses outsiders and cross-project IDs", async () => {
    const target = await setup();
    const attacker = await setup();
    const task = await create(target.owner.id, target.projectId);
    const outsider = attacker.owner.id;

    await refusedAll(
      [
        create(outsider, target.projectId),
        tasks.moveTask(outsider, target.projectId, task.id, "DONE", null),
        tasks.addComment(outsider, target.projectId, task.id, "hi"),
        // The attacker's own project with the victim's task ID.
        tasks.moveTask(outsider, attacker.projectId, task.id, "DONE", null),
        tasks.editTask(outsider, attacker.projectId, task.id, 1, values(), "UTC"),
        tasks.deleteTask(outsider, attacker.projectId, task.id),
        tasks.addChecklistItem(outsider, attacker.projectId, task.id, "x"),
        tasks.addComment(outsider, attacker.projectId, task.id, "x"),
      ],
      "not found",
    );
    await expect(
      create(target.owner.id, target.projectId, { assigneeIds: [outsider] }),
    ).rejects.toThrow("members");
  });

  it("enforces roles", async () => {
    const { owner, projectId } = await setup();
    const member = await join(projectId, owner, "MEMBER");
    const guide = await join(projectId, owner, "GUIDE");
    const reviewer = await join(projectId, owner, "REVIEWER");
    const task = await create(owner.id, projectId);

    await refusedAll(
      [
        create(guide.id, projectId),
        tasks.moveTask(reviewer.id, projectId, task.id, "DONE", null),
        tasks.addComment(reviewer.id, projectId, task.id, "x"),
        tasks.deleteTask(member.id, projectId, task.id),
      ],
      "role",
    );
    await tasks.addComment(guide.id, projectId, task.id, "Looks good");
    const own = await create(member.id, projectId);
    await tasks.deleteTask(member.id, projectId, own.id);
  });
});

describe("task behaviour", () => {
  it("numbers and orders tasks correctly under concurrency", async () => {
    const { owner, projectId } = await setup();
    await Promise.all(Array.from({ length: 6 }, () => create(owner.id, projectId)));
    const list = await listTasks(projectId);
    expect(list.map((task) => task.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(new Set(list.map((task) => task.rank)).size).toBe(6);

    const ordered = [...list].sort(byRank);
    const last = ordered.at(-1)!;
    await tasks.moveTask(owner.id, projectId, last.id, "TODO", ordered[0]!.id);
    expect((await listTasks(projectId)).sort(byRank)[0]!.id).toBe(last.id);
  });

  it("refuses an edit based on an old version", async () => {
    const { owner, projectId } = await setup();
    const task = await create(owner.id, projectId);
    await tasks.editTask(owner.id, projectId, task.id, 1, values({ title: "First" }), "UTC");
    await expect(
      tasks.editTask(owner.id, projectId, task.id, 1, values({ title: "Second" }), "UTC"),
    ).rejects.toThrow("Someone else");
  });

  it("creates exactly one next occurrence", async () => {
    const { owner, projectId } = await setup();
    const task = await create(owner.id, projectId, {
      dueDate: "2020-01-01",
      recurrence: "WEEKLY",
      assigneeIds: [owner.id],
    });
    await tasks.addChecklistItem(owner.id, projectId, task.id, "Send notes");

    await Promise.all([
      tasks.moveTask(owner.id, projectId, task.id, "DONE", null),
      tasks.moveTask(owner.id, projectId, task.id, "DONE", null),
    ]);
    await tasks.moveTask(owner.id, projectId, task.id, "TODO", null);
    await tasks.moveTask(owner.id, projectId, task.id, "DONE", null);

    const list = await listTasks(projectId);
    expect(list).toHaveLength(2);
    const next = await findTaskByNumber(projectId, 2);
    expect(next?.dueDate!.getTime()).toBeGreaterThan(Date.now());
    expect(next?.recurrenceRule).toBe("FREQ=WEEKLY");
    expect(next?.assignees).toHaveLength(1);
    expect(next?.checklist.map((item) => [item.content, item.isDone])).toEqual([
      ["Send notes", false],
    ]);
  });

  it("notifies the right people", async () => {
    const { owner, projectId } = await setup();
    const ravi = await join(projectId, owner, "MEMBER", "Ravi Kumar");
    const meena = await join(projectId, owner, "MEMBER", "Meena");
    const task = await create(owner.id, projectId, { assigneeIds: [owner.id, ravi.id] });
    await tasks.addComment(meena.id, projectId, task.id, "@Asha please check, @Meena");

    expect((await notices(ravi.id)).map((item) => item.type)).toEqual(["ASSIGNMENT", "COMMENT"]);
    expect((await notices(owner.id)).map((item) => item.type)).toEqual(["MENTION"]);
    expect(await notices(meena.id)).toEqual([]);
    expect((await notices(ravi.id))[0]!.href).toMatch(/^\/projects\/.+\/tasks\/1$/);
  });
});
