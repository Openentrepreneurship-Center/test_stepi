"use client";

import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowDownWideNarrow, ArrowUp, ArrowUpNarrowWide, EllipsisVertical, Funnel } from "lucide-react";

type Val = string | string[] | null | undefined;
/** 열 이름 → 줄에서 값 꺼내기. sort 는 정렬, filter 는 값 골라 보기를 켬. 값이 여럿이면 그중 하나라도 고른 값이면 보임 */
export type Cols<T> = Record<string, { get: (r: T) => Val; sort?: boolean; filter?: boolean }>;

const EMPTY = "(빈 칸)";
const list = (v: Val) => {
  const xs = (Array.isArray(v) ? v : [v]).map((x) => x?.trim() || EMPTY);
  return xs.length ? xs : [EMPTY];
};
const cmp = (a: string, b: string) => a.localeCompare(b, "ko", { numeric: true });

/**
 * 표 열 제목 ⋮ 메뉴로 정렬·값 골라 보기(12/7 기관 요청 '시트별 표 필터', 기관 채용 시스템 열 메뉴·엑셀 자동 필터와 같은 방식).
 * 이 화면에 있는 동안만 기억하고, 엑셀 다운로드는 그대로 전체. id 는 줄 구분 값
 */
export function useColFilter<T>(rows: T[], id: (r: T) => string, cols: Cols<T>, unit = "건") {
  const [sort, setSort] = useState<{ key: string; desc: boolean } | null>(null);
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  // 고른 순간 맞았던 줄. 판정을 바꿔 값이 달라져도 엑셀 자동 필터처럼 그 줄은 남김(누르자마자 줄이 사라지지 않게)
  const [kept, setKept] = useState<Set<string>>(new Set());
  const on = Object.entries(picks).filter(([, v]) => v.length);
  const fits = (r: T, ps: [string, string[]][]) => ps.every(([k, v]) => list(cols[k].get(r)).some((x) => v.includes(x)));
  let shown = on.length ? rows.filter((r) => kept.has(id(r)) || fits(r, on)) : rows;
  const pick = (next: Record<string, string[]>) => {
    setPicks(next);
    const ps = Object.entries(next).filter(([, v]) => v.length);
    setKept(new Set(ps.length ? rows.filter((r) => fits(r, ps)).map(id) : []));
  };
  if (sort) {
    const g = (r: T) => list(cols[sort.key].get(r)).join(" ");
    shown = [...shown].sort((a, b) => cmp(g(a), g(b)) * (sort.desc ? -1 : 1));
  }
  const head = (key: string, label: string) => {
    const col = cols[key];
    const counts = new Map<string, number>();
    if (col.filter) for (const r of rows) for (const x of new Set(list(col.get(r)))) counts.set(x, (counts.get(x) ?? 0) + 1);
    // 고른 값이 줄에서 없어져도 목록에 남겨 풀 수 있게 함
    for (const v of picks[key] ?? []) if (!counts.has(v)) counts.set(v, 0);
    return (
      <ColMenu
        label={label}
        sortable={!!col.sort}
        values={[...counts].sort(([a], [b]) => cmp(a, b))}
        desc={sort?.key === key ? sort.desc : undefined}
        picked={picks[key] ?? []}
        onSort={(desc) => setSort(desc === undefined ? null : { key, desc })}
        onPick={(v) => pick({ ...picks, [key]: v })}
      />
    );
  };
  // 걸러진 동안 표 머리 건수 자리에 보임
  const note = on.length ? (
    <span className="hint">
      {rows.length}
      {unit} 중 {shown.length}
      {unit} 표시 ·{" "}
      {/* 접는 구역 머리(summary) 안에서도 누르면 구역이 접히지 않게 함 */}
      <button
        type="button"
        className="underline"
        onClick={(e) => {
          e.preventDefault();
          pick({});
        }}
      >
        필터 해제
      </button>
    </span>
  ) : null;
  return { shown, head, note };
}

