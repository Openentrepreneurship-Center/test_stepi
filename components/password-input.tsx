"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

// 오른쪽 눈 아이콘으로 입력한 비밀번호를 보였다 숨겼다 함. className 은 감싼 칸(폭 조절용)에 붙음
export default function PasswordInput({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [show, setShow] = useState(false);
  return (
    <span className={`relative block ${className}`}>
      <input {...props} type={show ? "text" : "password"} className="input !pr-11 [&::-ms-reveal]:hidden" />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label="비밀번호 보기"
        aria-pressed={show}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)]"
      >
        {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
      </button>
    </span>
  );
}
