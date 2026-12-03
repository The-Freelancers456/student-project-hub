import { z } from "zod";

import { PRIORITIES, RECURRENCES, TASK_STATUSES } from "./constants";

const id = z.string().min(1).max(64);
const optionalDate = z
  .string()
  .refine((value) => !value || z.iso.date().safeParse(value).success, "Enter a valid date");

export const taskSchema = z
  .object({
    title: z.string().trim().min(2, "Use at least 2 characters").max(160),
    description: z.string().trim().max(10000, "Use at most 10000 characters"),
    status: z.enum(TASK_STATUSES),
    priority: z.enum(PRIORITIES),
    startDate: optionalDate,
    dueDate: optionalDate,
    recurrence: z.enum(RECURRENCES),
    milestoneId: z.string().max(64),
    assigneeIds: z.array(id).max(30),
  })
  .refine((value) => !value.startDate || !value.dueDate || value.startDate <= value.dueDate, {
    path: ["dueDate"],
    message: "The due date cannot be before the start date",
  })
  .refine((value) => value.recurrence === "NONE" || value.dueDate, {
    path: ["dueDate"],
    message: "A repeating task needs a due date",
  });

export type TaskInput = z.input<typeof taskSchema>;
export type TaskValues = z.output<typeof taskSchema>;

export const moveSchema = z.object({
  projectId: id,
  taskId: id,
  status: z.enum(TASK_STATUSES),
  beforeId: id.nullable(),
});

export const checklistSchema = z.object({
  content: z.string().trim().min(1, "Write something").max(200),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Write a comment").max(5000),
});

export const taskRefSchema = z.object({ projectId: id, taskId: id });
export const childRefSchema = taskRefSchema.extend({ itemId: id });
export const toggleSchema = childRefSchema.extend({ done: z.boolean() });
export const versionSchema = z.number().int().positive();
export const idSchema = id;
