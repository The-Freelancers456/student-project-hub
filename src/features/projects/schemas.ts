import { z } from "zod";

import { MILESTONE_STATUSES, PROJECT_STATUSES } from "./labels";
import { PROJECT_ROLES } from "./policy";

const id = z.string().min(1).max(64);

const optionalDate = z
  .string()
  .refine((value) => !value || z.iso.date().safeParse(value).success, "Enter a valid date");

const title = (max = 120) =>
  z.string().trim().min(3, "Use at least 3 characters").max(max, `Use at most ${max} characters`);

const text = (max: number) => z.string().trim().max(max, `Use at most ${max} characters`);

export const MAX_TECHNOLOGIES = 20;

export function parseTechnologies(input: string) {
  const names = input
    .split(",")
    .map((name) => name.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  return [...new Map(names.map((name) => [name.toLowerCase(), name])).values()];
}

export const projectSchema = z
  .object({
    title: title(),
    summary: text(500),
    problem: text(4000),
    startDate: optionalDate,
    dueDate: optionalDate,
    repositoryUrl: z
      .string()
      .trim()
      .max(300)
      .refine(
        (value) => !value || (z.url().safeParse(value).success && value.startsWith("https://")),
        "Enter a full https:// link",
      ),
    technologies: text(600).refine((value) => {
      const names = parseTechnologies(value);
      return names.length <= MAX_TECHNOLOGIES && names.every((name) => name.length <= 40);
    }, `Use up to ${MAX_TECHNOLOGIES} names of 40 characters or fewer`),
  })
  .refine((value) => !value.startDate || !value.dueDate || value.startDate <= value.dueDate, {
    path: ["dueDate"],
    message: "The due date cannot be before the start date",
  });

export type ProjectInput = z.input<typeof projectSchema>;

export function toProjectData(input: z.output<typeof projectSchema>) {
  const date = (value: string) => (value ? new Date(`${value}T00:00:00Z`) : null);
  return {
    fields: {
      title: input.title,
      summary: input.summary || null,
      problem: input.problem || null,
      startDate: date(input.startDate),
      dueDate: date(input.dueDate),
      repositoryUrl: input.repositoryUrl || null,
    },
    technologies: parseTechnologies(input.technologies),
  };
}

export type ProjectData = ReturnType<typeof toProjectData>;

export const projectStatusSchema = z.object({ projectId: id, status: z.enum(PROJECT_STATUSES) });

export const milestoneSchema = z.object({
  title: title(),
  description: text(1000),
  dueDate: optionalDate,
  status: z.enum(MILESTONE_STATUSES),
});

export type MilestoneInput = z.input<typeof milestoneSchema>;

export const noteSchema = z.object({
  title: title(),
  body: text(20000).min(1, "Write something"),
});

export type NoteInput = z.input<typeof noteSchema>;

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(254)),
  role: z.enum(PROJECT_ROLES),
});

export type InviteInput = z.input<typeof inviteSchema>;

export const roleChangeSchema = z.object({
  projectId: id,
  userId: id,
  role: z.enum(PROJECT_ROLES),
});
export const memberSchema = z.object({ projectId: id, userId: id });
export const itemSchema = z.object({ projectId: id, itemId: id });
export const idSchema = id;
export const invitationTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
