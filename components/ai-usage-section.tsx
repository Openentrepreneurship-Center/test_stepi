import type { AiDetection } from "@/lib/api";
import type { AiDetectionCharExplanation, AiDetectionStyleExplanation } from "@/lib/ai-detection";
import { aiAnalysisTime, aiDetectionStatus, aiUsageHeadline } from "@/lib/ai-usage";

function PatternExcerpt({ item }: { item: AiDetectionCharExplanation["items"][number] }) {
  const chars = Array.from(item.excerpt);
  return <blockquote className="mt-2 break-words rounded-md bg-[var(--bg-2)] p-3 leading-7">
    {chars.slice(0, item.match_start).join("")}
    <mark className="rounded-sm bg-amber-100 px-0.5 font-semibold text-slate-900">{chars.slice(item.match_start, item.match_end).join("")}</mark>
    {chars.slice(item.match_end).join("")}
  </blockquote>;
}

/** 특징 종류에 맞춘 값 표시. 비율은 %, 문장 길이는 글자 수 */
function styleValue(feature: string, v: number | null): string {
  if (v === null) return "해당 자리 없음";
  if (feature.startsWith("sent_mean") || feature.startsWith("sent_std")) return `${v.toFixed(1)}자`;
  if (feature.startsWith("sent_cv") || feature.startsWith("mattr50")) return v.toFixed(2);
  return `${(v * 100).toFixed(2)}%`;
}

function DirectionTag({ raises }: { raises: boolean }) {
  return <span className={`shrink-0 text-[15px] font-bold ${raises ? "text-[var(--bad)]" : "text-[var(--good)]"}`}>
    {raises ? "점수를 높인 항목" : "점수를 낮춘 항목"}
  </span>;
}

function StyleItems({ explanation }: { explanation: AiDetectionStyleExplanation }) {
  if (!explanation.items.length) return <p>표시할 수 있는 항목이 없습니다.</p>;
  const columns = [true, false].map((raises) => ({ raises, items: explanation.items.filter((i) => (i.direction === "raises") === raises) }));
  return <>
    <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
      {columns.map(({ raises, items }) => <div key={String(raises)}>
        <DirectionTag raises={raises} />
        {items.length ? <ul className="mt-1 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {items.map((item) => {
            const [name, scope] = item.label.split(" · ");
            const sub = [scope, `학습 자료 평균 ${styleValue(item.feature, item.reference)}`].filter(Boolean).join(" · ");
            // 가운데 눈금 = 학습 자료 평균, 막대 끝 = 평균의 두 배
            const fill = item.value === null || item.reference <= 0 ? null : Math.min(item.value / item.reference / 2, 1) * 100;
            return <li key={item.feature} className="break-inside-avoid py-3">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">{name}</span>
                <span className="shrink-0 font-semibold tabular-nums">{styleValue(item.feature, item.value)}</span>
              </div>
              {fill !== null && <div className="relative mt-1.5 h-2 rounded-full bg-[var(--line)]" aria-hidden>
                <div className={`h-full rounded-full ${raises ? "bg-[var(--bad)]" : "bg-[var(--good)]"}`} style={{ width: `${fill}%` }} />
                <div className="absolute -top-1 left-1/2 h-4 w-0.5 bg-[var(--ink)]" />
              </div>}
              <p className="mt-1 text-[15px] tabular-nums text-[var(--ink-muted)]">{sub}</p>
            </li>;
          })}
        </ul> : <p className="mt-1">없음</p>}
      </div>)}
    </div>
    <p className="text-[15px] text-[var(--ink-muted)]">막대 가운데 눈금이 학습 자료 평균입니다. 영향이 큰 항목만 표시하며, 나머지 항목도 점수에 포함됩니다.</p>
  </>;
}

function CharItems({ explanation }: { explanation: AiDetectionCharExplanation }) {
  if (!explanation.items.length) return <p>표시할 수 있는 대표 표현이 없습니다.</p>;
  return <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
    {explanation.items.map((item, index) => <li key={`${item.question_index}-${item.pattern}-${index}`} className="break-inside-avoid py-3.5">
      <div className="flex items-baseline justify-between gap-4">
        <p><span className="font-semibold">문항 {item.question_index + 1}</span><span className="ml-2 break-all">“{item.pattern}”</span></p>
        <DirectionTag raises={item.direction === "raises"} />
      </div>
      <PatternExcerpt item={item} />
    </li>)}
  </ul>;
}

