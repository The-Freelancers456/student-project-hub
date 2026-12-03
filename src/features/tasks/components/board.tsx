"use client";

import {
  closestCorners,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { Select } from "@/components/ui/input";
import { label } from "@/features/projects/labels";
import { moveTaskAction } from "@/features/tasks/actions";
import { BOARD_COLUMNS, TASK_STATUSES, type TaskStatus } from "@/features/tasks/constants";
import { planMove } from "@/features/tasks/ordering";
import { cn } from "@/lib/utils";

export interface BoardCard {
  id: string;
  title: string;
  href: string;
  status: TaskStatus;
  meta: string;
  overdue: boolean;
}

interface Move {
  taskId: string;
  status: TaskStatus;
  beforeId: string | null;
}

function applyMove(cards: BoardCard[], move: Move) {
  const moved = cards.find((card) => card.id === move.taskId);
  if (!moved) return cards;
  const rest = cards.filter((card) => card.id !== move.taskId);
  const found = rest.findIndex((card) => card.id === move.beforeId);
  rest.splice(found === -1 ? rest.length : found, 0, { ...moved, status: move.status });
  return rest;
}

function Card({
  card,
  editable,
  onStatus,
}: {
  card: BoardCard;
  editable: boolean;
  onStatus: (status: TaskStatus) => void;
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, disabled: !editable });
  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition: transition,
      }}
      className={cn(
        "space-y-2 rounded-xl border bg-popover p-3",
        isDragging && "relative z-10 shadow-xl",
      )}
    >
      <div className="flex items-start gap-1">
        <Link
          href={card.href}
          className="min-w-0 flex-1 rounded-sm text-sm font-medium break-words"
        >
          {card.title}
        </Link>
        {editable && (
          // Only the handle drags, so the link and menu keep working normally.
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Drag ${card.title}`}
            className="cursor-grab touch-none rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <GripVertical className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <p className={cn("text-xs", card.overdue ? "text-destructive" : "text-muted-foreground")}>
        {card.meta}
      </p>
      {editable && (
        <Select
          aria-label={`Status of ${card.title}`}
          className="h-8 text-xs"
          value={card.status}
          onChange={(event) => onStatus(event.target.value as TaskStatus)}
        >
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {label(status)}
            </option>
          ))}
        </Select>
      )}
    </li>
  );
}

function Column(props: {
  status: TaskStatus;
  title: string;
  cards: BoardCard[];
  editable: boolean;
  onStatus: (taskId: string, status: TaskStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: props.status });
  return (
    <section
      ref={setNodeRef}
      aria-label={props.title}
      className={cn("rounded-2xl glass p-3 md:w-60 md:shrink-0", isOver && "ring-2 ring-ring")}
    >
      <h2 className="mb-3 flex justify-between text-sm font-semibold">
        {props.title}
        <span className="font-normal text-muted-foreground">{props.cards.length}</span>
      </h2>
      <SortableContext items={props.cards} strategy={verticalListSortingStrategy}>
        <ul className="min-h-12 space-y-2">
          {props.cards.map((card) => (
            <Card
              key={card.id}
              card={card}
              editable={props.editable}
              onStatus={(status) => props.onStatus(card.id, status)}
            />
          ))}
        </ul>
      </SortableContext>
    </section>
  );
}

export function Board({
  projectId,
  cards,
  editable,
}: {
  projectId: string;
  cards: BoardCard[];
  editable: boolean;
}) {
  const [shown, addMove] = useOptimistic(cards, applyMove);
  const [saving, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const move = (next: Move) =>
    startTransition(async () => {
      // Shown immediately; it reverts by itself if the server refuses.
      addMove(next);
      try {
        const result = await moveTaskAction({ projectId, ...next });
        if (!result.ok) toast.error(result.message);
      } catch {
        toast.error("Could not reach the server. Check your connection.");
      }
    });

  const drop = ({ active, over }: DragEndEvent) => {
    const plan = over && planMove(shown, String(active.id), String(over.id));
    if (plan) {
      move({
        taskId: String(active.id),
        status: plan.status as TaskStatus,
        beforeId: plan.beforeId,
      });
    }
  };

  const name = (id: unknown) =>
    shown.find((card) => card.id === id)?.title ??
    BOARD_COLUMNS.find((column) => column.status === id)?.label ??
    "item";

  return (
    <DndContext
      id="task-board"
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragEnd={drop}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
          onDragOver: ({ over }) => (over ? `Over ${name(over.id)}.` : undefined),
          onDragEnd: ({ active, over }) =>
            over ? `Dropped ${name(active.id)} on ${name(over.id)}.` : "Dropped.",
          onDragCancel: () => "Move cancelled.",
        },
      }}
    >
      <div
        data-testid="board"
        aria-busy={saving}
        className="flex flex-col gap-3 md:flex-row md:items-start md:overflow-x-auto md:pb-3"
      >
        {BOARD_COLUMNS.map((column) => (
          <Column
            key={column.status}
            status={column.status}
            title={column.label}
            cards={shown.filter((card) => card.status === column.status)}
            editable={editable}
            onStatus={(taskId, status) => move({ taskId, status, beforeId: null })}
          />
        ))}
      </div>
    </DndContext>
  );
}
