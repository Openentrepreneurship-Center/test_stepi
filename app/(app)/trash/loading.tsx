import { SkeletonTable } from "@/components/page-skeleton";
import { TrashHeader, TrashTableHead } from "./trash-head";

export default function Loading() {
  return (
    <div className="px-8 lg:px-12 py-9 max-w-[1400px] mx-auto">
      <TrashHeader />
      <section className="mt-8">
        <SkeletonTable head={<TrashTableHead />} />
      </section>
    </div>
  );
}
