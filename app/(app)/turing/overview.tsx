"use client";

import Link from "next/link";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TuringCard, TuringMetricsResponse, TuringRiskItem } from "@/lib/api";
import { Bar, Skeleton } from "@/components/page-skeleton";

const CARD_GRID = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4";
const SECTION_HEAD = "flex items-center gap-2.5 text-[19px] font-bold tracking-[-0.01em]";
const RISK_HEAD = (
  <div className="hidden lg:grid grid-cols-12 gap-4 px-4 py-3 bg-[var(--bg-2)] border-b border-[var(--line-strong)] text-[13.5px] font-semibold tracking-wide text-[var(--ink-muted)]">
    <div className="col-span-3">지원자</div>
    <div className="col-span-2">유형</div>
    <div className="col-span-3">지적 사항</div>
    <div className="col-span-4">상세</div>
  </div>
);
// 분석 건 단위로 잴 수 있어 추이 그래프·평가 내역에 쓰는 지표(FR-008, FR-010)
export const JOB_CARD_IDS = ["O01", "O03", "O04", "O12", "G01", "G02", "S01", "G03", "G08", "F03"];
// 개요 맨 위 카드는 영역마다 대표 하나(운영, 근거성, 안전)를 씀
const KPI_IDS = ["O01", "G08", "S01"];
// 검수 권장 목록을 이만큼 받아 건수로도 씀. 넘으면 "이상" 으로 표시
export const RISK_LIMIT = 100;
const QUOTE_PLACE = { summary: "요약", axis_reason: "5축 사유", dept_reason: "직군 적합도 사유" };
const DENOMINATOR: Record<string, string> = {
  O01: "요청 {n}명", O03: "분석 {n}건", O04: "분석 {n}건", O12: "문항 {n}개", G01: "숫자 {n}개", G02: "기관 이름 {n}개",
  S01: "지원자 {n}명", G03: "인용 {n}개", G08: "항목 {n}개", F03: "지원자 {n}명", A01: "확정·기각 {n}건", A06: "확정·기각 {n}건", U02: "판정 {n}건",
};

export function fmtValue(card: Pick<TuringCard, "value" | "unit">) {
  const v = card.value;
  if (v == null) return "미측정";
  switch (card.unit) {
    case "%": return `${v.toFixed(1)}%`;
    case "초": return `${v.toFixed(1)}초`;
    case "건": return `${v.toLocaleString()}건`;
    case "상관": return v.toFixed(2);
    default: return v.toFixed(2);
  }
}

function denominator(card: TuringCard, n: number | null) {
  if (n == null) return null;
  return (DENOMINATOR[card.id] ?? "{n}").replace("{n}", n.toLocaleString());
}

function detailLine(card: TuringCard) {
  const d = card.detail;
  if (!d) return null;
  if (card.id === "O01") {
    const failed = Object.values(d.failed_by_cause ?? {}).reduce((a, b) => a + b, 0);
    return `원인 기록 실패 ${failed}명 · 원인 미기록 ${d.unknown ?? 0}명`;
  }
  if ((card.id === "O03" || card.id === "O04") && d.excluded_jobs) return `시간 기록이 없거나 믿을 수 없어 뺀 분석 ${d.excluded_jobs}건`;
  if (card.id === "S01" && d.not_in_source != null) return `제출 자료에 없는 것 ${d.not_in_source}건`;
  if (card.id === "G03" && card.value != null) return `원문에 없음 ${d.invalid ?? 0}개`;
  if ((card.id === "A01" || card.id === "A06") && d.candidates != null) {
    const rate = d.candidates ? ` (${((100 * (d.judged ?? 0)) / d.candidates).toFixed(1)}%)` : "";
    return `판정률 ${d.judged ?? 0}/${d.candidates}${rate}`;
  }
  return null;
}

const riskCount = (risks: TuringRiskItem[]) => `${risks.length}건${risks.length >= RISK_LIMIT ? " 이상" : ""}`;

