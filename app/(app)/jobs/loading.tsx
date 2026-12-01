import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import PageHeader from "@/components/page-header";
import { SkeletonTable } from "@/components/page-skeleton";
import { JobListHead } from "./job-list";

export default function Loading() {
  return (
    <div className="px-8 lg:px-12 py-9 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="지원자 분석"
        icon={LayoutDashboard}
        title="분석 현황"
        aside={
          <Link href="/jobs/new" className="btn-primary">
            + 신규 분석 생성
          </Link>
        }
      />
      <section className="mt-8">
        <h2 className="flex items-center gap-2.5 mb-4 min-h-10 text-[19px] font-bold tracking-[-0.01em]">
          <span className="mark" />
          분석 작업
        </h2>
        <SkeletonTable rows={8} head={<JobListHead />} />
      </section>
    </div>
  );
}
