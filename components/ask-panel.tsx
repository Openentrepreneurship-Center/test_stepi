"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Send } from "lucide-react";
import { api, ApiError, failText, type AskCitation } from "@/lib/api";

// 결과 조회 간격(ms). 답 제한 시간은 서버(ASK_TIMEOUT_SECONDS)가 정함
const POLL_MS = 2000;

const SECTION_NAMES: Record<string, string> = {
  profile: "기본 정보",
  summary: "종합 요약",
  dept_fit: "직군 적합도",
  interview: "추천 면접 질문",
  talent: "인재상 유형",
};
const sectionName = (s: string) =>
  s.startsWith("job_fit:") ? `직무 적합도 ${s.slice(8)}` : (SECTION_NAMES[s] ?? s);

type Turn = { question: string; answer?: string; citations?: AskCitation[]; error?: string };

/** 지원자 한 명의 분석 결과에 묻고 답 받기(CHAT-001). 대화는 이 화면 상태에만 있음 */
export default function AskPanel({ jobId, applicantId }: { jobId: string; applicantId: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const update = (i: number, patch: Partial<Turn>) =>
    alive.current && setTurns((prev) => prev.map((t, j) => (j === i ? { ...t, ...patch } : t)));

  const submit = async () => {
    const question = text.trim();
    if (busy || !question) return;
    const history = turns.flatMap((t) => (t.answer ? [{ question: t.question, answer: t.answer }] : []));
    const i = turns.length;
    setTurns([...turns, { question }]);
    setText("");
    setBusy(true);
    try {
      const { task_id } = await api.ask(jobId, applicantId, question, history);
      while (alive.current) {
        await new Promise((r) => setTimeout(r, POLL_MS));
        // 망 오류·502·504 는 다음 조회 때 다시 하고 그 밖 실패는 끝냄(제한 시간은 서버 503 이 정함)
        const res = await api.askResult(jobId, applicantId, task_id).catch((e) => {
          if (e instanceof ApiError && e.status !== 502 && e.status !== 504) throw e;
          return null;
        });
        if (res?.status === "done") {
          update(i, { answer: res.answer, citations: res.citations });
          break;
        }
      }
    } catch (e) {
      update(i, { error: failText(e, "질문에 실패하였습니다.") });
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <section className="panel mt-6">
      <div className="pb-3.5 mb-4 border-b border-[var(--line)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="mark" />
          <h2 className="text-[18px] font-bold tracking-[-0.012em] text-[var(--ink)]">분석 결과 질문</h2>
        </div>
        <p className="mt-1.5 text-[17px] text-[var(--ink-muted)] leading-[1.6] break-keep">
          이 지원자의 분석 결과에 대해 질문하면 결과에 있는 문장을 근거로 답합니다. 대화는 화면을 떠나면 저장되지 않습니다.
        </p>
      </div>

      {turns.length > 0 && (
        <div className="mb-5">
          {turns.map((t, i) => (
            <div key={i} className={`py-4 ${i > 0 ? "border-t border-[var(--line)]" : ""}`}>
              <p className="text-[15.5px] leading-[1.75] text-[var(--ink)] font-bold whitespace-pre-wrap">{t.question}</p>
              {t.error ? (
                <p role="alert" className="mt-2 flex items-start gap-1.5 text-[15px] leading-[1.7] text-[var(--bad)]">
                  <AlertTriangle size={16} className="mt-[4px] shrink-0" />
                  {t.error}
                </p>
              ) : t.answer == null ? (
                <p className="mt-2 inline-flex items-center gap-2 text-[15px] text-[var(--ink-muted)]" aria-live="polite">
                  <Loader2 size={15} className="animate-spin" />
                  답을 만드는 중입니다.
                </p>
              ) : (
                <>
                  <p className="mt-2 text-[15.5px] leading-[1.75] text-[var(--ink)] whitespace-pre-wrap">{t.answer}</p>
                  {!!t.citations?.length && (
                    <ul className="mt-3 space-y-2.5">
                      {t.citations.map((c, k) => (
                        <li key={k} className="flex flex-wrap items-baseline gap-2">
                          <span className="shrink-0 inline-block px-2 py-0.5 rounded-full border border-[var(--line-strong)] text-[11px]">
                            {sectionName(c.section)}
                          </span>
                          {!c.in_result && (
                            <span className="shrink-0 inline-block px-2 py-0.5 rounded-full border border-[var(--bad)] text-[var(--bad)] text-[11px] font-bold">
                              결과에 없음
                            </span>
                          )}
                          <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">{c.applicant_id}</span>
                          <p className="basis-full text-[15px] leading-[1.7] text-[var(--ink-muted)]">{c.text}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <form
        className="flex items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <textarea
          className="input flex-1"
          rows={2}
          value={text}
          placeholder="예: 직무 적합도 근거를 알려줘"
          aria-label="질문"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit();
            }
          }}
        />
        <button type="submit" disabled={busy || !text.trim()} className="btn-primary inline-flex items-center gap-2 shrink-0">
          <Send size={14} />
          질문하기
        </button>
      </form>
    </section>
  );
}
