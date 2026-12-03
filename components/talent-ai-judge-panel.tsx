"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, type TalentAiJudge, type TalentCriteria } from "@/lib/api";

/** 공고 화면의 인재상 AI 판정 진행·다시 돌리기·문항 점검(TALENT-002). 서버에서 꺼 두면 아무것도 그리지 않음 */
export default function TalentAiJudgePanel({ jobId }: { jobId: string }) {
  const [state, setState] = useState<TalentAiJudge | null>(null);
  const [names, setNames] = useState<TalentCriteria | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => api.getTalentAiJudge(jobId).then(setState, () => {}), [jobId]);
  useEffect(() => {
    void load();
  }, [load]);
  // ponytail: 실패한 문항만 다시 넣으면 서버 수치로는 도는지 알 수 없어, 누른 뒤에는 새로고침 전까지 도는 것으로 봄
  const [queued, setQueued] = useState(false);
  const running = !!state?.running || queued;
  // 판정이 도는 동안만 10초마다 다시 물음
  useEffect(() => {
    if (!running) return;
    const t = setInterval(load, 10_000);
    return () => clearInterval(t);
  }, [running, load]);

  const checks = state?.checks;
  const hasChecks = !!checks && checks.uniform.length + checks.mostly_n.length + checks.overlaps.length > 0;
  useEffect(() => {
    if (hasChecks) api.getTalentCriteria().then(setNames, () => {});
  }, [hasChecks]);

  if (!state?.enabled) return null;

  async function start() {
    setBusy(true);
    setError(null);
    try {
      if ((await api.startTalentAiJudge(jobId)).queued > 0) setQueued(true);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.reason : "요청하지 못하였습니다. 잠시 후 다시 시도해 주십시오.");
    } finally {
      setBusy(false);
    }
  }

  // 문항·유형 이름은 지금 목록에서 찾고, 지워졌으면 번호 그대로
  const item = (id: string) => {
    for (const a of names?.axes ?? []) {
      const it = a.items.find((i) => i.item_id === id);
      if (it) return `${a.axis} ${it.name}`;
    }
    return id;
  };
  const axis = (no: number) => names?.axes.find((a) => a.no === no)?.axis ?? `${no}번 유형`;

  return (
    <section className="mt-8 rounded-lg border border-[var(--line)] bg-[var(--bg-2)] px-3.5 py-3 text-[15px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-[var(--ink-muted)]">
          <span className="font-bold text-[var(--ink)]">인재상 AI 판정</span>
          <span className="ml-3 tabular-nums">
            진행 {state.done} / {state.total}
            {state.failed > 0 && `, 실패 ${state.failed}`}
          </span>
        </div>
        <button type="button" className="btn-ghost" onClick={start} disabled={busy || running}>
          {running ? "판정 중" : "AI 판정"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[14px] text-[var(--bad)]">
          {error}
        </p>
      )}
      {hasChecks && checks && (
        <dl className="mt-3 space-y-2 border-t border-[var(--line)] pt-3 text-[14px] text-[var(--ink-muted)]">
          {checks.uniform.length > 0 && (
            <Check label="지원자 모두 같은 판정인 문항" rows={checks.uniform.map((u) => `${item(u.item_id)} (모두 ${u.verdict})`)} />
          )}
          {checks.mostly_n.length > 0 && (
            <Check label="판정 불가가 대부분인 문항" rows={checks.mostly_n.map((m) => `${item(m.item_id)} (${Math.round(m.n_ratio * 100)}%)`)} />
          )}
          {checks.overlaps.length > 0 && (
            <Check label="같은 인용을 근거로 쓴 유형" rows={checks.overlaps.map((o) => `${axis(o.axis_a)}, ${axis(o.axis_b)} (${o.count}건)`)} />
          )}
        </dl>
      )}
    </section>
  );
}

function Check({ label, rows }: { label: string; rows: string[] }) {
  return (
    <div>
      <dt className="font-semibold text-[var(--ink)]">
        {label} {rows.length}
      </dt>
      <dd className="mt-0.5 break-words">{rows.join(" / ")}</dd>
    </div>
  );
}
