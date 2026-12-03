"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SESSION_TIME_COOKIE } from "@/lib/auth";
import { touchSession } from "@/lib/api";

const WARN_SECONDS = 120;

const readCookie = () =>
  document.cookie.split("; ").find((c) => c.startsWith(SESSION_TIME_COOKIE + "="))?.slice(SESSION_TIME_COOKIE.length + 1) ?? "";

let leaving = false;
const toLogin = async (reason?: "idle" | "max") => {
  if (leaving) return;
  leaving = true;
  await fetch("/api/logout", { method: "POST" }).catch(() => {});
  const q = new URLSearchParams({ next: window.location.pathname + window.location.search });
  if (reason) q.set("reason", reason);
  window.location.assign(`/login?${q}`);
};

/**
 * 자동 로그아웃 2분 전 안내. 남은 시간은 쿠키(proxy.ts 가 활동마다 새로 씀)로 세므로 여러 탭이 같이 움직임.
 * 화면 안 이동은 서버가 활동으로 세지 못해 여기서 알림
 */
export default function SessionTimer() {
  const pathname = usePathname();
  // 이 컴퓨터 시계 − 서버 시계. 화면을 연 요청이 방금 쓴 쿠키로 한 번만 잼(숨은 탭은 타이머가 늦게 돌아 늦게 본 시간을 차이로 잴 수 있음)
  const skew = useRef<number | null>(null);
  const last = useRef<{ sec: number; max: boolean } | null>(null);
  const first = useRef(true);
  const [left, setLeft] = useState<{ sec: number; max: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    void touchSession();
  }, [pathname]);

  useEffect(() => {
    const tick = () => {
      // 인쇄 화면은 PDF 변환기도 여는데, 거기서 로그아웃하면 남은 지원자 PDF 가 모두 실패함
      if (window.location.pathname.endsWith("/print")) return;
      const raw = readCookie();
      if (!raw) {
        // 다른 탭이 로그아웃함(자동이든 손으로든). 이 탭도 화면을 닫음
        if (last.current) void toLogin(last.current.sec <= 5 ? (last.current.max ? "max" : "idle") : undefined);
        return;
      }
      const [exp, abs, at] = raw.split(".").map(Number);
      skew.current ??= Date.now() / 1000 - at;
      const sec = Math.ceil(exp + skew.current - Date.now() / 1000);
      const max = exp >= abs;
      last.current = { sec, max };
      if (sec <= 0) {
        void toLogin(max ? "max" : "idle");
        return;
      }
      setLeft({ sec, max });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const open = left !== null && left.sec <= WARN_SECONDS;
  useEffect(() => {
    if (open) primary.current?.focus();
  }, [open]);
  if (!open) return null;

  const extend = async () => {
    setBusy(true);
    const res = await touchSession(true);
    setBusy(false);
    // 연결이 잠깐 끊겨 실패(null)하면 창을 둔 채 다시 누르게 함
    if (res && (res.status === 401 || res.redirected)) void toLogin(left.max ? "max" : "idle");
  };
  const mmss = `${Math.floor(left.sec / 60)}:${String(left.sec % 60).padStart(2, "0")}`;

  return (
    <div data-print-hide className="fixed inset-0 z-[70] flex items-center justify-center bg-[rgba(27,26,64,0.32)] p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="session-timer-title" aria-describedby="session-timer-desc" className="w-full max-w-[440px] bg-[var(--paper)] shadow-[0_12px_40px_rgba(27,26,64,0.28)]">
        <div className="flex items-center gap-2.5 px-6 pt-5 pb-4 border-b border-[var(--line)]">
          <span className="mark" />
          <h2 id="session-timer-title" className="text-[17px] font-bold text-[var(--ink)]">자동 로그아웃 안내</h2>
        </div>
        <div className="px-6 pt-5 pb-6 text-[15px] leading-[1.7] text-[var(--ink)]">
          <p id="session-timer-desc">
            {left.max ? "로그인한 지 8시간이 되어 곧 자동으로 로그아웃됩니다." : "30분 동안 사용하지 않아 곧 자동으로 로그아웃됩니다."}
            <br />
            {left.max ? "보안을 위해 다시 로그인해 주십시오." : "계속 사용하시려면 로그인 연장을 눌러 주십시오."}
          </p>
          <p className="mt-3.5 text-[32px] font-bold tabular-nums text-[var(--ink)]">{mmss}</p>
          <p className="mt-1 text-[13.5px] text-[var(--ink-muted)]">로그아웃되면 입력 중인 내용은 저장되지 않습니다.</p>
        </div>
        <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-[var(--line)]">
          {left.max ? (
            <button ref={primary} onClick={() => void toLogin()} className="btn-primary">지금 다시 로그인</button>
          ) : (
            <>
              <button onClick={() => void toLogin()} className="btn-ghost">로그아웃</button>
              <button ref={primary} onClick={extend} disabled={busy} className="btn-primary disabled:opacity-40">로그인 연장</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
