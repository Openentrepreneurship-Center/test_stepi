"use client";

import { MessageSquare, ThumbsUp, ThumbsDown } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { api, type FeedbackEntry } from "@/lib/api";

// 서버 의견 길이 한도(schemas.py FeedbackUpsertRequest.comment max_length)
const MAX_COMMENT = 1000;

interface Props {
  jobId: string;
  applicantId: string;
  component: string;
  itemKey?: string;
  initialRating: boolean | null;
  /** 내 피드백에 붙인 의견(ACCT-002) */
  initialComment?: string | null;
  /** 관리자에게만: 다른 계정과 계정 없는 옛 피드백(ACCT-002 FR-009) */
  others?: FeedbackEntry[];
  label?: string;
  size?: "sm" | "md";
  /** 적절함·부적절함 없이 의견 칸만 늘 펼침(종합 의견, ACCT-002 FR-017) */
  commentOnly?: boolean;
  /** 관리자·핵심인재 유사도: 의견 단추·칸 없이 적절함·부적절함만, 종합 의견은 others 만 읽음(ACCT-002 CHG-003) */
  noComment?: boolean;
}

export default function FeedbackButtons({
  jobId,
  applicantId,
  component,
  itemKey = "",
  initialRating,
  initialComment = null,
  others = [],
  label,
  size = "md",
  commentOnly = false,
  noComment = false,
}: Props) {
  const [rating, setRating] = useState<boolean | null>(initialRating);
  const [comment, setComment] = useState<string>(initialComment ?? "");
  const [draft, setDraft] = useState<string>(initialComment ?? "");
  const [open, setOpen] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const popId = useId();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const dim = size === "sm" ? "h-7 px-2 text-[12.5px]" : "h-8 px-2.5 text-[13px]";
  const iconSize = size === "sm" ? 14 : 16;
  const commentOpen = commentOnly || open;
  const dirty = draft.trim() !== comment;

  // 저장하지 않은 의견이 있으면 새로고침·창 닫기 때 묻고 떠남(화면 안 이동은 칸을 벗어날 때 저장됨)
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // 평가와 의견을 한 건으로 저장. 둘 다 비면 지움(서버는 둘 다 빈 저장을 422 로 거절)
  const save = (nextRating: boolean | null, nextComment: string, after?: () => void) => {
    setError(null);
    startTransition(async () => {
      try {
        if (nextRating === null && !nextComment) {
          if (rating !== null || comment) await api.deleteFeedback(jobId, applicantId, component, itemKey);
        } else {
          await api.upsertFeedback(jobId, applicantId, {
            component,
            item_key: itemKey,
            rating: nextRating,
            comment: nextComment || null,
          });
        }
        setRating(nextRating);
        setComment(nextComment);
        after?.();
      } catch (e) {
        setError(e instanceof Error ? e.message : "오류");
      }
    });
  };

  // 쓰던 의견이 있으면 같이 저장함. 같은 단추를 다시 누르면 평가만 뺌. 부적절함을 새로 누르면 의견 칸을 펼침
  const pick = (next: boolean) => {
    const text = draft.trim();
    if (rating === next) return save(null, text, () => setDraft(text));
    save(next, text, () => {
      setDraft(text);
      if (next === false && !noComment) {
        setOpen(true);
        requestAnimationFrame(() => textRef.current?.focus());
      }
    });
  };

  // 의견 칸을 벗어나거나 닫을 때 바뀐 글을 저장함
  const flush = () => {
    const text = draft.trim();
    if (text !== comment) save(rating, text, () => setDraft(text));
  };

  const toggle = () => {
    if (open) flush();
    setOpen(!open);
    if (!open) requestAnimationFrame(() => textRef.current?.focus());
  };
  // 부품 안 단추를 누를 때 의견 칸이 초점을 잃지 않게 해 저장이 두 번 겹치지 않게 함
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  const baseBtn = `${dim} inline-flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border transition disabled:opacity-50`;
  const idleBtn = "border-[var(--line-strong)] text-[var(--ink-muted)] hover:bg-[var(--bg-2)]";

  const othersList = (
    <ul className="space-y-3">
      {others.map((o) => (
        <li key={o.account} className="text-[14.5px] leading-[1.6]">
          <span className="font-semibold text-[var(--ink)]">{o.account || "계정 없음"}</span>{" "}
          {o.rating !== null && (
            <span className={o.rating ? "text-[var(--good)]" : "text-[var(--bad)]"}>{o.rating ? "적절함" : "부적절함"}</span>
          )}
          {o.comment && <p className="mt-0.5 text-[var(--ink-muted)] whitespace-pre-wrap break-words">{o.comment}</p>}
        </li>
      ))}
    </ul>
  );

  // 관리자의 종합 의견 카드: 리뷰어들의 의견을 카드 안에 바로 보임
  if (noComment && commentOnly) return othersList;

  return (
    <div className={commentOnly ? "w-full" : "flex flex-col items-end gap-2"}>
      <div className="flex items-center gap-1.5">
        {label && (
          <span className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] mr-1">
            {label}
          </span>
        )}
        {!commentOnly && (
          <>
            <button
              type="button"
              aria-pressed={rating === true}
              onMouseDown={keepFocus}
              onClick={() => pick(true)}
              disabled={isPending}
              className={`${baseBtn} ${
                rating === true ? "bg-[var(--good)]/12 border-[var(--good)] text-[var(--good)]" : idleBtn
              }`}
            >
              <ThumbsUp size={iconSize} strokeWidth={1.8} aria-hidden="true" />
              적절함
            </button>
            <button
              type="button"
              aria-pressed={rating === false}
              onMouseDown={keepFocus}
              onClick={() => pick(false)}
              disabled={isPending}
              className={`${baseBtn} ${
                rating === false ? "bg-[var(--bad)]/10 border-[var(--bad)] text-[var(--bad)]" : idleBtn
              }`}
            >
              <ThumbsDown size={iconSize} strokeWidth={1.8} aria-hidden="true" />
              부적절함
            </button>
            {!noComment && <button
              type="button"
              aria-expanded={open}
              aria-controls={`${popId}-t`}
              onMouseDown={keepFocus}
              onClick={toggle}
              disabled={isPending}
              title={comment || "의견 쓰기"}
              className={`${baseBtn} ${comment ? "border-[var(--ink)] text-[var(--ink)]" : idleBtn}`}
            >
              <MessageSquare size={iconSize} strokeWidth={1.8} aria-hidden="true" />
              의견
            </button>}
          </>
        )}
        {others.length > 0 && (
          <>
            <button
              type="button"
              popoverTarget={`${popId}-o`}
              className={`${baseBtn} ${idleBtn} tabular-nums`}
            >
              다른 계정 {others.length}
            </button>
            <div id={`${popId}-o`} popover="auto" className="panel m-auto w-[min(560px,90vw)] max-h-[70vh] overflow-auto p-5">
              <div className="text-[14px] font-semibold text-[var(--ink)] mb-3">다른 계정의 피드백</div>
              {othersList}
            </div>
          </>
        )}
        {error && <span className="text-xs text-[var(--bad)]">!</span>}
      </div>
      {/* 의견 칸: 부적절함을 누르거나 의견 단추로 펼침. 칸을 벗어나거나 닫으면 저장함 */}
      {commentOpen && (
        <div className={commentOnly ? "w-full" : "w-[min(420px,80vw)]"}>
          <textarea
            id={`${popId}-t`}
            ref={textRef}
            value={draft}
            maxLength={MAX_COMMENT}
            rows={commentOnly ? 4 : 3}
            aria-label="의견 (선택, 1,000자 이내)"
            placeholder={rating === false ? "어떤 점이 부적절한지 적어 주십시오." : "의견 (선택, 1,000자 이내)"}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={flush}
            className="w-full rounded-md border border-[var(--line-strong)] p-2.5 text-[14.5px] leading-[1.6]"
          />
          <div className="mt-2 flex items-center justify-end gap-2">
            <span className={`mr-auto text-[12.5px] tabular-nums ${draft.length >= MAX_COMMENT ? "text-[var(--bad)] font-bold" : "text-[var(--ink-muted)]"}`}>
              {draft.length}/{MAX_COMMENT}
            </span>
            <button
              type="button"
              onMouseDown={keepFocus}
              disabled={isPending || !dirty}
              onClick={() => {
                const text = draft.trim();
                save(rating, text, () => {
                  setDraft(text);
                  if (!commentOnly) setOpen(false);
                });
              }}
              className="btn-primary"
            >
              저장
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
