"use client";

import type { PrelimCommittee } from "@/lib/api";
import { Dash, Fold, OUT_STAGES, STAGES, XBtn, Y2, shownNo } from "./parts";
import type { Ctx } from "./result-view";

function AdvisorTag({ c }: { c: PrelimCommittee }) {
  return (
    <span className="srcpills">
      {(c.reasons ?? [])
        .filter((r) => r.startsWith("지원자 지도교수"))
        .map((r) => (
          <span className="pill srcpill src-prev" key={r}>
            {r}
          </span>
        ))}
    </span>
  );
}

/** 제척 외부위원명·외부위원 목록표가 같은 칸 비율을 쓰게 한 곳에 둠 */
function ComHead() {
  return (
    <thead>
      <tr>
        <th style={{ width: "29%" }}>섭외 회차</th>
        <th style={{ width: "8%" }}>성명</th>
        <th>소속</th>
        <th style={{ width: "14%" }}>직급</th>
        <th style={{ width: "15%" }}>구분</th>
      </tr>
    </thead>
  );
}

const STAGE_ORDER: Record<string, number> = { 서류: 0, 필기: 1, 면접: 2 };

/** 섭외 회차(날짜·공고·직군·고용형태·전형)마다 맨 앞 '섭외 회차' 칸을 합쳐 그 회차 위원을 나열. 최근 날짜 먼저, 날짜가 없는 옛 명단은 뒤에 */
function ComGroups({ list, full }: { list: PrelimCommittee[]; full?: boolean }) {
  const groups = new Map<string, { label: string; date: string; stage: string; rest: string; order: number; people: PrelimCommittee[] }>();
  for (const c of list) {
    // 날짜를 싣기 전 API 응답이면 공고·직군(src)만
    const rounds = c.rounds ?? c.src.map((s) => ({ date: null, recruitment: s, job_group: null, employment: null, stage: null }));
    for (const r of rounds) {
      const rest = [r.recruitment, r.job_group, r.employment].filter(Boolean).join(" ");
      const label = [r.date, rest, r.stage].filter(Boolean).join(" · ") || "섭외 심사위원";
      const g = groups.get(label) ?? { label, date: r.date ?? "", stage: r.stage ?? "", rest, order: STAGE_ORDER[r.stage ?? ""] ?? 3, people: [] };
      if (!g.people.includes(c)) g.people.push(c);
      groups.set(label, g);
    }
  }
  const sorted = [...groups.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || b.rest.localeCompare(a.rest) || a.order - b.order,
  );
  return sorted.map((g) => {
    const top = [g.date, g.stage].filter(Boolean).join(" ");
    return (
    <tbody key={g.label}>
      {g.people.map((c, i) => (
        <tr key={`${c.name}|${c.org}`}>
          {i === 0 && (
            <th className="rhead" rowSpan={g.people.length} scope="rowgroup">
              <b>{top || g.rest || "섭외 심사위원"}</b>
              <span className="hint">
                {top && g.rest ? `${g.rest} · ` : ""}
                {g.people.length}명
              </span>
            </th>
          )}
          <td className={full ? "nm" : "nm yes2"}>{c.name}</td>
          <td>{c.org}</td>
          <td>{c.title}</td>
          <td>
            <AdvisorTag c={c} />
          </td>
        </tr>
      ))}
    </tbody>
    );
  });
}

