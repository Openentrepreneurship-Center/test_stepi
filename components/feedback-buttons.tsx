"use client";

import { MessageSquare, ThumbsUp, ThumbsDown } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { api, type FeedbackEntry } from "@/lib/api";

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
}: Props) {
  const [rating, setRating] = useState<boolean | null>(initialRating);
  const [comment, setComment] = useState<string>(initialComment ?? "");
  const [draft, setDraft] = useState<string>(initialComment ?? "");
  const popId = useId();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const dim = size === "sm" ? "h-7 px-2 text-[12.5px]" : "h-8 px-2.5 text-[13px]";
  const iconSize = size === "sm" ? 14 : 16;

  const set = (next: boolean) => {
    setError(null);
    startTransition(async () => {
      try {
        if (rating === next) {
          await api.deleteFeedback(jobId, applicantId, component, itemKey);
          setRating(null);
          setComment("");
          setDraft("");
        } else {
          await api.upsertFeedback(jobId, applicantId, {
            component,
            item_key: itemKey,
            rating: next,
            comment: comment || null,
          });
          setRating(next);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "오류");
      }
    });
  };

  const saveComment = () => {
    if (rating === null) return;
    setError(null);
    startTransition(async () => {
      try {
        const text = draft.trim();
        await api.upsertFeedback(jobId, applicantId, { component, item_key: itemKey, rating, comment: text || null });
        setComment(text);
        document.getElementById(`${popId}-c`)?.hidePopover();
      } catch (e) {
        setError(e instanceof Error ? e.message : "오류");
      }
    });
  };

  const baseBtn = `${dim} inline-flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border transition disabled:opacity-50`;

  return (
    <div className="flex items-center gap-1.5">
      {label && (
        <span className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] mr-1">
          {label}
        </span>
      )}
      <button
        type="button"
        aria-pressed={rating === true}
        onClick={() => set(true)}
        disabled={isPending}
        className={`${baseBtn} ${
          rating === true
            ? "bg-[var(--good)]/12 border-[var(--good)] text-[var(--good)]"
            : "border-[var(--line-strong)] text-[var(--ink-muted)] hover:bg-[var(--bg-2)]"
        }`}
      >
        <ThumbsUp size={iconSize} strokeWidth={1.8} aria-hidden="true" />
        적절함
      </button>
      <button
        type="button"
        aria-pressed={rating === false}
        onClick={() => set(false)}
        disabled={isPending}
        className={`${baseBtn} ${
          rating === false
            ? "bg-[var(--bad)]/10 border-[var(--bad)] text-[var(--bad)]"
            : "border-[var(--line-strong)] text-[var(--ink-muted)] hover:bg-[var(--bg-2)]"
        }`}
      >
        <ThumbsDown size={iconSize} strokeWidth={1.8} aria-hidden="true" />
        부적절함
      </button>
      {/* 의견은 버튼을 누른 뒤에만 붙임. 화면 가운데 작은 창(브라우저 popover) */}
      {rating !== null && (
        <>
          <button
            type="button"
            popoverTarget={`${popId}-c`}
            disabled={isPending}
            title={comment || "의견 쓰기"}
            className={`${baseBtn} ${comment ? "border-[var(--ink)] text-[var(--ink)]" : "border-[var(--line-strong)] text-[var(--ink-muted)] hover:bg-[var(--bg-2)]"}`}
          >
            <MessageSquare size={iconSize} strokeWidth={1.8} aria-hidden="true" />
            의견
          </button>
          <div
            id={`${popId}-c`}
            popover="auto"
            // 저장하지 않고 닫으면 쓰던 글을 버림. 다시 열었을 때 저장된 것처럼 보이지 않게
            onToggle={(e) => e.newState === "closed" && setDraft(comment)}
            className="panel m-auto w-[min(480px,90vw)] p-5"
          >
            <label className="block text-[14px] font-semibold text-[var(--ink)] mb-2" htmlFor={`${popId}-t`}>
              의견 (선택, 1,000자 이내)
            </label>
            <textarea
              id={`${popId}-t`}
              value={draft}
              maxLength={1000}
              rows={5}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full rounded-md border border-[var(--line-strong)] p-2.5 text-[14.5px] leading-[1.6]"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" popoverTarget={`${popId}-c`} popoverTargetAction="hide" className="btn-ghost">
                닫기
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={saveComment}
                className="btn-primary"
              >
                저장
              </button>
            </div>
          </div>
        </>
      )}
      {others.length > 0 && (
        <>
          <button
            type="button"
            popoverTarget={`${popId}-o`}
            className={`${baseBtn} border-[var(--line-strong)] text-[var(--ink-muted)] hover:bg-[var(--bg-2)] tabular-nums`}
          >
            다른 계정 {others.length}
          </button>
          <div id={`${popId}-o`} popover="auto" className="panel m-auto w-[min(560px,90vw)] max-h-[70vh] overflow-auto p-5">
            <div className="text-[14px] font-semibold text-[var(--ink)] mb-3">다른 계정의 피드백</div>
            <ul className="space-y-3">
              {others.map((o) => (
                <li key={o.account} className="text-[14.5px] leading-[1.6]">
                  <span className="font-semibold text-[var(--ink)]">{o.account || "계정 없음"}</span>{" "}
                  <span className={o.rating ? "text-[var(--good)]" : "text-[var(--bad)]"}>{o.rating ? "적절함" : "부적절함"}</span>
                  {o.comment && <p className="mt-0.5 text-[var(--ink-muted)] whitespace-pre-wrap break-words">{o.comment}</p>}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {error && <span className="text-xs text-[var(--bad)]">!</span>}
    </div>
  );
}
