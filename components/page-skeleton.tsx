import type { ReactNode } from "react";

// 자료를 받는 동안 보여 주는 뼈대. 제목·머리글 같은 고정 글자는 그대로 두고 자료 자리만 막대로 채움
// 깜빡임은 막대에만 둠. 감싼 쪽에 animate-pulse 를 주면 고정 글자까지 깜빡임

export function Bar({ className = "" }: { className?: string }) {
  // span 이라 <p> 안(PageHeader 설명 자리)에도 둘 수 있음
  return <span className={`block rounded-[3px] bg-[var(--line)] animate-pulse ${className}`} />;
}

/** 읽기 프로그램에는 불러오는 중이라고만 알림 */
export function Skeleton({
  label = "불러오는 중입니다",
  className = "",
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={className}>
        {children}
      </div>
    </div>
  );
}

/** 목록 화면과 같은 테두리 표. head 에 실제 머리글을 넘기면 글자로 보여 주고, 없으면 회색 띠 */
export function SkeletonTable({ rows = 6, head }: { rows?: number; head?: ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="bg-[var(--paper)] border border-[var(--line-strong)] rounded-xl overflow-hidden">
      <span className="sr-only">불러오는 중입니다</span>
      <div aria-hidden="true">
        {head ?? <div className="h-[45px] bg-[var(--bg-2)] border-b border-[var(--line-strong)]" />}
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-5 px-4 py-5 border-b border-[var(--line)] last:border-b-0">
            <Bar className="h-4 flex-1 max-w-[380px]" />
            <Bar className="h-4 w-16 ml-auto" />
            <Bar className="h-4 w-16 hidden xl:block" />
            <Bar className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** <table> 의 tbody 안에 넣는 막대 줄 */
export function SkeletonCells({ rows, cols, td }: { rows: number; cols: number; td?: string }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} aria-hidden="true">
      {Array.from({ length: cols }).map((_, j) => (
        <td key={j} className={td}>
          <Bar className={`h-4 ${j === 0 ? "w-3/4" : "w-1/2"}`} />
        </td>
      ))}
    </tr>
  ));
}
