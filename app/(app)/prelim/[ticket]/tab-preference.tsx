"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import type { PrelimPrefFile, PrelimPrefRow, PrelimPrefScore } from "@/lib/api";
import NotUploaded from "./not-uploaded";
import { Fold, XBtn, shownNo } from "./parts";
import type { Ctx } from "./result-view";
import { attachFileUrl, attachPageUrl } from "./tab-attach";
import { useColFilter } from "./col-filter";

export const PREF_LABEL: Record<string, string> = { grant: "가점 부여", deny: "가점 미부여", hold: "보류" };
const PREF_CLS: Record<string, string> = { grant: "ok", deny: "v", hold: "hd" };
const PREF_BTN: [string, string][] = [["grant", "d"], ["deny", "c"], ["hold", "h"]];
// 한 번에 그리는 쪽 수. 넘으면 원본 다운로드 안내
const MAX_PAGES = 30;

export function PrefText({ value, auto }: { value?: string | null; auto?: boolean }) {
  if (!value) return <span className="jtext non">미판정</span>;
  return (
    <>
      <span className={`jtext ${PREF_CLS[value]}`}>{PREF_LABEL[value]}</span>
      {auto && <span className="tag opt ml-1">자동</span>}
    </>
  );
}

// 첨부를 안 올렸거나 검사가 실패했을 때 증빙 없음 대신 보이는 글
const ATTACH_MSG: Record<string, string> = {
  none: "첨부 실적 zip 파일을 업로드하지 않았습니다.",
  failed: "첨부 실적 검사에 실패하였습니다.",
};

/** 판정 글과 그 아래 한 줄: 자동 판정되지 않은 이유. attach 는 PrefFiles 와 같음 */
export function PrefVerdict({ row, attach }: { row: PrelimPrefRow; attach?: string }) {
  const parts = row.auto_why?.split(", ") ?? [];
  const msg = !row.folders.length && attach && parts.includes("증빙 없음") ? ATTACH_MSG[attach] : undefined;
  const why = (msg ? parts.filter((w) => w !== "증빙 없음") : parts).join(", ");
  return (
    <>
      <PrefText value={row.verdict?.value} auto={row.verdict?.auto} />
      {msg && <div className="hint mt-1">{msg}</div>}
      {why && <div className="hint mt-1">{why}</div>}
    </>
  );
}

const NEED = <span className="font-semibold text-[var(--red-text)]">검토 필요</span>;
const AUTO = <span className="tag opt ml-1">자동</span>;

/** 요약 표 가산점 칸. 글은 백엔드(derive)가 정하고 엑셀 요약과 같음 */
export function PrefScoreText({ p }: { p: Partial<PrelimPrefScore> }) {
  if (!p.score_text || p.score_text === "검토 필요") return NEED;
  return (
    <>
      {p.score_text}
      {p.score_auto && AUTO}
    </>
  );
}

/** 가점 점수 칸. 점수 대상이 아니면 - */
export function PrefScore({ row }: { row: PrelimPrefRow }) {
  if (row.no_points) return <>-</>;
  if (row.score == null) return NEED;
  return (
    <>
      {row.score}점{row.score_auto && AUTO}
    </>
  );
}

export function PrefExempt({ row }: { row: PrelimPrefRow }) {
  if (row.exempt === "review") return NEED;
  if (row.exempt !== "auto" && row.exempt !== "yes") return null;
  return <>해당{row.exempt === "auto" && AUTO}</>;
}

export function PrefCats({ row }: { row: PrelimPrefRow }) {
  return (
    <div className="grid gap-0.5">
      {row.cats.map((c) => (
        <div key={c.cat}>
          <span className="font-semibold">{c.cat}</span> <span className="text-[var(--ink-muted)]">{c.raw}</span>
          {/* 담당자가 점수 낮은 유형을 골랐으면 "더 유리한" 을 붙이지 않음 */}
          {c.used === false && (
            <span className="tag opt ml-1">{c.pts != null && row.score != null && c.pts > row.score ? "반영 안 함" : "반영 안 함(더 유리한 가점 반영)"}</span>
          )}
        </div>
      ))}
    </div>
  );
}

export type PrefOpen = { file: PrelimPrefFile; folder: string; row: PrelimPrefRow };

