import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      className="w-full max-w-sm space-y-4 rounded-2xl glass p-7"
      role="status"
      aria-label="Loading"
    >
      <Skeleton className="mx-auto h-7 w-40" />
      <Skeleton className="h-10" />
      <Skeleton className="h-10" />
      <Skeleton className="h-10" />
    </div>
  );
}
