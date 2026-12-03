import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_TIME_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  // 로그인 없이 부를 수 있으므로 다른 사이트의 폼으로 로그아웃시키지 못하게 막음
  if (req.headers.get("sec-fetch-site") === "cross-site") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(SESSION_TIME_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
