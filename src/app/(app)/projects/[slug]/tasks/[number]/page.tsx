import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Card, CardHeader } from "@/components/ui/card";
import { describeActivity, label } from "@/features/projects/labels";
import { can } from "@/features/projects/policy";
import { listMilestones } from "@/features/projects/server/project-repository";
import { requireProject } from "@/features/projects/server/viewer";
import {
  Checklist,
  CommentForm,
  DeleteComment,
  DeleteTask,
} from "@/features/tasks/components/task-detail";
import { TaskForm } from "@/features/tasks/components/task-form";
import { fromRule } from "@/features/tasks/recurrence";
import { findTaskByNumber, listTaskActivity } from "@/features/tasks/server/task-repository";
import { dateKey, formatDayTime } from "@/lib/time";
import { getTimeZone } from "@/server/time-zone";

export const metadata: Metadata = { title: "Task" };

/** The description is stored as a rich-text document; this reads its text. */
function plainText(document: unknown) {
  const blocks = (document as { content?: Array<{ content?: Array<{ text?: string }> }> } | null)
    ?.content;
  return (
    blocks?.map((block) => block.content?.map((node) => node.text).join("") ?? "").join("\n") ?? ""
  );
}

export default async function TaskPage({
  params,
}: {
  params: Promise<{ slug: string; number: string }>;
}) {
  const { slug, number } = await params;
  const { user, project, role } = await requireProject(slug);
  if (!/^[1-9]\d{0,8}$/.test(number)) notFound();
  const task = await findTaskByNumber(project.id, Number(number));
  if (!task) notFound();

  const [milestones, activity, timeZone] = await Promise.all([
    listMilestones(project.id),
    listTaskActivity(project.id, task.id),
    getTimeZone(),
  ]);
  const editable = can(role, "task.write");
  const members = project.members.map((member) => ({ id: member.userId, name: member.user.name }));
  const listHref = `/projects/${project.slug}/tasks`;
  const day = (date: Date | null) => (date ? dateKey(date, timeZone) : "");
  const description = plainText(task.description);
  const ids = { projectId: project.id, taskId: task.id };

  return (
    <>
      <Link href={listHref} className="flex w-fit items-center gap-2 rounded-sm text-sm underline">
        <ArrowLeft className="size-4" aria-hidden />
        All tasks
      </Link>
      <Card>
        <CardHeader
          title={`#${task.number} ${task.title}`}
          description={`Created by ${task.creator?.name ?? "a former user"}`}
        />
        {editable ? (
          <TaskForm
            // Remounts when the task changes elsewhere, so stale values are not saved.
            key={task.version}
            projectId={project.id}
            members={members}
            milestones={milestones.map((item) => ({ id: item.id, name: item.title }))}
            task={{
              id: task.id,
              version: task.version,
              values: {
                title: task.title,
                description,
                status: task.status,
                priority: task.priority,
                startDate: day(task.startDate),
                dueDate: day(task.dueDate),
                recurrence: fromRule(task.recurrenceRule),
                milestoneId: task.milestoneId ?? "",
                assigneeIds: task.assignees.map((item) => item.userId),
              },
            }}
          />
        ) : (
          <div className="space-y-3 text-sm">
            <p>
              {label(task.status)} · {label(task.priority)} priority
              {task.dueDate && ` · Due ${day(task.dueDate)}`}
            </p>
            <p className="break-words whitespace-pre-wrap">{description || "No description."}</p>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader title="Checklist" />
        <Checklist {...ids} items={task.checklist} editable={editable} />
      </Card>

      <Card>
        <CardHeader title="Comments" />
        <div className="space-y-4">
          {task.comments.length === 0 && (
            <p className="text-sm text-muted-foreground">No comments yet.</p>
          )}
          <ul className="space-y-3">
            {task.comments.map((comment) => (
              <li key={comment.id} className="flex items-start gap-3 rounded-xl border p-3">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {comment.author?.name ?? "Former user"}
                    </span>{" "}
                    · {formatDayTime(comment.createdAt, timeZone)}
                  </p>
                  <p className="mt-1 break-words whitespace-pre-wrap">{comment.plainText}</p>
                </div>
                {can(role, "comment.write") &&
                  (comment.authorId === user.id || can(role, "comment.moderate")) && (
                    <DeleteComment
                      {...ids}
                      itemId={comment.id}
                      author={comment.author?.name ?? "former user"}
                    />
                  )}
              </li>
            ))}
          </ul>
          {can(role, "comment.write") && (
            <CommentForm
              {...ids}
              names={members.filter((member) => member.id !== user.id).map((member) => member.name)}
            />
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Activity" />
        <ol className="space-y-2 text-sm">
          {activity.map((entry) => (
            <li key={entry.id}>
              <span className="font-medium">{entry.actor?.name ?? "Former user"}</span>{" "}
              {describeActivity(entry.action, entry.changes)}
              <span className="text-xs text-muted-foreground">
                {" "}
                · {formatDayTime(entry.createdAt, timeZone)}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      {editable && (task.creatorId === user.id || can(role, "task.delete")) && (
        <DeleteTask {...ids} title={task.title} listHref={listHref} />
      )}
    </>
  );
}
