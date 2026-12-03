"use client";

import { useLayoutEffect, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import StepiLogo from "@/components/stepi-logo";
import loginBg from "@/public/login-bg.jpg";
import loginTitle from "@/public/login-title.svg";

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  // 우리 사이트 안 경로만 허용 (//, /\ 는 다른 사이트로 갈 수 있음)
  const raw = params.get("next") ?? "";
  const next = /^\/(?![/\\])/.test(raw) ? raw : "/prelim";
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // 안내 자리는 내용만큼 펼치고, 화면 아래에 여유가 있으면 늘어난 만큼 창 아래 여백을 빼서 창 윗변이 움직이지 않게 함
  const cardRef = useRef<HTMLElement>(null);
  const msgRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = msgRef.current;
    const card = cardRef.current;
    const inner = box?.firstElementChild as HTMLElement | null;
    const row = card?.parentElement;
    if (!box || !card || !inner || !row) return;
    const fit = () => {
      const h = inner.offsetHeight;
      const base = card.offsetHeight - box.offsetHeight;
      box.style.height = `${h}px`;
      card.style.marginBottom = `${-Math.min(h, Math.max(0, window.innerHeight - row.offsetTop - base - h))}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(inner);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(j.error ?? "로그인에 실패하였습니다.");
        setLoading(false);
        return;
      }
      router.replace(next);
    } catch {
      setErr("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주십시오.");
      setLoading(false);
    }
  };

  return (
    <main className="stepi-login relative flex min-h-screen flex-col overflow-hidden bg-[var(--p-50)]">
      {/* 배경: Unsplash 무료 사진(7FqOISWr5V0)을 로고색 #373282 단계로 다시 칠한 그림. 입력칸 초점은 주황 밑줄 대신 남색 테두리 */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <style>{`
          html:has(.stepi-login) { scrollbar-gutter: auto }
          .stepi-login .input:focus { box-shadow: inset 0 0 0 1px var(--p-700) }
          .stepi-login .input, .stepi-login .btn-primary { font-size: 17px }
        `}</style>
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${loginBg.src})` }} />
      </div>

      <header className="relative z-10 px-6 sm:px-10 lg:px-16 pt-6 sm:pt-8">
        <StepiLogo size={56} />
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-1 flex-col justify-center gap-10 px-6 pb-12 sm:px-10 lg:flex-row lg:items-center lg:gap-16 xl:gap-24">
        <div className="hidden lg:block">
          {/* 제목은 로고 한글 짜임을 따라 그린 글자. 만든 스크립트는 저장소 밖 stepi 루트 design/로그인-20261203/ */}
          <h1>
            {/* eslint-disable-next-line @next/next/no-img-element -- 고정 SVG 한 장 */}
            <img src={loginTitle.src} alt="AI 채용지원 시스템" width={loginTitle.width} height={loginTitle.height} className="h-[56px] w-auto xl:h-[64px]" />
          </h1>
          <span aria-hidden className="mt-6 flex gap-[7px]">
            <i className="size-2 rounded-full bg-[var(--s-500)]" />
            <i className="size-2 rounded-full bg-[var(--p-700)]" />
            <i className="size-2 rounded-full bg-[var(--p-700)]" />
          </span>
          {/* 로고의 영문 줄처럼 제목 폭에 맞춰 양끝 정렬 */}
          <p className="mt-[18px] w-0 min-w-full text-[10.5px] font-bold text-[var(--p-600)] [text-align-last:justify] xl:text-[12px] xl:tracking-[0.03em]">
            AI-BASED JOB FIT ANALYSIS AND COMPETENCY ASSESSMENT SYSTEM
          </p>
        </div>

        <section ref={cardRef} className="w-full max-w-[420px] break-keep self-center transition-[margin] duration-200 motion-reduce:transition-none rounded-2xl border border-white/70 bg-white/90 p-8 shadow-[0_24px_60px_-20px_rgba(27,26,64,0.35)] sm:p-10 lg:self-auto">
          <h1 className="mb-1 text-[15px] font-semibold text-[var(--p-500)] lg:hidden">AI 채용지원 시스템</h1>
          <h2 className="text-[26px] font-bold text-[var(--ink)]">로그인</h2>
          <p className="mt-2 mb-7 text-[16px] leading-[1.7] text-[var(--ink-muted)]">
            인사팀에 공유된 비밀번호를 입력해 주십시오.
          </p>

          <form onSubmit={submit} className="space-y-5">
            <label className="block">
              <span className="block text-[15px] text-[var(--ink-muted)] mb-2">
                비밀번호
              </span>
              <input
                type="password"
                className="input"
                placeholder="비밀번호 입력"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                onInput={(e) => setPw((e.target as HTMLInputElement).value)}
                autoFocus
                required
                autoComplete="current-password"
              />
            </label>
            <div ref={msgRef} className="mb-0 h-0 overflow-hidden transition-[height] duration-200 motion-reduce:transition-none">
              <div className={err ? "pb-5" : undefined}>
                {err && <p role="alert" className="whitespace-pre-line text-[16px] leading-[1.7] text-[var(--bad)]">{err}</p>}
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary w-full"
              disabled={loading}
            >
              {loading ? "확인 중" : "로그인"}
            </button>
          </form>

          <p className="mt-7 border-t border-[var(--line)] pt-5 text-[14px] leading-[1.7] text-[var(--ink-muted)]">
            본 시스템은 채용 의사결정의 보조 지표로 사용되며, 최종 판단은 면접관이 합니다.
            본 시스템은 권한이 부여된 사용자만 이용할 수 있습니다. 비밀번호 분실 시 시스템 관리자에게 문의해 주십시오.
          </p>
        </section>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
