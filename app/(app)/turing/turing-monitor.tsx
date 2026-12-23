"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, RefreshCcw } from "lucide-react";
import PageHeader from "@/components/page-header";
import { failReason, api, type TuringMetricsResponse, type TuringPeriod } from "@/lib/api";
import Overview, { AllMetrics } from "./overview";
import JobHistory from "./job-history";
import LogTab from "./logs";
import { formatDateTime } from "@/lib/format-date";

// 기간 전체를 다시 세므로(90일 약 1초) 예전 10초보다 길게 둠
const REFRESH_MS = 60000;

type Tab = "overview" | "metrics" | "history" | "logs";
type Slot = { data: TuringMetricsResponse | null; error: string | null; at: Date | null };
const EMPTY_SLOT = { data: null, error: null, at: null };

const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "개요" },
  { key: "metrics", label: "전체 지표" },
  { key: "history", label: "평가 내역" },
  { key: "logs", label: "로그" },
];
const PERIODS: { key: TuringPeriod; label: string }[] = [
  { key: "30d", label: "최근 30일" },
  { key: "90d", label: "최근 90일" },
  { key: "all", label: "전체" },
];

const clock = (d: Date) => d.toTimeString().slice(0, 8);

export default function TuringMonitor({ initialTab, initialPeriod }: { initialTab: Tab; initialPeriod: TuringPeriod }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [period, setPeriod] = useState<TuringPeriod>(initialPeriod);
  // 개요 추이 그래프 지표
  const [metric, setMetric] = useState("G08");
  const [m, setM] = useState<Slot>(EMPTY_SLOT);

  // 기간을 빨리 바꾸면 늦게 온 앞 요청이 새 기간 화면을 덮지 않게 가장 최근 요청만 받음
  const seq = useRef(0);
  const load = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const data = await api.getTuringMetrics(period);
      if (mine === seq.current) setM({ data, error: null, at: new Date() });
    } catch (e) {
      if (mine === seq.current) setM((prev) => ({ ...prev, error: failReason(e) }));
    }
  }, [period]);

  useEffect(() => {
    const tick = () => {
      void load();
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, REFRESH_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [load]);

  // 새로고침해도 같은 탭·기간이 열리게 주소에 남김(기본값은 뺌)
  function remember(nextTab: Tab, nextPeriod: TuringPeriod) {
    const q = new URLSearchParams();
    if (nextTab !== "overview") q.set("tab", nextTab);
    if (nextPeriod !== "90d") q.set("period", nextPeriod);
    window.history.replaceState(null, "", q.size ? `?${q}` : window.location.pathname);
  }
  function pickTab(t: Tab) {
    setTab(t);
    remember(t, period);
  }
  function pickPeriod(p: TuringPeriod) {
    // 앞 기간 응답이 새 기간 카드처럼 보이지 않게 비움
    setM(EMPTY_SLOT);
    setPeriod(p);
    remember(tab, p);
  }

  const data = m.data && m.data.window.period === period ? m.data : null;
  // 못 불러왔을 때만 글자로 알림. 불러오는 중(data 도 state 도 없음)은 각 화면이 막대로 그림
  const state = data || !m.error ? null : "불러오지 못하였습니다";

  return (
    <div className="px-6 lg:px-10 py-9 max-w-[1480px] mx-auto fade-up">
      <PageHeader
        eyebrow="AI 품질 점검"
        icon={Activity}
        title={<>turing<span className="text-[#40E0D0]">.</span></>}
        description="AI 분석 결과와 사전스크리닝 검토의 품질 지표를 고른 기간으로 묶어 보여 줍니다."
        aside={
          <div className="flex flex-wrap items-center gap-3 text-[14px] text-[var(--ink-muted)]">
            <div data-period-picker className="inline-flex rounded-lg border border-[var(--line-strong)] overflow-hidden" role="group" aria-label="기간">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={p.key === period}
                  onClick={() => pickPeriod(p.key)}
                  className={`px-3.5 h-9 text-[14px] border-l border-[var(--line)] first:border-l-0 transition ${p.key === period ? "bg-[var(--ink)] text-white" : "bg-[var(--paper)] text-[var(--ink-2)] hover:bg-[var(--bg-2)]"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {/* 기간을 바꿔 다시 불러오는 동안에도 자리를 남겨 버튼이 밀리지 않게 함 */}
            <span className={`tabular-nums ${data && m.at ? "" : "invisible"}`}>
              {m.at ? formatDateTime(m.at) : "2026. 01. 01. 00:00"} 기준
            </span>
            <button onClick={() => void load()} className="btn-ghost inline-flex items-center gap-2">
              <RefreshCcw size={14} /> 새로고침
            </button>
          </div>
        }
      />

      <div className="mt-6 flex border-b border-[var(--line)]" role="tablist" aria-label="turing. 화면">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={t.key === tab}
            onClick={() => pickTab(t.key)}
            className={`h-12 px-5 -mb-px text-[16px] border-b-[3px] transition ${t.key === tab ? "border-[var(--ink)] text-[var(--ink)] font-semibold" : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {m.error && (
        <div className="mt-6 text-[14px] text-[var(--bad)]">
          turing. 지표를 불러오지 못하였습니다.
          {m.data && m.at && ` ${clock(m.at)}에 조회한 이전 결과를 표시합니다.`}
          <div className="text-[12.5px] text-[var(--ink-muted)] break-all">{m.error}</div>
        </div>
      )}

      {tab === "overview" && <Overview data={data} state={state} metric={metric} setMetric={setMetric} />}
      {tab === "metrics" && <AllMetrics data={data} state={state} />}
      {tab === "history" && <JobHistory data={data} state={state} />}
      {tab === "logs" && <LogTab data={data} state={state} />}
    </div>
  );
}
