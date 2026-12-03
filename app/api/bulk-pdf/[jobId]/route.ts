import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession, signSession } from "@/lib/auth";
import { apiFetch } from "@/lib/api";

export const runtime = "nodejs";

/**
 * 지원자 PDF 일괄 다운로드 시작
 *
 * 이 한 단계만 프론트엔드를 거치는 이유는 세션 쿠키 때문임. 렌더러가 인쇄 화면을
 * 열려면 로그인된 상태여야 하는데, 쿠키가 httpOnly 라 브라우저 JS 는 값을 읽지 못함.
 * 서버에서만 읽을 수 있으므로 여기서 꺼내 백엔드로 넘김.
 * 비밀번호를 백엔드에 복제해 두는 방식보다 안전하고, 권한도 누른 사람 것으로 정확히 제한됨.
 *
 * 진행률 확인과 ZIP 내려받기는 백엔드를 직접 부름. 특히 ZIP 은 지원자 수만큼 커져서
 * 서버리스 응답 한도에 걸리므로 이쪽을 거치면 안 됨
 */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await params;
  const secret = process.env.SESSION_SECRET ?? "";
  const s = await readSession((await cookies()).get(SESSION_COOKIE)?.value ?? "", secret);
  if (!s || s.exp * 1000 < Date.now()) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  // 변환기가 30분 넘게 인쇄 화면을 열 수 있어 무활동 마감 없이 이 로그인의 최대 마감(8시간)까지 쓰는 세션을 따로 줌
  const token = await signSession(s.abs, s.abs, secret, s.account);

  if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
    return NextResponse.json({ error: "서버 설정 오류입니다. 시스템 관리자에게 문의해 주십시오." }, { status: 500 });
  }

  const res = await apiFetch(
    `/analysis-jobs/${encodeURIComponent(jobId)}/applicants-report`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ session_cookie: token }),
      cache: "no-store",
    },
  ).catch(() => null);

  if (!res) {
    return NextResponse.json({ error: "서버에 연결할 수 없습니다." }, { status: 502 });
  }
  const text = await res.text();
  if (!res.ok) {
    return NextResponse.json({ error: text.slice(0, 500) }, { status: res.status });
  }
  return new NextResponse(text, {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}
