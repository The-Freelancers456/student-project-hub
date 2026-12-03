import { NotebookPen } from "lucide-react";
import type { Metadata } from "next";

import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/features/dashboard/components/panel";
import { DeleteNote } from "@/features/projects/components/item-actions";
import { NoteForm } from "@/features/projects/components/item-forms";
import { can } from "@/features/projects/policy";
import { listNotes } from "@/features/projects/server/project-repository";
import { requireProject } from "@/features/projects/server/viewer";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Notes" };

export default async function NotesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { user, project, role } = await requireProject((await params).slug);
  const notes = await listNotes(project.id);
  const write = can(role, "note.write");

  return (
    <>
      {write && (
        <Card>
          <CardHeader title="New note" />
          <NoteForm projectId={project.id} />
        </Card>
      )}
      {notes.length === 0 ? (
        <EmptyState icon={NotebookPen}>No notes yet.</EmptyState>
      ) : (
        <ul className="space-y-4">
          {notes.map((note) => {
            const editable = write && (note.authorId === user.id || can(role, "note.moderate"));
            return (
              <li key={note.id} className="space-y-2 rounded-2xl glass p-5">
                <h2 className="font-semibold break-words">{note.title}</h2>
                <p className="text-xs text-muted-foreground">
                  {note.author?.name ?? "Former user"} · {formatDate(note.updatedAt)}
                </p>
                <p className="text-sm break-words whitespace-pre-wrap">{note.plainText}</p>
                {editable && (
                  <div className="flex flex-wrap items-start gap-3 pt-1">
                    <details className="min-w-0 flex-1">
                      <summary className="w-fit cursor-pointer rounded-sm text-sm underline">
                        Edit {note.title}
                      </summary>
                      <div className="mt-3">
                        <NoteForm
                          projectId={project.id}
                          noteId={note.id}
                          defaultValues={{ title: note.title, body: note.plainText }}
                        />
                      </div>
                    </details>
                    <DeleteNote projectId={project.id} itemId={note.id} name={note.title} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
