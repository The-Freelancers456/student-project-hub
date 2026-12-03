import { initials } from "@/lib/initials";

export function UserAvatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-600 to-fuchsia-700 text-xs font-semibold text-white"
    >
      {initials(name)}
    </span>
  );
}
