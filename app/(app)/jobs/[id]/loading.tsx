import { LayoutDashboard } from "lucide-react";
import PageHeader from "@/components/page-header";
import { Bar, SkeletonTable } from "@/components/page-skeleton";

// 분석명·상태 숫자·지원자 명부만 막대로 두고 나머지는 분석 보고 화면 그대로
export default function Loading() {
  return (
    <div className="px-8 lg:px-12 py-9 max-w-[1400px] mx-auto">
      <PageHeader
        back={{ href: "/jobs", label: "분석 목록" }}
        eyebrow="지원자 분석"
        icon={LayoutDashboard}
        title="분석 보고"
        description={<Bar className="h-5 w-[min(420px,80%)] mt-1.5" />}
        aside={
          <div aria-hidden="true" className="w-[min(280px,80vw)] panel-soft">
            <div className="flex flex-col gap-3.5">
              {["상태", "진행", "생성 일시"].map((label) => (
                <div key={label} className="border-b border-[var(--line)] pb-3 flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[var(--ink-muted)]">{label}</span>
                  <Bar className="h-5 w-20" />
                </div>
              ))}
              <Bar className="h-8 w-full" />
            </div>
          </div>
        }
      />
      <h2 className="flex items-center gap-2.5 mt-10 mb-4 text-[19px] font-bold tracking-[-0.01em]">
        <span className="mark" />
        지원자 명부
      </h2>
      <SkeletonTable
        rows={8}
        head={
          <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b border-[var(--line-strong)] text-[12.5px] font-semibold tracking-wide text-[var(--ink-muted)] bg-[var(--bg-2)]">
            <div className="col-span-1">No.</div>
            <div className="col-span-3">지원자</div>
            <div className="col-span-2 text-right">직무적합 평균</div>
            <div className="col-span-1 text-center">게재</div>
            <div className="col-span-4">종합 요약</div>
            <div className="col-span-1"></div>
          </div>
        }
      />
    </div>
  );
}