function ColMenu({
  label,
  sortable,
  values,
  desc,
  picked,
  onSort,
  onPick,
}: {
  label: string;
  sortable: boolean;
  values: [string, number][];
  desc?: boolean;
  picked: string[];
  onSort: (desc?: boolean) => void;
  onPick: (v: string[]) => void;
}) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const active = desc !== undefined || picked.length > 0;
  // 표가 가로 스크롤 상자 안이라 팝오버(맨 위 층)로 띄우고 누른 단추 아래에 놓음. 열려 있는 동안 스크롤·표 길이 변화에도 단추를 따라감
  const place = () => {
    const b = btn.current?.getBoundingClientRect();
    const el = pop.current;
    if (!b || !el) return;
    el.style.top = `${b.bottom + 4}px`;
    el.style.left = `${Math.max(8, Math.min(b.left, document.documentElement.clientWidth - 268))}px`;
  };
  const follow = (open: boolean) => {
    if (open) addEventListener("scroll", place, true);
    else removeEventListener("scroll", place, true);
  };
  const item = "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-[var(--surface)]";
  // prelim.css 의 '.prelim button { color: inherit }'·'.prelim .dtable input' 가 Tailwind 보다 앞서므로 색·체크박스 크기는 style 로 줌
  const navy = { color: "var(--navy)", fontWeight: 600 };
  const sortBtn = (d: boolean, text: string, Icon: typeof ArrowUpNarrowWide) => (
    <button
      type="button"
      className={item}
      style={desc === d ? navy : undefined}
      aria-pressed={desc === d}
      onClick={() => onSort(desc === d ? undefined : d)}
    >
      <Icon size={15} aria-hidden="true" />
      {text}
    </button>
  );
  return (
    <span className="inline-flex items-center gap-1">
      {label}
      <button
        ref={btn}
        type="button"
        popoverTarget={id}
        onClick={place}
        aria-label={`${label} 정렬·필터${desc === undefined ? "" : desc ? " (내림차순)" : " (오름차순)"}${picked.length ? " (필터 적용 중)" : ""}`}
        className="inline-flex items-center gap-0.5 rounded p-0.5 hover:bg-[var(--line)]"
        style={{ color: active ? "var(--navy)" : "var(--muted)" }}
      >
        {/* 엑셀·Google 스프레드시트처럼 정렬 중이면 화살표, 거르는 중이면 깔때기 */}
        {desc !== undefined && (desc ? <ArrowDown size={15} aria-hidden="true" /> : <ArrowUp size={15} aria-hidden="true" />)}
        {picked.length > 0 && <Funnel size={14} fill="currentColor" aria-hidden="true" />}
        {!active && <EllipsisVertical size={15} aria-hidden="true" />}
      </button>
      <div
        ref={pop}
        id={id}
        popover="auto"
        onToggle={(e) => follow(e.newState === "open")}
        className="m-0 inset-auto w-[260px] rounded-md border border-[var(--line-strong)] bg-white p-1.5 text-[13.5px] font-normal whitespace-normal text-[var(--ink)] shadow-lg"
      >
        {sortable && (
          <>
            {sortBtn(false, "오름차순 정렬", ArrowUpNarrowWide)}
            {sortBtn(true, "내림차순 정렬", ArrowDownWideNarrow)}
          </>
        )}
        {sortable && values.length > 0 && <hr className="my-1 border-[var(--line)]" />}
        {values.length > 0 && (
          <div className="max-h-[280px] overflow-y-auto">
            {values.map(([v, n]) => (
              <label key={v} className={`${item} cursor-pointer`}>
                <input
                  type="checkbox"
                  className="accent-[var(--navy)]"
                  style={{ width: 16, height: 16, minWidth: 0, padding: 0, margin: 0, flex: "none" }}
                  checked={picked.includes(v)}
                  onChange={(e) => onPick(e.target.checked ? [...picked, v] : picked.filter((x) => x !== v))}
                />
                <span className="flex-1 break-keep">{v}</span>
                <span className="tabular-nums text-[var(--muted)]">{n}</span>
              </label>
            ))}
          </div>
        )}
        {picked.length > 0 && (
          <button type="button" className={`${item} mt-1 justify-center border-t border-[var(--line)]`} style={navy} onClick={() => onPick([])}>
            이 열 필터 해제
          </button>
        )}
      </div>
    </span>
  );
}
