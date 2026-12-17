"use client";

import { useCallback, useEffect, useState } from "react";
import { Users, X } from "lucide-react";
import { api, apiFetch, type JobSummary } from "@/lib/api";
import PageHeader from "@/components/page-header";
import PasswordInput from "@/components/password-input";
import { SkeletonTable } from "@/components/page-skeleton";
import { nameOf } from "../jobs/job-list";

type Account = {
  username: string;
  status: string;
  must_change: boolean;
  password_changed_at: string;
  created_by: string;
  otp?: boolean;
  role?: "admin" | "reviewer";
  jobs?: string[];
};


const day = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });

/** 관리자 개인 계정 목록과 만들기·비밀번호 초기화·사용 중지·다시 쓰기(ACCT-001). 바꾼 것은 권한 설정 기록에 남음 */
export default function AccountsPage() {
  const [list, setList] = useState<Account[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "reviewer">("admin");
  // 리뷰어에게 지정할 분석 건 목록(ACCT-002). 삭제된 건은 목록에 없음
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [pick, setPick] = useState<Record<string, string>>({});
  // 목록 200건 밖이거나 삭제된 분석은 번호로 보임
  const jobLabel = (id: string) => {
    const j = jobs.find((x) => x.job_id === id);
    return j ? nameOf(j) : id;
  };
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [resetPw, setResetPw] = useState("");
  // 자기 OTP 초기화·사용 중지·삭제는 못함(백엔드도 거절)
  const [me, setMe] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiFetch("/accounts").catch(() => null);
    if (r?.ok) return setList((await r.json()) as Account[]);
    const d = r && (await r.json().catch(() => ({}))).detail;
    setErr(typeof d === "string" ? d : r ? "목록을 불러오지 못하였습니다." : "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주십시오.");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 첫 조회
    load();
    api.listJobs({ limit: 200 }).then((l) => setJobs(l.items), () => {});
    fetch("/api/login", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { account?: string | null }) => setMe(j.account ?? null))
      .catch(() => {});
  }, [load]);

  /** 성공하면 true. 실패하면 응답 detail 을 그대로 보임 */
  const send = async (path: string, body?: object, method = "POST") => {
    setBusy(true);
    setErr(null);
    try {
      const r = await apiFetch(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok) {
        const d = (await r.json().catch(() => ({}))).detail;
        setErr(typeof d === "string" ? d : "요청을 처리하지 못하였습니다.");
        return false;
      }
      await load();
      return true;
    } catch {
      setErr("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주십시오.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await send("/accounts", { username, password, role })) {
      setUsername("");
      setPassword("");
      setRole("admin");
    }
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetFor && (await send(`/accounts/${encodeURIComponent(resetFor)}/reset-password`, { password: resetPw }))) {
      setResetFor(null);
      setResetPw("");
    }
  };

  return (
    <div className="px-8 lg:px-12 py-9 max-w-[1100px] mx-auto">
      <PageHeader
        eyebrow="환경 설정"
        icon={Users}
        title="계정 관리"
        description="관리자·리뷰어 개인 계정을 만들고, 리뷰어가 볼 분석 건을 지정하고, 비밀번호와 OTP 를 초기화하고, 사용 중지하거나 삭제합니다. 삭제한 계정은 복구할 수 없고 같은 아이디로 다시 만들 수 없습니다. 바꾼 내용은 권한 설정 기록에 남습니다."
      />

      <section className="mt-8 panel">
        <div className="flex items-center gap-2.5 pb-3.5 mb-4 border-b border-[var(--line)]">
          <span className="mark" />
          <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--ink)]">계정 만들기</h2>
        </div>
        <form onSubmit={create} className="flex flex-wrap items-end gap-3">
          <label className="block flex-1 min-w-[12rem]">
            <span className="block text-[13px] text-[var(--ink-muted)] mb-2">아이디</span>
            <input className="input" placeholder="아이디 입력" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="off" autoCapitalize="none" />
          </label>
          <label className="block flex-1 min-w-[12rem]">
            <span className="block text-[13px] text-[var(--ink-muted)] mb-2">처음 비밀번호</span>
            <PasswordInput placeholder="비밀번호 입력" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
          </label>
          <label className="block w-[8.5rem]">
            <span className="block text-[13px] text-[var(--ink-muted)] mb-2">역할</span>
            <select className="input h-[calc(3.16rem+2px)]" value={role} onChange={(e) => setRole(e.target.value as "admin" | "reviewer")}>
              <option value="admin">관리자</option>
              <option value="reviewer">리뷰어</option>
            </select>
          </label>
          <button type="submit" className="btn-primary h-[calc(3.16rem+2px)]" disabled={busy}>만들기</button>
        </form>
        <p className="mt-3 text-[13px] text-[var(--ink-muted)]">
          비밀번호는 9자 이상이고 영문자·숫자·특수문자를 모두 넣어야 합니다. 처음 로그인할 때 본인이 새 비밀번호로 바꿉니다.
          리뷰어는 지정받은 지원자 분석 결과만 보고 피드백을 남깁니다.
        </p>
      </section>

      {err && <p className="mt-6 text-[14px] text-[var(--bad)]">{err}</p>}

      <section className="mt-6">
        {list === null ? (
          !err && <SkeletonTable rows={3} />
        ) : (
          <div className="bg-[var(--paper)] border border-[var(--line-strong)] rounded-xl overflow-x-auto">
            <div className="grid min-w-[56rem] grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)_7.25rem_minmax(0,.8fr)_27rem] gap-4 px-4 py-3 bg-[var(--bg-2)] border-b border-[var(--line-strong)] text-[13.5px] font-semibold tracking-wide text-[var(--ink-muted)]">
              <div>아이디</div>
              <div>역할</div>
              <div>상태</div>
              <div>비밀번호 바꾼 날</div>
              <div>만든 사람</div>
              <div className="text-right">관리</div>
            </div>
            {/* 로그인한 계정을 맨 위로, 사용 중지 계정은 맨 아래로 */}
            {[...list].sort((a, b) => Number(b.username === me) - Number(a.username === me) || Number(a.status !== "active") - Number(b.status !== "active")).map((a) => (
              <div key={a.username} className="min-w-[56rem] px-4 py-3.5 border-b border-[var(--line)] last:border-b-0">
                <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)_7.25rem_minmax(0,.8fr)_27rem] items-center gap-4">
                  <div className="text-[15px] font-medium text-[var(--ink)] truncate" title={a.username}>{a.username}</div>
                  <div className="text-[14px] text-[var(--ink-muted)]">{a.role === "reviewer" ? "리뷰어" : "관리자"}</div>
                  <div className="text-[14px] text-[var(--ink-muted)]">
                    {a.status === "active" ? "사용 중" : "사용 중지"}
                    {a.must_change && a.status === "active" ? " · 바꾸기 전" : ""}
                  </div>
                  <div className="text-[13.5px] tabular-nums text-[var(--ink-muted)]">{day(a.password_changed_at)}</div>
                  <div className="text-[13.5px] text-[var(--ink-muted)] truncate">{a.created_by}</div>
                  <div className="flex justify-end gap-2 whitespace-nowrap">
                    <button className="btn-ghost" disabled={busy} onClick={() => { setResetFor(resetFor === a.username ? null : a.username); setResetPw(""); }}>
                      비밀번호 초기화
                    </button>
                    {a.otp && a.username !== me ? (
                      <button
                        className="btn-ghost"
                        disabled={busy}
                        onClick={() =>
                          window.confirm(`${a.username} 의 OTP 를 초기화합니다. 다음 로그인 때 다시 등록합니다.`) &&
                          send(`/accounts/${encodeURIComponent(a.username)}/reset-otp`)
                        }
                      >
                        OTP 초기화
                      </button>
                    ) : (
                      // 버튼이 없는 줄도 자리를 비워 둬 줄마다 버튼 위치를 맞춤
                      <span aria-hidden className="btn-ghost invisible">OTP 초기화</span>
                    )}
                    {/* 자기 계정은 사용 중지·삭제하지 못함(백엔드도 거절) */}
                    {a.username !== me ? (
                      <button
                        className="btn-ghost"
                        disabled={busy}
                        onClick={() =>
                          // 누르면 줄이 위아래로 옮겨 가므로 같은 자리를 다시 눌러 다른 계정이 바뀌지 않게 확인
                          window.confirm(a.status === "active"
                            ? `${a.username} 계정을 사용 중지합니다. 바로 로그아웃되고 다시 로그인할 수 없습니다.`
                            : `${a.username} 계정을 다시 쓰게 합니다.`) &&
                          send(`/accounts/${encodeURIComponent(a.username)}/${a.status === "active" ? "disable" : "enable"}`)
                        }
                      >
                        {a.status === "active" ? "사용 중지" : "다시 쓰기"}
                      </button>
                    ) : (
                      <span aria-hidden className="btn-ghost invisible">사용 중지</span>
                    )}
                    {a.username !== me ? (
                      <button
                        className="btn-ghost"
                        disabled={busy}
                        onClick={() =>
                          window.confirm(`${a.username} 계정을 삭제합니다. 바로 로그아웃되고 목록에서 사라집니다. 복구할 수 없고 같은 아이디로 다시 만들 수 없습니다.`) &&
                          send(`/accounts/${encodeURIComponent(a.username)}/delete`)
                        }
                      >
                        삭제
                      </button>
                    ) : (
                      <span aria-hidden className="btn-ghost invisible">삭제</span>
                    )}
                  </div>
                </div>
                {a.role === "reviewer" && a.status === "active" && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[14px]">
                    <span className="text-[var(--ink-muted)] mr-1">지정한 분석</span>
                    {(a.jobs ?? []).length === 0 && <span className="text-[var(--ink-soft)]">없음</span>}
                    {(a.jobs ?? []).map((id) => (
                      <button
                        key={id}
                        className="btn-ghost inline-flex items-center gap-1.5 max-w-full"
                        disabled={busy}
                        title={`${jobLabel(id)} 지정 빼기`}
                        onClick={() =>
                          window.confirm(`${a.username} 에게서 ${jobLabel(id)} 지정을 뺍니다.`) &&
                          send(`/accounts/${encodeURIComponent(a.username)}/jobs/${encodeURIComponent(id)}`, undefined, "DELETE")
                        }
                      >
                        <span className="truncate">{jobLabel(id)}</span>
                        <X size={13} aria-hidden="true" className="shrink-0" />
                      </button>
                    ))}
                    <select
                      className="input ml-auto max-w-[280px]"
                      aria-label={`${a.username} 에게 지정할 분석`}
                      value={pick[a.username] ?? ""}
                      onChange={(e) => setPick({ ...pick, [a.username]: e.target.value })}
                    >
                      <option value="">분석 선택</option>
                      {jobs.filter((j) => !(a.jobs ?? []).includes(j.job_id)).map((j) => (
                        <option key={j.job_id} value={j.job_id}>{nameOf(j)}</option>
                      ))}
                    </select>
                    <button
                      className="btn-primary"
                      disabled={busy || !pick[a.username]}
                      onClick={async () => {
                        if (await send(`/accounts/${encodeURIComponent(a.username)}/jobs/${encodeURIComponent(pick[a.username])}`)) {
                          setPick({ ...pick, [a.username]: "" });
                        }
                      }}
                    >
                      지정
                    </button>
                  </div>
                )}
                {resetFor === a.username && (
                  <form onSubmit={reset} className="mt-3 flex flex-wrap items-center justify-end gap-3">
                    <PasswordInput className="w-full max-w-[260px]" placeholder="새 비밀번호 입력" value={resetPw} onChange={(e) => setResetPw(e.target.value)} required autoFocus autoComplete="new-password" />
                    <button type="submit" className="btn-primary" disabled={busy}>초기화</button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