/** attach: 첨부 상태. 첨부를 안 올렸거나 검사가 실패했으면 증빙을 안 낸 것과 구분해 보임 */
export function PrefFiles({ row, onOpen, attach }: { row: PrelimPrefRow; onOpen: (o: PrefOpen) => void; attach?: string }) {
  if (!row.folders.length && attach && ATTACH_MSG[attach]) return <span>{ATTACH_MSG[attach]}</span>;
  if (!row.folders.length) return <span className="font-semibold text-[var(--red-text)]">증빙 없음</span>;
  return (
    <div className="grid gap-2">
      {row.folders.map((g) => (
        <div key={g.folder}>
          <b className="block mb-1 text-[14px] font-semibold text-[var(--ink-muted)]">{g.folder}</b>
          {g.files.map((f) => (
            <div className="fcell" key={f.id}>
              <span className="fname2">
                {f.file}
                {f.read === false && <span className="tag opt ml-1">판독 불가</span>}
                {!!f.hits?.length && <span className="tag opt ml-1">{f.hits.join(", ")} 서류 낱말 확인</span>}
              </span>
              <div className="jbtns">
                <button className="jbtn" type="button" onClick={() => onOpen({ file: f, folder: g.folder, row })}>
                  원본 보기
                </button>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function PrefViewer({ ticket, open, onClose }: { ticket: string; open: PrefOpen; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const { file, folder, row } = open;
  const pages = Array.from({ length: Math.min(file.total, MAX_PAGES) }, (_, i) => i + 1);
  return (
    <div className="vw" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="vw-box" role="dialog" aria-modal="true" aria-labelledby="vw-title">
        <header className="vw-head">
          <div>
            <h2 id="vw-title">{file.file}</h2>
            <div className="hint">
              수험번호 <span className="mono">{shownNo(row.no)}</span> · {row.name} · {folder}
            </div>
          </div>
          <div className="vw-tools">
            <a className="btn quiet sm" href={attachFileUrl(ticket, file.id)} style={{ textDecoration: "none" }}>
              다운로드
            </a>
          </div>
          <button className="ref-close vw-x" type="button" onClick={onClose} aria-label="닫기" title="닫기">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="vw-body">
          {!file.renderable && (
            <div className="vw-more">이 파일 형식은 페이지 미리보기를 지원하지 않습니다. 원본을 다운로드하여 확인해 주십시오.</div>
          )}
          {pages.map((n) => (
            <div className="pg img" key={n}>
              <div className="pg-no">
                <span>
                  {n} / {file.total}p
                </span>
              </div>
              <div className="pgimg">
                {/* eslint-disable-next-line @next/next/no-img-element -- 백엔드가 그린 PNG, 크기 미리 알 수 없음 */}
                <img src={attachPageUrl(ticket, file.id, n)} alt={`${file.file} ${n}페이지`} loading="lazy" draggable={false} />
              </div>
            </div>
          ))}
          {file.total > pages.length && (
            <div className="vw-more">
              전체 {file.total}p 중 {pages.length}p 표시 · 나머지는 원본을 다운로드하여 확인해 주십시오.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PrefTab({ ctx }: { ctx: Ctx }) {
  const { data, derived, judge, focusNo, exportUrl, ticket } = ctx;
  const [open, setOpen] = useState<PrefOpen | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [all, setAll] = useState(false);
  const [picks, setPicks] = useState<Record<string, string>>({});
  // 이 화면에서 판정한 지원자는 검토 필요가 풀려도 사유를 쓰게 상세 내역에 남김
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const pref = derived.pref;
  const status = data.attach_status;
  const t = useColFilter(
    pref?.rows ?? [],
    (r) => r.no,
    {
      no: { get: (r) => r.no, sort: true },
      cat: { get: (r) => r.cats.map((c) => c.cat), filter: true },
      dec: { get: (r) => PREF_LABEL[r.verdict?.value ?? ""] ?? "미판정", filter: true },
    },
    "명",
  );

  // 첨부 업로드·검사 중에는 첨부 탭과 같이 진행 중 표시만(사용자 11/20)
  if (["uploading", "queued", "scanning"].includes(status)) {
    return (
      <div className="empty flex items-center justify-center gap-2" role="status" aria-live="polite">
        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
        {status === "uploading" ? "첨부 실적 zip 파일을 업로드하고 있습니다." : "첨부 실적을 검사하고 있습니다."}
      </div>
    );
  }
  if (!pref || pref.legacy) return <div className="empty">이 검토는 가산점 증빙 검토 기능 이전에 생성되었습니다.</div>;
  if (!pref.read) return <NotUploaded kind="origin" />;

  const rows = pref.rows;
  // 보류는 판정 완료가 아님(요약·판정 진행과 같은 기준)
  const settled = (r: PrelimPrefRow) => r.verdict?.value === "grant" || r.verdict?.value === "deny";
  const done = rows.filter(settled).length;
  const kpi = derived.summary_fixed.kpi;
  const review = kpi.pref_review ?? 0;
  // 상세 내역은 검토 필요만 보임(요약에서 눌러 온 지원자는 함께 보임)
  const detail = all ? rows : rows.filter((r) => r.review || r.no === focusNo || touched.has(r.no));
  // 반영 유형은 저장한 유형, 고르기만 한 유형, 지금 점수 유형, 점수 높은 유형 순으로 정함
  // 목록에 없는 유형(보훈 가점 미적용으로 빠진 보훈)은 건너뜀
  const typeOf = (r: PrelimPrefRow) =>
    [r.verdict?.code, picks[r.no], r.choices?.find((c) => c.type === r.score_type)?.code].find(
      (code) => code && r.choices?.some((c) => c.code === code),
    ) ??
    r.choices?.[0]?.code ??
    null;
  const press = (r: PrelimPrefRow, val: string, code = typeOf(r), keep = false) => {
    // 자동 판정된 값을 누르면 담당자 판정으로 저장함. 눌린 단추를 다시 누르면 저장한 유형이 목록에 없어도 취소함
    const same = !keep && r.verdict?.value === val && !r.verdict.auto;
    const sent = val === "grant" && code ? `grant:${code}` : val;
    const next = same ? null : sent;
    setTouched((s) => new Set(s).add(r.no));
    setDrafts((d) => {
      const rest = { ...d };
      delete rest[r.no];
      return rest;
    });
    void judge("pref", r.no, next, next ? (drafts[r.no] ?? r.verdict?.reason ?? null) : null);
  };
  const saveReason = (r: PrelimPrefRow) => {
    const text = drafts[r.no];
    if (text === undefined || !r.verdict || r.verdict.auto || text === (r.verdict.reason ?? "")) return;
    void judge("pref", r.no, r.verdict.code ? `${r.verdict.value}:${r.verdict.code}` : r.verdict.value, text || null);
  };

  return (
    <>
      {pref.missing_cols.length > 0 && (
        <div className="rulebox" role="status" style={{ borderLeftColor: "var(--orange)" }}>
          <b>못 읽은 열</b> · 지원정보 엑셀에 {pref.missing_cols.map((c) => `'${c}'`).join(", ")} 열이 없습니다. 나머지 열로 대상자를 선택하였습니다.
        </div>
      )}

      <div className="panel">
        <header>
          <h2>검토 결과 요약표</h2>
          <div className="hdtools">
            {rows.some((r) => r.cats.some((c) => c.cat === "보훈")) && (
              <label className="hint flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={!!pref.no_vet}
                  onChange={(e) => void judge("prefopt", "no_vet", e.target.checked ? "on" : null)}
                />
                보훈 가점 미적용(최종합격 3명 이하)
              </label>
            )}
            {t.note ?? (
              <span className="hint">
                대상자 {rows.length}명 중 {done}명 판정 · 자동 {kpi.pref_auto ?? 0}명 · 검토 필요 {review}명
              </span>
            )}
            <XBtn href={exportUrl("pref")} title="전체 엑셀 다운로드" />
          </div>
        </header>
        <div className="tblwrap">
          <table className="dtable">
            <thead>
              <tr>
                <th style={{ width: 110 }}>{t.head("no", "수험번호")}</th>
                <th style={{ width: 80 }}>성명</th>
                <th>{t.head("cat", "해당 항목")}</th>
                <th style={{ width: 130 }}>가점 유형</th>
                <th style={{ width: 110 }}>가점 점수</th>
                <th style={{ width: 110 }}>서류 면제</th>
                <th style={{ width: 200 }}>{t.head("dec", "판정 내용")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty">가산점 증빙 검토 대상자가 없습니다.</div>
                  </td>
                </tr>
              ) : (
                t.shown.map((r) => (
                  <tr key={r.no} data-no={r.no} className={focusNo === r.no ? "focus" : undefined}>
                    <td className="mono">{shownNo(r.no)}</td>
                    <td className="nm">{r.name}</td>
                    <td>
                      <PrefCats row={r} />
                    </td>
                    <td>{r.score_type}</td>
                    <td>
                      <PrefScore row={r} />
                    </td>
                    <td>
                      <PrefExempt row={r} />
                    </td>
                    <td>
                      <PrefVerdict row={r} attach={status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {rows.length > 0 && (
        <Fold title="지원자별 상세 내역" hint={`검토 필요 ${review}명 · 대상자 ${rows.length}명 · 펼쳐서 판정합니다`} open={!!focusNo || review > 0}>
          <div className="flex justify-end mb-2">
            <button className="btn quiet sm" type="button" aria-pressed={all} onClick={() => setAll((v) => !v)}>
              {all ? "검토 필요만 보기" : "전체 보기"}
            </button>
          </div>
          {detail.length === 0 && <div className="empty">검토 필요인 대상자가 없습니다.</div>}
          <div className="bcards">
            {detail.map((r) => (
              <article className={`bcard ${settled(r) ? "done" : ""} ${focusNo === r.no ? "focus" : ""}`} key={r.no}>
                <div className="b-side">
                  <h3>
                    <span className="mono">{shownNo(r.no)}</span>
                    <small>{r.name}</small>
                  </h3>
                  <div className="b-type">
                    해당 항목<span style={{ fontSize: 14, color: "var(--ink)" }}>{r.cats.length}개</span>
                  </div>
                </div>
                <div className="b-main">
                  <div className="vblock">
                    <div className="vhead">
                      {r.cats.map((c) => (
                        <span className="pill" key={c.cat}>
                          {c.cat}
                        </span>
                      ))}
                    </div>
                    <PrefCats row={r} />
                    {r.cats.some((c) => c.cat === "STEPI인턴수료증") && (
                      <div className="hint mt-1">STEPI인턴수료증 1회·2년 이내 여부는 담당자가 확인합니다.</div>
                    )}
                  </div>
                  <div className="vblock">
                    <div className="vhead">
                      <b>증빙 파일</b>
                    </div>
                    <PrefFiles row={r} onOpen={setOpen} attach={status} />
                  </div>
                  <div className="vblock jcell">
                    {(r.choices?.length ?? 0) > 1 && (
                      <label className="hint grid gap-1 mb-1">
                        반영 유형
                        <select
                          className="input"
                          value={typeOf(r) ?? ""}
                          onChange={(e) => {
                            setPicks((p) => ({ ...p, [r.no]: e.target.value }));
                            // 이미 가점 부여한 줄은 바로 바꿔 저장함
                            if (r.verdict?.value === "grant" && !r.verdict.auto) press(r, "grant", e.target.value, true);
                          }}
                        >
                          {r.choices!.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.type} {c.pts}점
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <div className="jbtns">
                      {PREF_BTN.map(([val, cls]) => (
                        <button
                          key={val}
                          className={`jbtn ${cls}`}
                          type="button"
                          aria-pressed={r.verdict?.value === val}
                          onClick={() => press(r, val)}
                        >
                          {PREF_LABEL[val]}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      disabled={!r.verdict || r.verdict.auto}
                      value={r.verdict && !r.verdict.auto ? (drafts[r.no] ?? r.verdict.reason ?? "") : ""}
                      placeholder={r.verdict && !r.verdict.auto ? "사유 입력(예: 저소득층 증빙 없음)" : "판정 선택 시 사유 입력"}
                      aria-label="판정 사유"
                      // 표 밖이라 표 안 사유 칸(.dtable textarea) 모양이 안 먹어 같은 값을 직접 줌
                      style={{ width: "100%", minHeight: 56, padding: "6px 8px", border: "1px solid var(--line-strong)", background: !r.verdict || r.verdict.auto ? "var(--surface)" : "#fff", fontSize: 14.5, lineHeight: 1.45, resize: "vertical" }}
                      onChange={(e) => setDrafts((d) => ({ ...d, [r.no]: e.target.value }))}
                      onBlur={() => saveReason(r)}
                    />
                    <div>
                      <PrefVerdict row={r} attach={status} />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </Fold>
      )}

      {open && <PrefViewer ticket={ticket} open={open} onClose={() => setOpen(null)} />}
    </>
  );
}