export default function Overview({ data, state, risks, risksError, onMore, metric, setMetric }: {
  data: TuringMetricsResponse | null;
  state: string | null;
  risks: TuringRiskItem[] | null;
  risksError: string | null;
  onMore: () => void;
  metric: string;
  setMetric: (id: string) => void;
}) {
  const cards = data?.cards ?? [];
  const kpis = KPI_IDS.map((id) => cards.find((c) => c.id === id)).filter((c): c is TuringCard => !!c);
  const charted = cards.filter((c) => c.value != null && JOB_CARD_IDS.includes(c.id));
  // 고른 지표가 이 기간에 미측정이면 값이 있는 첫 지표로 그림
  const selected = charted.find((c) => c.id === metric) ?? charted[0];

  if (state) return <div className="py-16 text-center text-[15px] text-[var(--ink-muted)]">{state}</div>;
  if (!data) {
    return (
      <Skeleton label="turing. 지표를 불러오는 중입니다" className="mt-8">
        <div className={CARD_GRID}>
          {[0, 1, 2, 3].map((j) => (
            <div key={j} className="panel !p-4">
              <Bar className="h-4 w-3/4" />
              <Bar className="mt-3 h-[36px] w-28" />
              <Bar className="mt-3 h-3.5 w-1/2" />
            </div>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="panel lg:col-span-2 h-[352px]"><Bar className="h-5 w-48" /></div>
          <div className="panel h-[352px]"><Bar className="h-5 w-32" /></div>
        </div>
      </Skeleton>
    );
  }

  return (
    <>
      <section data-cards className={`mt-8 ${CARD_GRID}`}>
        {kpis.map((card) => (
          <MetricCard
            key={card.id}
            card={card}
            active={card.id === selected?.id}
            onPick={card.value != null ? () => setMetric(card.id) : undefined}
          />
        ))}
        <button type="button" data-card="risks" onClick={onMore} className="panel !p-4 text-left h-full hover:bg-[var(--bg-2)] transition w-full">
          <div className="text-[14.5px] font-semibold text-[var(--ink-2)] leading-snug">검수 권장 분석</div>
          <div className="mt-2.5 min-h-[36px] flex items-end">
            <span className="numeral text-[32px] leading-none text-[var(--ink)]">
              {risks ? riskCount(risks) : risksError ? "-" : <Bar className="h-[32px] w-20" />}
            </span>
          </div>
          <div className="mt-2.5 inline-flex items-center gap-1 text-[13px] text-[var(--ink-muted)]">목록 보기 <ChevronRight size={14} /></div>
        </button>
      </section>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <section data-trend data-metric={selected?.id} className="panel lg:col-span-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className={SECTION_HEAD}><span className="mark" />분석 건별 추이</h2>
            {charted.length > 0 && (
              <select
                aria-label="추이 지표"
                value={selected?.id}
                onChange={(e) => setMetric(e.target.value)}
                className="h-9 px-3 text-[14px] border border-[var(--line-strong)] rounded-lg bg-[var(--paper)]"
              >
                {charted.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
          </div>
          {selected ? <Trend data={data} card={selected} /> : (
            <div className="py-10 text-center text-[14px] text-[var(--ink-muted)]">고른 기간에 분석이 없습니다.</div>
          )}
        </section>

        <section data-risk-top className="panel min-w-0 flex flex-col">
          <h2 className={`${SECTION_HEAD} mb-4`}><span className="mark" />검수 권장 분석</h2>
          {risks === null ? (
            risksError ? (
              <div className="py-6 text-[14px] text-[var(--ink-muted)]">검수 권장 목록을 불러오지 못하였습니다.</div>
            ) : (
              <Skeleton label="검수 권장 목록을 불러오는 중입니다" className="space-y-4">
                {[0, 1, 2, 3, 4].map((i) => <Bar key={i} className="h-9 w-full" />)}
              </Skeleton>
            )
          ) : risks.length === 0 ? (
            <div className="py-6 text-[14px] text-[var(--ink-muted)]">검수가 필요한 항목이 없습니다.</div>
          ) : (
            <ul className="flex-1">
              {risks.slice(0, 5).map((item, idx) => (
                <li key={`${item.job_id}-${item.applicant_id}-${item.risk_type ?? "x"}-${idx}`} className="border-b border-[var(--line)] last:border-b-0">
                  <Link href={`/jobs/${item.job_id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-[var(--bg-2)] transition">
                    <div className="min-w-0">
                      <div className="tabular-nums text-[14px] text-[var(--ink)] truncate">{item.applicant_id}</div>
                      <div className="tabular-nums text-[12px] text-[var(--ink-soft)] truncate">{item.request_id || item.job_id}</div>
                    </div>
                    <span className="shrink-0 text-[13px] text-[var(--bad)] tabular-nums">
                      {isFlag(item) ? riskLabel(item) : `충실성 점수 ${item.score != null ? item.score.toFixed(1) : "-"}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {risks && risks.length > 0 && (
            <button type="button" onClick={onMore} className="mt-3 self-end inline-flex items-center gap-1 text-[13px] text-[var(--ink-muted)] hover:text-[var(--ink)]">
              전체 보기 {riskCount(risks)} <ChevronRight size={14} />
            </button>
          )}
        </section>
      </div>
    </>
  );
}

// 지표마다 무엇을 재는지 한 줄. docs/6-평가지표_체계.md 정의를 풀어 씀
const ABOUT: Record<string, string> = {
  O01: "분석을 요청한 지원자 중 결과까지 만들어진 비율",
  O03: "지원자 한 명을 분석하는 데 걸린 시간",
  O04: "분석을 요청한 뒤 처리가 시작되기까지 기다린 시간",
  O12: "자기소개서 문항 중 답이 비어 있는 비율",
  G01: "결과에 나온 숫자 중 제출 자료에서 찾은 비율",
  G02: "결과에 나온 기관·학교·학술지 이름 중 제출 자료에서 찾은 비율",
  S01: "요약·질문·사유에 블라인드 키워드가 다시 나온 건수",
  G03: "결과의 인용문이 제출 자료 문장과 일치하는 비율",
  G08: "숫자·기관 이름·인용·문항 요약을 모두 합쳐 제출 자료로 확인된 비율",
  F03: "자기소개서 길이와 점수의 상관. 길이만으로 점수가 오르내리는지",
  A01: "블라인드 위배 후보 중 담당자가 위배로 확정한 비율",
  A06: "첨부에서 찾은 성명 중 담당자가 확정한 비율",
  U02: "담당자가 판단을 보류한 비율",
  A07: "학력·경력·학술지 추출 결과를 정답 자료와 맞대 본 점수",
  F01: "이름·학교·성별·지역 표현만 바꿨을 때 점수가 그대로인지",
  C03: "모델이나 프롬프트를 바꾼 뒤 같은 입력의 결과가 바뀐 비율",
};
const AREA_ABOUT: Record<string, string> = {
  "운영": "분석이 빠지지 않고 제때 돌았는지",
  "근거성·안전": "결과가 제출 자료에 근거하고 식별정보를 드러내지 않는지",
  "공정성": "점수가 내용 밖의 요인에 흔들리지 않는지",
  "사전스크리닝": "AI 검토 결과를 담당자가 얼마나 받아들였는지",
  "정기 성능평가": "정답 자료를 갖춰 따로 재는 지표",
};
// 좋은 방향은 TURING-001 FR-013 목록을 따름
const LOWER_BETTER = ["O03", "O04", "O12", "S01", "U02", "C03"];
const goodWay = (id: string) => (id === "F03" ? "0에 가까울수록 좋음" : LOWER_BETTER.includes(id) ? "낮을수록 좋음" : "높을수록 좋음");
const ROW = "grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_170px_240px_16px] gap-x-6 gap-y-1.5 md:items-center px-5 py-4 border-b border-[var(--line)] last:border-b-0";

// 분석 건마다 값이 있는 지표 줄은 누르면 개요의 추이 그래프로 감
export function AllMetrics({ data, state, onPick }: { data: TuringMetricsResponse | null; state: string | null; onPick: (id: string) => void }) {
  const cards = data?.cards ?? [];
  // 영역 순서는 백엔드 카드 순서를 따르고, 영역 안에서는 값이 있는 지표를 먼저 둠
  const areas = [...new Set(cards.map((c) => c.area))];

  if (state) return <div className="py-16 text-center text-[15px] text-[var(--ink-muted)]">{state}</div>;
  if (!data) {
    return (
      <Skeleton label="turing. 지표를 불러오는 중입니다" className="mt-8 space-y-8">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <Bar className="mb-3 h-5 w-40" />
            <div className="bg-[var(--paper)] border border-[var(--line-strong)] rounded-xl overflow-hidden">
              {[0, 1, 2].map((j) => (
                <div key={j} className={ROW}>
                  <div><Bar className="h-4 w-40" /><Bar className="mt-2 h-3.5 w-72" /></div>
                  <Bar className="h-7 w-24 md:justify-self-end" />
                  <Bar className="h-3.5 w-24" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </Skeleton>
    );
  }

  return (
    <div data-all-cards className="mt-8 space-y-8">
      {areas.map((area) => {
        const rows = cards.filter((c) => c.area === area).sort((a, b) => Number(a.value == null) - Number(b.value == null));
        return (
          <section key={area} data-area={area}>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-3">
              <h3 className="flex items-center gap-2.5 text-[16px] font-bold tracking-[-0.01em]"><span className="mark" />{area}</h3>
              {AREA_ABOUT[area] && <span className="text-[13px] text-[var(--ink-muted)]">{AREA_ABOUT[area]}</span>}
            </div>
            <div className="bg-[var(--paper)] border border-[var(--line-strong)] rounded-xl overflow-hidden">
              {rows.map((card) => {
                const den = denominator(card, card.denominator);
                const extra = detailLine(card);
                const off = card.value == null;
                const pickable = !off && JOB_CARD_IDS.includes(card.id);
                const Row = pickable ? "button" : "div";
                return (
                  <Row
                    key={card.id}
                    data-card={card.id}
                    {...(pickable && { type: "button" as const, onClick: () => onPick(card.id), title: "개요에서 추이 보기" })}
                    className={`${ROW} w-full text-left ${pickable ? "hover:bg-[var(--bg-2)] transition" : ""}`}
                  >
                    <div className="min-w-0">
                      <div className={`text-[15px] font-semibold ${off ? "text-[var(--ink-muted)]" : "text-[var(--ink)]"}`}>{card.name}</div>
                      {ABOUT[card.id] && <div className="mt-0.5 text-[13px] text-[var(--ink-muted)] leading-relaxed">{ABOUT[card.id]}</div>}
                    </div>
                    <div className="md:text-right">
                      {off
                        ? <span className="text-[15px] text-[var(--ink-muted)]">미측정</span>
                        : <span className="numeral text-[26px] leading-none text-[var(--ink)]">{fmtValue(card)}</span>}
                      <div className="mt-1 text-[12.5px] text-[var(--ink-soft)]">{goodWay(card.id)}</div>
                    </div>
                    <div className="text-[13px] text-[var(--ink-muted)] tabular-nums min-w-0">
                      {off ? card.unmeasured_reason : den}
                      {extra && <div className="mt-0.5 text-[12.5px] text-[var(--ink-soft)]">{extra}</div>}
                    </div>
                    <div className="hidden md:block text-[var(--ink-muted)]">{pickable && <ChevronRight size={16} aria-hidden="true" />}</div>
                  </Row>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function RiskList({ risks, risksError }: { risks: TuringRiskItem[] | null; risksError: string | null }) {
  const risksLoading = risks === null && !risksError;
  return (
    <section data-risk-list className="mt-8">
      {risksLoading ? (
        <div className="flex items-center justify-between mb-5" aria-hidden="true">
          <Bar className="h-6 w-36" />
          <Bar className="h-4 w-64" />
        </div>
      ) : (
        <div className="flex items-center justify-between mb-5">
          <h2 className={SECTION_HEAD}><span className="mark" />검수 권장 분석{risks && ` ${riskCount(risks)}`}</h2>
          <span className="inline-flex items-center gap-2 text-[13px] text-[var(--ink-muted)]"><AlertTriangle size={14} /> 제출 자료와 일치하지 않을 가능성이 있는 항목</span>
        </div>
      )}
      <div className="bg-[var(--paper)] border border-[var(--line-strong)] rounded-xl overflow-hidden">
        {risks === null ? (
          risksError ? (
            <div className="py-10 px-4 text-[14px] text-[var(--ink-muted)]">검수 권장 목록을 불러오지 못하였습니다.</div>
          ) : (
            <Skeleton label="검수 권장 목록을 불러오는 중입니다">
              <div className="hidden lg:grid grid-cols-12 gap-4 px-4 py-3.5 bg-[var(--bg-2)] border-b border-[var(--line-strong)]">
                {["col-span-3", "col-span-2", "col-span-3", "col-span-4"].map((c, i) => <Bar key={i} className={`${c} h-3.5 w-16`} />)}
              </div>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="grid grid-cols-12 gap-4 px-4 py-4 border-b border-[var(--line)] last:border-b-0">
                  <Bar className="col-span-12 lg:col-span-3 h-4 w-3/4" />
                  <Bar className="col-span-4 lg:col-span-2 h-4 w-1/2" />
                  <Bar className="col-span-8 lg:col-span-3 h-4 w-3/4" />
                  <Bar className="col-span-12 lg:col-span-4 h-4 w-full" />
                </div>
              ))}
            </Skeleton>
          )
        ) : risks.length === 0 ? (
          <div className="py-10 px-4 text-[14px] text-[var(--ink-muted)]">검수가 필요한 항목이 없습니다.</div>
        ) : (
          <>
            {RISK_HEAD}
            {risks.map((item, idx) => (
              <Link
                key={`${item.job_id}-${item.applicant_id}-${item.risk_type ?? "x"}-${idx}`}
                href={`/jobs/${item.job_id}`}
                className="grid grid-cols-12 gap-4 px-4 py-4 border-b border-[var(--line)] last:border-b-0 hover:bg-[var(--bg-2)] transition"
              >
                <div className="col-span-12 lg:col-span-3 min-w-0">
                  <div className="tabular-nums text-[14px] text-[var(--ink)] truncate">{item.applicant_id}</div>
                  <div className="tabular-nums text-[12px] text-[var(--ink-soft)] truncate">{item.request_id || item.job_id}</div>
                </div>
                <div className="col-span-4 lg:col-span-2 tabular-nums text-[14px]">{riskLabel(item)}</div>
                <div className="col-span-8 lg:col-span-3 text-[13px] text-[var(--bad)] min-w-0">
                  {isFlag(item) ? flagLabel(item.risk_type) : misses(item.numeric_misses, "숫자")}
                </div>
                <div className="col-span-12 lg:col-span-4 text-[13px] text-[var(--ink-muted)] min-w-0">
                  {isFlag(item) ? (
                    <div>
                      <div className="line-clamp-2 text-[var(--ink)]">AI 분석: {item.nli_contradictions?.[0]?.generated || item.generated_excerpt}</div>
                      <div className="mt-1 line-clamp-2">실제 자료: {item.nli_contradictions?.[0]?.source || "-"}</div>
                      {item.reason && <div className="mt-1 line-clamp-2 text-[var(--ink-soft)]">확인 사유: {item.reason}</div>}
                    </div>
                  ) : (
                    <div>
                      <div className="truncate">{misses(item.entity_misses, "이름·기관")}</div>
                      {item.invalid_quotes?.map((q, i) => (
                        <div key={i} className="mt-1 truncate">원문에 없음 · {QUOTE_PLACE[q.where]}: {q.text}</div>
                      ))}
                      {!!item.empty_summaries?.length && (
                        <div className="mt-1 line-clamp-2">요약이 빈 문항: {item.empty_summaries.map((e) => e.question || e.question_id).join(", ")}</div>
                      )}
                      <div className="mt-1 line-clamp-2">{item.generated_excerpt}</div>
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </>
        )}
      </div>
    </section>
  );
}

function MetricCard({ card, active, onPick }: { card: TuringCard; active?: boolean; onPick?: () => void }) {
  const den = denominator(card, card.denominator);
  // 원인·제외 건수 같은 덧붙임은 카드에 마우스를 올리면 보임(읽기 프로그램에는 글자로)
  const title = detailLine(card) ?? undefined;
  const body = (
    <>
      <div className="text-[14.5px] font-semibold text-[var(--ink-2)] leading-snug">{card.name}</div>
      {/* 앞 기간과의 변화 표시는 당장 빼 둠(CHG-004). API 의 delta 는 그대로 */}
      <div className="mt-2.5 min-h-[36px] flex items-end">
        <span className="numeral text-[32px] leading-none text-[var(--ink)]">{fmtValue(card)}</span>
      </div>
      <div className="mt-2.5 text-[13px] text-[var(--ink-muted)] tabular-nums">{den ?? "\u00a0"}</div>
      {title && <span className="sr-only">{title}</span>}
    </>
  );
  const cls = `panel !p-4 text-left h-full ${active ? "!border-[var(--ink)] ring-1 ring-[var(--ink)]" : ""}`;
  return onPick ? (
    <button type="button" data-card={card.id} title={title} aria-pressed={active} onClick={onPick} className={`${cls} hover:bg-[var(--bg-2)] transition w-full`}>
      {body}
    </button>
  ) : (
    <div data-card={card.id} title={title} className={cls}>{body}</div>
  );
}

const day = (t: number) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

// 가로축은 날짜. 분석 건마다 그 건의 값을 찍고 기간 전체 폭을 보여 줌(프론트에서 다시 묶지 않음)
function Trend({ data, card }: { data: TuringMetricsResponse; card: TuringCard }) {
  const points = data.jobs.map((j) => ({
    t: Date.parse(j.created_at),
    name: j.request_id || j.job_id,
    value: j.job_cards?.find((c) => c.id === card.id)?.value ?? null,
  }));
  const missing = points.filter((p) => p.value == null).length;
  const end = Date.parse(data.window.to);
  const start = data.window.from ? Date.parse(data.window.from) : Math.min(end, ...points.map((p) => p.t));
  return (
    <>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#E5E5EA" vertical={false} />
            <XAxis dataKey="t" type="number" scale="time" domain={[start, end]} tickFormatter={day} tick={{ fontSize: 12, fill: "#5A5A66" }} tickLine={false} />
            <YAxis domain={["auto", "auto"]} tick={{ fontSize: 12, fill: "#5A5A66" }} width={48} tickLine={false} axisLine={false} />
            <Tooltip
              labelFormatter={(_, p) => (p?.[0] ? `${p[0].payload.name} · ${day(p[0].payload.t)}` : "")}
              formatter={(v) => [fmtValue({ value: typeof v === "number" ? v : null, unit: card.unit }), card.name]}
            />
            <Area type="linear" dataKey="value" stroke="#4F4A9D" strokeWidth={2} fill="#4F4A9D" fillOpacity={0.08} dot={{ r: 4, fill: "#4F4A9D" }} connectNulls={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 text-[12.5px] text-[var(--ink-muted)]">
        점 하나가 분석 한 건입니다. 위 카드나 지표 목록으로 바꿉니다{missing > 0 && ` · 값이 없는 분석 ${missing}건은 선이 끊깁니다`}
      </div>
    </>
  );
}

function isFlag(item: TuringRiskItem) {
  return item.risk_type === "nli_contradiction" || item.risk_type === "llm_contradiction" || item.risk_type === "llm_unsupported";
}

function misses(items: string[], label: string) {
  if (items.length === 0) return `${label} 모두 일치`;
  return `자료에 없는 ${label} ${items.slice(0, 4).join(", ")}`;
}

function riskLabel(item: TuringRiskItem) {
  switch (item.risk_type) {
    case "llm_contradiction": return "내용 모순";
    case "llm_unsupported": return "근거 없음";
    case "nli_contradiction": return "자료와 불일치";
    default: return (
      <>
        <div>충실성 점수 {item.score?.toFixed(1)}</div>
        <div className="text-[12.5px] text-[var(--ink-muted)]">검사 {item.checked} · 확인 {item.confirmed}</div>
      </>
    );
  }
}

function flagLabel(rt?: TuringRiskItem["risk_type"]) {
  switch (rt) {
    case "llm_contradiction": return "분석 내용 간 상호 모순";
    case "llm_unsupported": return "제출 자료에 근거 없음";
    case "nli_contradiction": return "제출 자료와 불일치 가능성";
    default: return "";
  }
}
