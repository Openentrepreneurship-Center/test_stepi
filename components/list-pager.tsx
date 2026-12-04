"use client";

import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

// 12/2 회의: 한 페이지 10건 기본, 필요하면 15건까지
const SIZES = [10, 15];
const SIZE_KEY = "list-page-size";

// 고른 건수는 이 브라우저에 기억. 저장이 막힌 창(비공개 창 등)에서도 이번 화면 동안은 고른 대로
let chosen: number | null = null;
const listeners = new Set<() => void>();
function readSize() {
  if (chosen) return chosen;
  try {
    const v = Number(localStorage.getItem(SIZE_KEY));
    return SIZES.includes(v) ? v : SIZES[0];
  } catch {
    return SIZES[0];
  }
}
function pickSize(n: number) {
  chosen = n;
  try {
    localStorage.setItem(SIZE_KEY, String(n));
  } catch {}
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

/** 쪽 번호는 주소(?page=)에 둠. 줄을 열었다가 뒤로 오면 같은 쪽으로 돌아옴 */
function setPageParam(p: number) {
  const u = new URL(location.href);
  if (p > 1) u.searchParams.set("page", String(p));
  else u.searchParams.delete("page");
  if (u.href !== location.href) history.replaceState(null, "", u);
}

/** 1 … 4 5 6 … 13 처럼 처음·끝과 지금 쪽 양옆만 */
function pageList(page: number, pages: number): (number | "gap")[] {
  const keep = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return keep.flatMap((n, i) => (i > 0 && n - keep[i - 1] > 1 ? ["gap" as const, n] : [n]));
}

/** 검토 현황·분석 현황 목록 페이지 나누기. 목록은 이미 다 받아 와 있으므로 화면에서만 자름 */
export function usePager<T>(rows: T[]) {
  const sp = useSearchParams();
  const size = useSyncExternalStore(subscribe, readSize, () => SIZES[0]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  // 없는 쪽 번호(필터로 줄어든 경우 등)는 마지막 쪽으로
  const page = Math.min(Math.max(1, Math.floor(Number(sp.get("page"))) || 1), pages);
  const shown = rows.slice((page - 1) * size, page * size);

  const go = (p: number, from: HTMLElement) => {
    if (p < 1 || p > pages) return;
    setPageParam(p);
    const top = from.closest("section");
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: "start" });
  };
  const btn = "grid h-8 min-w-8 place-items-center rounded-[2px] border px-2 text-[13.5px] tabular-nums transition";
  const edge = `${btn} border-[var(--line-strong)] text-[var(--ink)] hover:bg-[var(--bg-2)] aria-disabled:text-[var(--line-strong)] aria-disabled:hover:bg-transparent`;
  const pager =
    rows.length > SIZES[0] ? (
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-[13.5px] text-[var(--ink-muted)]">
        <span className="tabular-nums">
          {(page - 1) * size + 1}~{Math.min(page * size, rows.length)} / {rows.length}건
        </span>
        <nav aria-label="페이지" className="flex items-center gap-1">
          <button
            type="button"
            aria-label="이전 페이지"
            aria-disabled={page === 1}
            onClick={(e) => go(page - 1, e.currentTarget)}
            className={edge}
          >
            <ChevronLeft size={15} aria-hidden />
          </button>
          {pageList(page, pages).map((n, i) =>
            n === "gap" ? (
              <span key={`g${i}`} className="px-1">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                aria-current={n === page ? "page" : undefined}
                onClick={(e) => go(n, e.currentTarget)}
                className={`${btn} ${
                  n === page ? "border-[var(--primary)] bg-[var(--primary)] font-semibold text-white" : "border-[var(--line-strong)] text-[var(--ink)] hover:bg-[var(--bg-2)]"
                }`}
              >
                {n}
              </button>
            ),
          )}
          <button
            type="button"
            aria-label="다음 페이지"
            aria-disabled={page === pages}
            onClick={(e) => go(page + 1, e.currentTarget)}
            className={edge}
          >
            <ChevronRight size={15} aria-hidden />
          </button>
        </nav>
        <label className="flex items-center justify-self-end gap-2">
          한 페이지에
          <select
            value={size}
            onChange={(e) => {
              pickSize(Number(e.target.value));
              setPageParam(1);
            }}
            className="h-8 rounded-[2px] border border-[var(--line-strong)] bg-[var(--paper)] px-2 text-[var(--ink)]"
          >
            {SIZES.map((n) => (
              <option key={n} value={n}>
                {n}건
              </option>
            ))}
          </select>
        </label>
      </div>
    ) : null;

  return { shown, pager, reset: () => setPageParam(1) };
}
