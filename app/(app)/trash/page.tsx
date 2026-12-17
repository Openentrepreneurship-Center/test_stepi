import { api } from "@/lib/api";
import JobStatusBadge from "@/components/job-status-badge";
import TrashRowActions from "@/components/trash-row-actions";
import { TrashHeader } from "./trash-head";

export const dynamic = "force-dynamic";

export default async function TrashPage() {
  const list = await api.listJobs({ limit: 200, trashed: true }).catch(() => null);
  const jobs = list?.items ?? [];

  return (
    <div className="px-8 lg:px-12 py-9 max-w-[1400px] mx-auto fade-up">
      <TrashHeader />

      <section className="mt-8">
        {list === null ? (
          <div className="panel py-16 text-center">
            <p className="text-[16px] text-[var(--ink-muted)]">서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주십시오.</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="panel py-16 text-center">
            <p className="text-[19px] font-bold mb-2">삭제 항목이 없습니다.</p>
            <p className="text-[14.5px] text-[var(--ink-muted)]">삭제한 분석은 이곳에 보관됩니다.</p>
          </div>
        ) : (
          <div className="bg-[var(--paper)] border border-[var(--line-strong)] rounded-xl overflow-hidden">
            <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-[var(--bg-2)] border-b border-[var(--line-strong)] text-[13.5px] font-semibold tracking-wide text-[var(--ink-muted)]">
              <div className="col-span-4">분석명</div>
              <div className="col-span-2">상태</div>
              <div className="col-span-2 text-right">진행률</div>
              <div className="col-span-4 text-right">삭제일 / 관리</div>
            </div>
            {jobs.map((j) => {
              const label = (j.request_id || "").replace(/^excel:/, "") || "분석명 없음";
              return (
                <div
                  key={j.job_id}
                  className="grid grid-cols-12 items-center gap-4 px-4 py-4 border-b border-[var(--line)] last:border-b-0"
                >
                  <div className="col-span-4 min-w-0">
                    <div title={label} className="text-[16px] font-medium text-[var(--ink-muted)] truncate">{label}</div>
                    <div className="mt-0.5 tabular-nums text-[13px] text-[var(--ink-soft)]">
                      {j.job_id}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <JobStatusBadge status={j.status} />
                  </div>
                  <div className="col-span-2 text-right text-[15px] tabular-nums text-[var(--ink-muted)]">
                    {j.progress.done} / {j.progress.total}
                  </div>
                  <div className="col-span-4 flex flex-wrap items-center justify-end gap-x-3 gap-y-1.5">
                    <span className="text-[13px] text-[var(--ink-soft)] tabular-nums whitespace-nowrap">
                      {j.deleted_at
                        ? new Date(j.deleted_at).toLocaleDateString("ko-KR", {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                          })
                        : "-"}
                    </span>
                    <TrashRowActions jobId={j.job_id} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