export default function ExternalTab({ ctx }: { ctx: Ctx }) {
  const { derived, stage, setStage, busy, judge, verdicts, focusNo, exportUrl } = ctx;
  const cur = derived.exx[stage];
  const limitedRows = cur.limited_org_rows;
  const restricted = cur.restricted_committee;
  const com = derived.summary_fixed.committee_list;
  const uploaded = com.length > 0;
  const dropped = derived.summary_fixed.dropped_count;
  const detail = derived.exx_detail;
  const peopleCount = detail.filter((f) => f.first).length;
  const advisor = derived.exx_advisor ?? [];

  return (
    <>
      <div className="guide">
        <b>제척 기준</b>
        <span className="hint lines">
          평가기준일 <span className="mono">{derived.end}</span> 기준 최근 2년(<span className="mono">{derived.win}</span> 이후) 재직 이력이 있으면 해당
          기관 소속 외부위원 섭외가 제한됩니다.
          <br />
          외부위원은 제척 기준 정보의 섭외 심사위원 목록에서 불러오며, 제한 기관 소속이면 표시합니다.
          <br />
          지원자의 지도교수가 섭외 심사위원 목록에 있으면 그 지원자를 제척으로 표시합니다.
        </span>
      </div>

      <div className="panel">
        <header>
          <h2>외부위원 및 기관 목록</h2>
          <div className="hdtools">
            <div className="stageseg" aria-label="전형 선택">
              {STAGES.map((st) => (
                <button type="button" key={st} aria-pressed={stage === st} onClick={() => setStage(st)}>
                  {st}전형
                </button>
              ))}
            </div>
            <XBtn href={exportUrl("exx-org")} title="제척 외부기관·위원 총괄 엑셀 다운로드" />
          </div>
        </header>
        <div className="guide" style={{ background: "#fff", borderBottom: "1px solid var(--line)" }}>
          <span className="hint">
            총괄 · <b>{stage}전형</b> 기준 제척대상 기관 {cur.limited_org_count}개(2년 이내 재직 지원자가 있는 기관) · 제척 외부위원 {restricted.length}명.
            위원은 제척 기준 정보의 섭외 심사위원 목록에서 불러옵니다.
            {dropped ? ` 탈락 처리 ${dropped}명${cur.gone_orgs.length ? ` · 이 전형에서 제외된 기관: ${cur.gone_orgs.join(", ")}` : ""}` : ""}
          </span>
        </div>
        <div className="two" style={{ padding: "20px 24px", alignItems: "start", gridTemplateColumns: "minmax(0,1fr)" }}>
          <div style={{ maxWidth: 720 }}>
            <div className="hint" style={{ marginBottom: 8 }}>
              <b style={{ color: "var(--ink)" }}>제척대상 기관명</b> · 지원자 경력 기준 {cur.limited_org_count}개
            </div>
            <div className="tblwrap">
              <table className="dtable">
                <thead>
                  <tr>
                    <th>제척대상 기관명</th>
                    <th style={{ width: 90 }}>지원자 수</th>
                    <th style={{ width: 90 }}>경력 건수</th>
                    <th style={{ width: 110 }}>2년 이내 건수</th>
                  </tr>
                </thead>
                <tbody>
                  {limitedRows.length ? (
                    limitedRows.map((r) => (
                      <tr key={r.org}>
                        <td className="nm">{r.org}</td>
                        <td className="mono">{r.people}명</td>
                        <td className="mono">{r.count}건</td>
                        <td className="mono">{r.within}건</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="no2">
                        이 전형에 남아 있는 지원자 중 2년 이내 재직 이력이 있는 외부 경력기관이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <div className="hint" style={{ marginBottom: 8 }}>
              <b style={{ color: "var(--ink)" }}>제척 외부위원명</b> · 직전공고·동일직군 최근공고 섭외 인원 {restricted.length}명
            </div>
            <div className="tblwrap">
              <table className="dtable">
                <ComHead />
                {restricted.length ? (
                  <ComGroups list={restricted} />
                ) : (
                  <tbody>
                    <tr>
                      <td colSpan={5} className="no2">
                        제척 기준 정보에 등록된 섭외 심사위원이 없습니다
                      </td>
                    </tr>
                  </tbody>
                )}
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <header>
          <h2>외부심사위원 풀 내 지도교수 경험</h2>
          <div className="hdtools">
            <span className="hint">제척 {advisor.length}건</span>
          </div>
        </header>
        <div className="tblwrap">
          <table className="dtable">
            <thead>
              <tr>
                <th style={{ width: 88 }}>수험번호</th>
                <th style={{ width: 76 }}>성명</th>
                <th style={{ width: 120 }}>지원자 지도교수</th>
                <th>일치 항목</th>
              </tr>
            </thead>
            <tbody>
              {advisor.length ? (
                advisor.map((a) => (
                  <tr key={a.id} data-no={a.no} className={focusNo === a.no ? "focus" : undefined}>
                    <td className="mono">{shownNo(a.no)}</td>
                    <td className="nm">{a.name}</td>
                    <td className="nm yes2">{a.advisor}</td>
                    <td>지도교수 성명이 제척 기준 정보의 섭외 심사위원과 일치</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="no2">
                    지도교수가 섭외 심사위원 목록에 있는 지원자가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4}>
                  <div className="tf-in">
                    {derived.summary_fixed.committee_source === "current"
                      ? "이 검토는 섭외 심사위원 목록을 저장하기 전에 만들어져 지금 제척 기준 정보의 섭외 심사위원 목록과 비교한 결과입니다."
                      : "검토 실행 시점의 섭외 심사위원 목록과 비교한 결과입니다."}{" "}
                    동명이인일 수 있으므로 소속을 확인해 주십시오.
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="panel">
        <header>
          <h2>외부위원 목록표</h2>
          <div className="hdtools">
            <span className="hint">
              {uploaded
                ? `제척 기준 정보 위원 ${com.length}명 · 제척 ${restricted.length}명`
                : "제척 기준 정보에 등록된 섭외 심사위원이 없습니다"}
            </span>
            <XBtn href={exportUrl("exx-com")} title="외부위원 목록 엑셀 다운로드" />
          </div>
        </header>
        <div className="guide" style={{ background: "#fff", borderBottom: "1px solid var(--line)" }}>
          <span className="hint upfmt">
            제척 기준 정보 화면의 섭외 심사위원 목록입니다. 위원 정보는 제척 기준 정보 화면에서 수정해 주십시오.
          </span>
        </div>
        {uploaded ? (
          <div className="tblwrap">
            <table className="dtable">
              <ComHead />
              <ComGroups list={restricted} full />
              <tfoot>
                <tr>
                  <td colSpan={5}><div className="tf-in">직전공고·동일직군 최근공고에 섭외된 위원은 모두 제척 외부위원입니다.</div></td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="empty">
            제척 기준 정보 화면에서 섭외 심사위원을 등록하면 외부위원 목록표와 제척 외부위원이 표시됩니다.
          </div>
        )}
      </div>

      <Fold
        title="지원자별 상세 내역"
        hint={`${detail.length}건 · 지원자 ${peopleCount}명`}
        open={!!focusNo}
        tools={
          <>
            <XBtn href={exportUrl("exx")} title="전체 엑셀 다운로드" />
            <XBtn href={exportUrl("exx-v")} cap="제척" title="2년 이내 해당자 엑셀 다운로드" />
          </>
        }
      >
        <div className="tblwrap">
          <table className="dtable">
            <thead>
              <tr>
                <th style={{ width: 88 }}>수험번호</th>
                <th style={{ width: 84 }}>지원자 성명</th>
                <th>경력기관명</th>
                <th style={{ width: 104 }}>근무 시작일</th>
                <th style={{ width: 104 }}>근무 종료일</th>
                <th style={{ width: 150 }}>평가기준일 2년 이내 여부</th>
                <th style={{ width: 170 }}>전형 결과</th>
              </tr>
            </thead>
            <tbody>
              {detail.map((f, i) => {
                const out = verdicts.out[f.no]?.value;
                // 한 지원자의 여러 줄은 전형 결과 칸이 세로로 합쳐져 있어, 줄마다 테두리를 치지 않고 묶음 전체를 한 상자로 강조함
                const focused = focusNo === f.no;
                const last = detail[i + 1]?.no !== f.no;
                const cls =
                  [f.out ? "dropped" : "", focused ? "gfocus" : "", focused && f.first ? "gf-first" : "", focused && last ? "gf-last" : ""]
                    .filter(Boolean)
                    .join(" ") || undefined;
                return (
                  <tr key={f.id} data-no={f.no} className={cls}>
                    <td className="mono">{shownNo(f.no)}</td>
                    <td className="nm">{f.name}</td>
                    <td>{f.org}</td>
                    <td className="mono">
                      <Dash v={f.from} />
                    </td>
                    <td className="mono">
                      <Dash v={f.to} />
                    </td>
                    <td>
                      <Y2 yes={f.within2y} to={f.to} />
                    </td>
                    {f.first && (
                      <td rowSpan={f.span} className={focused ? "gf-span" : undefined}>
                        <div className="outbtns">
                          {OUT_STAGES.map((st) => (
                            <button
                              className="outbtn"
                              type="button"
                              key={st}
                              aria-pressed={out === st}
                              disabled={busy === `out:${f.no}`}
                              onClick={() => judge("out", f.no, out === st ? null : st)}
                            >
                              {st} 탈락
                            </button>
                          ))}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={7}>
                  <div className="tf-in">
                    서류·필기 탈락을 누르면 다음 전형의 외부위원 및 기관 목록에서 해당 지원자가 제외됩니다. 같은 버튼을 다시 누르면 탈락 처리가 취소됩니다.
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Fold>
    </>
  );
}
