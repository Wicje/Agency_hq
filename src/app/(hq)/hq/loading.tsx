import { Skeleton } from "@/components/fabricui/skeleton";

export default function HqLoading() {
  return (
    <div className="space-y-6 py-2">
      <div className="space-y-2">
        <Skeleton shape="line" width="22%" />
        <Skeleton shape="line" width="42%" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton shape="block" height={116} />
        <Skeleton shape="block" height={116} />
        <Skeleton shape="block" height={116} />
      </div>
      <Skeleton shape="block" height={280} />
    </div>
  );
}
