import { LayoutDashboard } from "lucide-react";
import PageHeader from "@/components/page-header";
import { Bar, SkeletonTable } from "@/components/page-skeleton";

// 화면 머리(제목·상태 칸 이름)만 글자로 두고 분석명·숫자·지원자 명부는 막대로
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
      <Bar className="mt-10 mb-4 h-6 w-32" />
      <SkeletonTable rows={8} />
    </div>
  );
}
