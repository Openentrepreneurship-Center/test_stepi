"use client";

import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { usePathname } from "next/navigation";
import { SESSION_TIME_COOKIE } from "@/lib/auth";
import { touchSession } from "@/lib/api";

const readCookie = () =>
  document.cookie.split("; ").find((c) => c.startsWith(SESSION_TIME_COOKIE + "="))?.slice(SESSION_TIME_COOKIE.length + 1) ?? "";

let leaving = false;
/**
 * 로그인 화면으로 떠나는 동안 타이머를 멈춤. 손으로 로그아웃할 때도 먼저 불러, 쿠키가 없어진 것을 보고 떠난 화면을 next 로 달아 보내지 않게 함.
 * 이동이 취소됐거나(업로드 중 나가기 취소) 뒤로 가기로 화면이 되살아나면 5초 뒤 타이머가 다시 닫음
 */
export const leave = () => {
  leaving = true;
  setTimeout(() => {
    leaving = false;
  }, 5000);
};
const toLogin = async (reason?: "idle" | "max") => {
  if (leaving) return;
  leave();
  await fetch("/api/logout", { method: "POST" }).catch(() => {});
  const q = new URLSearchParams({ next: window.location.pathname + window.location.search });
  if (reason) q.set("reason", reason);
  window.location.assign(`/login?${q}`);
};

/**
 * 자동 로그아웃 시각이 되면 화면을 닫고 로그인 화면으로. 남은 시간은 쿠키(proxy.ts 가 활동마다 새로 씀)로 세므로 여러 탭이 같이 움직임.
 * 화면 안 이동은 서버가 활동으로 세지 못해 여기서 알림
 */
export default function SessionTimer() {
  const pathname = usePathname();
  const first = useRef(true);
  const [rest, setRest] = useState<number | null>(null);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    void touchSession();
  }, [pathname]);

  useEffect(() => {
    // 이 컴퓨터 시계 − 서버 시계. 쿠키를 늦게 볼수록 크게 재이므로(숨은 탭, 화면이 늦게 뜬 때) 새 쿠키마다 재어 가장 작은 값을 씀
    let skew = Infinity;
    let seenAt = 0;
    let last: { exp: number; max: boolean } | null = null;
    const left = (exp: number) => Math.ceil(exp + skew - Date.now() / 1000);
    const tick = () => {
      // 인쇄 화면은 PDF 변환기도 여는데, 거기서 로그아웃하면 남은 지원자 PDF 가 모두 실패함
      if (window.location.pathname.endsWith("/print")) return;
      const raw = readCookie();
      if (!raw) {
        // 다른 탭이 로그아웃함(자동이든 손으로든). 이 탭도 화면을 닫음
        // 숨은 탭은 타이머가 1분에 한 번쯤 돌아 지난번 남은 시간이 아니라 지금 기준으로 봄
        if (last) void toLogin(left(last.exp) <= 5 ? (last.max ? "max" : "idle") : undefined);
        return;
      }
      const [exp, abs, at] = raw.split(".").map(Number);
      if (at !== seenAt) {
        seenAt = at;
        skew = Math.min(skew, Date.now() / 1000 - at);
      }
      last = { exp, max: exp >= abs };
      setRest(left(exp));
      if (left(exp) <= 0) void toLogin(last.max ? "max" : "idle");
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (rest === null || pathname.endsWith("/print")) return null;
  const s = Math.max(0, rest);
  const hms = [s / 3600, (s % 3600) / 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  return (
    <div className="absolute top-2 right-4 inline-flex items-center gap-1.5 text-[12.5px] text-[var(--ink-muted)] print:hidden">
      <Clock size={13} />
      로그인 유지 <span className="font-semibold tabular-nums text-[var(--ink)]">{hms}</span>
    </div>
  );
}