/** Rendering and printing only read stored results. */
export default function AiUsageSection({ detection }: { detection?: AiDetection }) {
  const result = detection?.last_success;
  const explanation = result?.explanation;
  const headline = aiUsageHeadline(detection);
  // 문자 패턴 모델(10/22)로 저장된 옛 결과는 옛 설명 그대로 보여 줌
  const isChar = !!result?.model_version.startsWith("common-char");
  return (
    <div className="space-y-6 text-base leading-7">
      <section aria-label="AI 검토 결과 요약">
        <p className="font-medium text-[var(--ink-muted)]">실험 의심 점수</p>
        <p className="mt-1 tabular-nums">
          <span className="text-[44px] font-bold leading-none text-[var(--ink)]">{result ? headline.value : "-"}</span>
          {result && <span className="ml-1 font-medium text-[var(--ink-muted)]">/ 100</span>}
        </p>
        <p className="mt-2 text-[15px] text-[var(--ink-muted)]">
          {aiDetectionStatus(detection)}
          {result && <> · 기준 {result.threshold_score.toFixed(1)}점 <strong className="text-[var(--ink)]">{result.threshold_applied === false ? "비교 안 함(80자 미만 답변 있음)" : result.threshold_exceeded ? "초과" : "이하"}</strong> · {aiAnalysisTime(result.analyzed_at)}</>}
        </p>
        {detection?.stale && <p role="status" className="mt-2 font-semibold">이전 자기소개서의 결과입니다. 다시 검토해 주십시오.</p>}
        {result && detection?.status !== "succeeded" && <p className="mt-2">마지막으로 성공한 검토 결과입니다.</p>}
      </section>

      <section aria-label={isChar ? "점수에 영향을 준 표현" : "점수에 영향을 준 문체 항목"} className="space-y-3">
        <h3 className="text-lg font-bold">{isChar ? "점수에 영향을 준 표현" : "점수에 영향을 준 문체 항목"}</h3>
        {explanation?.version === "style-contribution-v1" ? <StyleItems explanation={explanation} />
          : explanation ? <CharItems explanation={explanation} />
          : <p>{result ? "이전 분석 결과에는 근거가 저장되어 있지 않습니다. ‘AI 검토 실행’을 다시 누르면 함께 저장됩니다." : "AI 검토를 실행하면 점수와 문체 항목이 표시됩니다."}</p>}
      </section>

      <p>높은 점수나 강조된 항목만으로 AI 사용을 확정하지 말고, 자기소개서 내용과 함께 검토해 주십시오.</p>

      <details className="break-words border-t border-[var(--line-strong)] pt-4">
        <summary className="cursor-pointer font-semibold">분석 방법 및 세부정보</summary>
        <div className="mt-3 space-y-3">
          <p>{isChar
            ? "자기소개서를 2~4글자 패턴으로 나누어 사람 작성 자료와 AI 작성 예시로 학습한 모델에 넣고, 패턴별 영향을 합산해 0~100점으로 바꿉니다."
            : "네 답변의 문장 길이와 변동, 문장부호·숫자·영문·줄바꿈 비율, 어휘 다양도, 연결어미 뒤 쉼표, 띄어쓰기 습관을 재고, 사람 작성 자료와 AI 작성 예시로 학습한 모델에 넣어 0~100점으로 바꿉니다."}
            {" "}높을수록 학습한 AI 예시 쪽에 가깝다는 뜻이며, AI 사용 비율이나 작성 확률이 아닙니다.</p>
          {!!result?.warnings.length && <ul className="list-disc space-y-1 pl-5">{result.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>}
          {result && <div className="space-y-1 text-[15px] text-[var(--ink-muted)]">
            <div>모델 버전 {result.model_version} · 점수 보정 버전 {result.calibration_version} · 입력 처리 버전 {result.normalization_version}</div>
            <div>기준 점수 {result.threshold_score.toPrecision(6)} / 100.{result.threshold_applied !== false && " 반올림 전 점수로 비교합니다."}</div>
          </div>}
          {detection?.last_attempt?.error_code && <p>최근 실행 오류: {detection.last_attempt.error_code}</p>}
        </div>
      </details>
    </div>
  );
}
