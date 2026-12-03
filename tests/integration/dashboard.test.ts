import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { demoSlug, removeDemoData, seedDemoData } from "../../scripts/demo-data";
import { loadDashboard } from "../../src/features/dashboard/server/dashboard-repository";
import { db } from "../../src/server/db";

const newUser = () =>
  db.user.create({ data: { name: "Asha", email: `dash-${randomUUID()}@example.test` } });

let owner: string;
let outsider: string;

beforeAll(async () => {
  owner = (await newUser()).id;
  outsider = (await newUser()).id;
  await seedDemoData(db, owner);
});

afterAll(async () => {
  await removeDemoData(db, owner);
  await db.user.deleteMany({ where: { id: { in: [owner, outsider] } } });
  await db.$disconnect();
});

describe("dashboard data", () => {
  it("summarises the member's project", async () => {
    const data = await loadDashboard(owner);
    expect(data.project?.title).toContain("Smart Attendance");
    expect(data.stats).toEqual({ projects: 1, open: 4, overdue: 1, completedThisWeek: 2 });
    expect(data.meetings).toHaveLength(1);
    expect(data.files).toHaveLength(2);
    expect(data.unreadCount).toBe(1);
  });

  it("shows nothing of it to a non-member", async () => {
    const data = await loadDashboard(outsider);
    expect(data.project).toBeNull();
    expect(data.stats).toEqual({ projects: 0, open: 0, overdue: 0, completedThisWeek: 0 });
    for (const list of [
      data.tasks,
      data.meetings,
      data.files,
      data.notifications,
      data.eventDates,
      data.taskDueDates,
      data.statusCounts,
      data.completedDates,
    ]) {
      expect(list).toEqual([]);
    }
  });

  it("hides assigned work once membership ends or the project is deleted", async () => {
    const project = await db.project.findUniqueOrThrow({ where: { slug: demoSlug(owner) } });

    await db.project.update({ where: { id: project.id }, data: { deletedAt: new Date() } });
    expect((await loadDashboard(owner)).stats.open).toBe(0);
    await db.project.update({ where: { id: project.id }, data: { deletedAt: null } });

    // Task assignments stay behind when a member is removed.
    await db.projectMember.deleteMany({ where: { projectId: project.id, userId: owner } });
    const data = await loadDashboard(owner);
    expect(data.tasks).toEqual([]);
    expect(data.taskDueDates).toEqual([]);
    expect(data.files).toEqual([]);
  });
});
