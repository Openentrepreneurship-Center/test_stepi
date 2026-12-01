"use client";

import { useParams } from "next/navigation";
import PageHeader from "@/components/page-header";
import { Bar, Skeleton } from "@/components/page-skeleton";

// 실패 건수와 원인 묶음만 막대로 둠. loading 은 params 를 받지 못해 주소에서 분석 번호를 읽음
export default function Loading() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="px-8 lg:px-12 py-9 max-w-[1400px] mx-auto">
      <PageHeader
        back={{ href: `/jobs/${id}`, label: "분석 보고" }}
        eyebrow="지원자 분석"
        title="실패 원인"
        description={<Bar className="h-5 w-[min(320px,70%)] mt-1.5" />}
      />
      <Skeleton className="mt-8 flex flex-col gap-5">
        {[3, 2].map((rows, i) => (
          <div key={i} className="panel">
            <div className="panel-head">
              <Bar className="h-5 w-48" />
            </div>
            <Bar className="h-4 w-[min(560px,90%)]" />
            <Bar className="mt-3 h-3.5 w-[min(420px,70%)]" />
            <div className="mt-4 border-t border-[var(--line)] pt-3">
              <div className="grid grid-cols-12 gap-4 px-1 pb-2 text-[14px] font-semibold tracking-wide text-[var(--ink-muted)]">
                <div className="col-span-3">지원자 번호</div>
                <div className="col-span-3">지원분야</div>
                <div className="col-span-4">마지막 실패 시각</div>
                <div className="col-span-2 text-right">오류 횟수</div>
              </div>
              {Array.from({ length: rows }).map((_, j) => (
                <div key={j} className="grid grid-cols-12 gap-4 px-1 py-3 border-t border-[var(--line)]">
                  <Bar className="col-span-3 h-4" />
                  <Bar className="col-span-3 h-4" />
                  <Bar className="col-span-4 h-4" />
                  <Bar className="col-span-2 h-4 w-8 justify-self-end" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </Skeleton>
    </div>
  );
}
