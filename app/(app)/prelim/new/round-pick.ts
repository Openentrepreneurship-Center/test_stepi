import type { PrelimRound } from "@/lib/api";

// 섭외 회차 미리 선택(PRELIM-004 FR-005). 12/2 회의록 예시를 따른 임시 규칙이라 기관 정리본을 받으면 여기만 고침
const splitJobs = (v: string) => v.split(/[/,·ㆍ]/).map((x) => x.trim()).filter(Boolean);
const normEmp = (v: string) => v.replace(/\([^()]*\)|\s/g, "").replace(/직$/, "");
const isRegular = (r: PrelimRound) => ["정규", "계약"].includes(normEmp(r.employment));
// 공고 이름에 연도가 없는 경우('제2차 직원채용')가 있어 같은 해 회차만 한 공고로 봄
const notice = (r: PrelimRound) => `${r.recruitment}|${r.held_on?.slice(0, 4)}`;

/** 이번 공고 직군·고용형태 고르기 목록. 섭외 심사위원 목록에 적힌 직군 낱말과 고용형태 짝 */
export function jobChoices(rounds: PrelimRound[]): [string, string][] {
  const seen = new Map<string, [string, string]>();
  for (const r of rounds) for (const j of splitJobs(r.job_group)) {
    const k = JSON.stringify([j, normEmp(r.employment)]);
    if (!seen.has(k)) seen.set(k, [j, r.employment]);
  }
  return [...seen.values()].sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
}

/** 직전 공고, 같은 직군·고용형태 최근 공고, 그 회차에 정규직·계약직이 없으면 최근 정규직·계약직 공고. 고른 공고의 회차를 모두 돌려줌.
 * 일자나 공고 이름이 빈 회차, 평가기준일(before) 당일·이후 회차는 고르지 않음 */
export function pickRounds(rounds: PrelimRound[], job: string, employment: string, before?: string): PrelimRound[] {
  const list = rounds.filter((r) => r.held_on && r.recruitment && (!before || r.held_on < before)).sort((a, b) => b.held_on!.localeCompare(a.held_on!));
  if (!list.length) return [];
  const picked = new Set([notice(list[0])]);
  const same = list.find((r) => !picked.has(notice(r)) && splitJobs(r.job_group).includes(job) && normEmp(r.employment) === normEmp(employment));
  if (same) picked.add(notice(same));
  if (!list.some((r) => picked.has(notice(r)) && isRegular(r))) {
    const add = list.find(isRegular);
    if (add) picked.add(notice(add));
  }
  return list.filter((r) => picked.has(notice(r)));
}
