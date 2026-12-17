"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { failText, api, type DeptFitResponse } from "@/lib/api";
import DeptFitList from "@/components/dept-fit-list";
import { Bar, Skeleton } from "@/components/page-skeleton";

export default function DeptFitV2Section({
  jobId,
  applicantId,
  scoreOnly = false,
  readOnly = false,
}: {
  jobId: string;
  applicantId: string;
  scoreOnly?: boolean;
  /** 리뷰어(ACCT-002). 재계산 단추 없음 */
  readOnly?: boolean;
}) {
  const [data, setData] = useState<DeptFitResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [enqueuing, setEnqueuing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await api.getDeptFit(jobId, applicantId);
      setData(res);
      setError(null);
    } catch (e) {
      setError(failText(e, "직군 적합도를 불러오지 못하였습니다."));
    } finally {
      setLoading(false);
    }
  }, [jobId, applicantId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const onRecompute = async () => {
    setEnqueuing(true);
    try {
      await api.recomputeDeptFit(jobId, applicantId);
      // 5초 후 1회 폴링
      setTimeout(refresh, 5000);
    } catch (e) {
      setError(failText(e, "재계산에 실패하였습니다."));
    } finally {
      setEnqueuing(false);
    }
  };

  if (loading) {
    // 직군 목록(DeptFitList)과 같은 줄 모양
    return (
      <Skeleton label="직군 적합도를 불러오는 중입니다">
        <Bar className="h-4 w-[min(360px,70%)] mb-4" />
        <div className="border-t-2 border-[var(--line-strong)]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid grid-cols-12 gap-x-4 items-center py-4 border-b border-[var(--line)]">
              <Bar className="col-span-1 h-4 w-5" />
              <Bar className="col-span-11 lg:col-span-4 h-5 w-40" />
              <Bar className="col-span-9 lg:col-span-5 h-2 w-full" />
              <Bar className="col-span-3 lg:col-span-2 h-6 w-10 justify-self-end" />
            </div>
          ))}
        </div>
      </Skeleton>
    );
  }

  // 받은 결과가 없는데 실패했으면 "채점 결과 없음"이 아니라 실패로 알림
  if (error && !data) {
    return (
      <div>
        <p className="text-[15px] text-[var(--ink-muted)]">{error}</p>
      </div>
    );
  }

  // 원문을 지운 분석은 재계산이 늘 409 라 단추를 끄고 까닭을 단추 옆에 둠(단추 없는 리뷰어 화면은 안 보임)
  const purged = !!data?.sources_purged && !readOnly;
  const note = purged ? "원문을 삭제하여 이 분석에서는 재계산할 수 없습니다." : error;
  const noteCls = `text-[13px] ${purged ? "text-[var(--ink-muted)]" : "text-red-600"} break-all`;
  const errorLine = note && <p className={`mt-2 ${noteCls}`}>{note}</p>;

  if (data?.skipped) {
    return (
      <p className="text-[15px] text-[var(--ink-muted)] italic">
        {data.skipped_reason ?? "행정직은 직군 적합도 산출 대상이 아닙니다."}
      </p>
    );
  }

  if (scoreOnly && (!data || data.items.length === 0)) {
    return <p className="text-[15px] text-[var(--ink-muted)]">채점만 분석은 직군 적합도 산출 대상이 아닙니다.</p>;
  }

  if (!data || data.items.length === 0) {
    return (
      <div>
        <div className="flex items-center gap-3">
          <p className="text-[15px] text-[var(--ink-muted)]">
            채점 결과가 없습니다. 자기소개서와 논문 분석이 모두 완료되면 자동으로 산출됩니다.
          </p>
          {!readOnly && <button
            onClick={onRecompute}
            disabled={enqueuing || purged}
            className="h-8 px-2.5 text-[13px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-[var(--line-strong)] text-[var(--ink-muted)] hover:bg-[var(--bg-2)] transition disabled:opacity-50"
          >
            {enqueuing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} strokeWidth={1.8} />}
            수동 재계산
          </button>}
        </div>
        {errorLine}
      </div>
    );
  }

  return (
    <>
    <DeptFitList
      items={data.items}
      computedAt={data.computed_at}
      action={
        !readOnly && <span className="inline-flex items-center gap-3" data-print-hide>
          {note && <span role={purged ? undefined : "alert"} className={noteCls}>{note}</span>}
          <button
            onClick={onRecompute}
            disabled={enqueuing || purged}
            className="h-8 px-2.5 text-[13px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-[var(--line-strong)] text-[var(--ink-muted)] hover:bg-[var(--bg-2)] transition disabled:opacity-50"
            title="강제 재계산"
          >
            {enqueuing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} strokeWidth={1.8} />}
            재계산
          </button>
        </span>
      }
    />
    {readOnly && errorLine}
    </>
  );
}
