import type { PrismaClient } from "../src/generated/prisma/client";

const DAY = 24 * 60 * 60 * 1000;

export const demoSlug = (userId: string) => `demo-${userId}`;
const guideEmail = (userId: string) => `demo-guide-${userId}@example.test`;

export async function removeDemoData(db: PrismaClient, userId: string) {
  await db.project.deleteMany({ where: { slug: demoSlug(userId) } });
  await db.user.deleteMany({ where: { email: guideEmail(userId) } });
  await db.notification.deleteMany({ where: { userId, dedupeKey: { startsWith: "demo:" } } });
}

/** Sample project for trying the dashboard before project management exists. */
export async function seedDemoData(db: PrismaClient, userId: string, now = new Date()) {
  await removeDemoData(db, userId);
  const at = (days: number) => new Date(now.getTime() + days * DAY);

  // Has no account record, so nobody can sign in as this user.
  const guide = await db.user.create({
    data: { name: "Demo Guide", email: guideEmail(userId) },
  });

  const tasks = [
    { title: "Write the test plan", status: "TODO", priority: "HIGH", due: 2 },
    { title: "Review the ER diagram", status: "IN_REVIEW", priority: "MEDIUM", due: -1 },
    { title: "Build the login screens", status: "IN_PROGRESS", priority: "URGENT", due: 5 },
    { title: "Draft chapter three", status: "BACKLOG", priority: "NONE", due: 14 },
    { title: "Problem statement", status: "DONE", done: -30 },
    { title: "Literature survey", status: "DONE", done: -16 },
    { title: "Requirement analysis", status: "DONE", done: -9 },
    { title: "Database design", status: "DONE", done: -2 },
    { title: "Set up the repository", status: "DONE", done: -1 },
  ] as const;

  const project = await db.project.create({
    data: {
      slug: demoSlug(userId),
      title: "Smart Attendance (demo)",
      summary: "Sample data for trying out the dashboard.",
      status: "IN_PROGRESS",
      dueDate: at(38),
      taskCounter: tasks.length,
      members: {
        create: [
          { userId, role: "OWNER" },
          { userId: guide.id, role: "GUIDE" },
        ],
      },
      milestones: { create: { title: "Second review", dueDate: at(10) } },
      files: { create: [{ name: "synopsis.pdf" }, { name: "er-diagram.png" }] },
      events: {
        create: [
          {
            type: "MEETING",
            title: "Guide review",
            location: "Lab 2",
            startsAt: at(1),
            endsAt: at(1.05),
          },
        ],
      },
    },
  });

  for (const [index, task] of tasks.entries()) {
    await db.task.create({
      data: {
        projectId: project.id,
        number: index + 1,
        rank: `a${index}`,
        title: task.title,
        status: task.status,
        priority: "priority" in task ? task.priority : "NONE",
        dueDate: "due" in task ? at(task.due) : null,
        completedAt: "done" in task ? at(task.done) : null,
        assignees: { create: { userId } },
      },
    });
  }

  for (const name of ["Next.js", "PostgreSQL"]) {
    const technology = await db.technology.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    await db.projectTechnology.create({
      data: { projectId: project.id, technologyId: technology.id },
    });
  }

  await db.notification.create({
    data: {
      userId,
      type: "SYSTEM",
      title: "Demo project added to your dashboard",
      href: "/dashboard",
      dedupeKey: "demo:welcome",
    },
  });

  return project;
}
