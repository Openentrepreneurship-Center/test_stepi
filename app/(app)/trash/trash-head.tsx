import { Trash2 } from "lucide-react";
import PageHeader from "@/components/page-header";

// 삭제 항목 화면 머리와 표 머리글. 불러오는 동안의 뼈대(loading.tsx)도 같은 것을 씀
export function TrashHeader() {
  return (
    <PageHeader
      eyebrow="지원자 분석"
      icon={Trash2}
      title="삭제 항목"
      description={"삭제한 분석 작업을 보관합니다. 복구하거나 영구 삭제할 수 있습니다.\n영구 삭제 시 원본 자기소개서, 분석 결과, 논문 및 평가 정보가 모두 삭제되며 복구할 수 없습니다."}
    />
  );
}

export function TrashTableHead() {
  return (
    <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-[var(--bg-2)] border-b border-[var(--line-strong)] text-[13.5px] font-semibold tracking-wide text-[var(--ink-muted)]">
      <div className="col-span-5">분석명</div>
      <div className="col-span-2">상태</div>
      <div className="col-span-2 text-right">진행률</div>
      <div className="col-span-3 text-right">삭제일 / 관리</div>
    </div>
  );
}
