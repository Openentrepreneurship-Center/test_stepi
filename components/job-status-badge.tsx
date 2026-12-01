import type { JobStatus } from "@/lib/api";

const LABEL: Record<JobStatus, string> = {
  pending: "대기",
  running: "분석 중",
  done: "완료",
  failed: "실패",
  cancelled: "중단",
};

// 색을 채운 배지는 봐야 할 상태, 회색 테두리는 멈춘 상태
const TONE: Record<JobStatus, string> = {
  pending: "border-[var(--line-mid)] bg-white text-[var(--ink-muted)]",
  running: "border-[#AD6800] bg-[#AD6800] text-white",
  done: "border-[var(--primary)] bg-[var(--primary)] text-white",
  failed: "border-[var(--bad)] bg-[var(--bad)] text-white",
  cancelled: "border-[var(--line-mid)] bg-white text-[var(--ink-muted)]",
};

/** label 은 사전스크리닝 검토처럼 같은 색에 다른 글자를 쓸 때, sub 는 배지 아래 진행 수(줄 높이를 늘리지 않음) */
export default function JobStatusBadge({ status, label, sub }: { status: JobStatus; label?: string; sub?: string }) {
  return (
    <span className="relative inline-flex">
      <span
        className={`inline-flex h-[26px] w-16 items-center justify-center rounded-[2px] border text-[12.5px] font-semibold whitespace-nowrap ${TONE[status]}`}
      >
        {label ?? LABEL[status]}
      </span>
      {sub && (
        <span className="absolute inset-x-0 top-full mt-0.5 text-center text-[12px] font-medium leading-none text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
          {sub}
        </span>
      )}
    </span>
  );
}
