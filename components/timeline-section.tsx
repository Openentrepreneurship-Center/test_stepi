type EducationItem = {
  kind: string;
  school?: string;
  degree?: string;
  major?: string;
  major_field?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
  gpa?: string;
  gpa_scale?: string;
};

type CareerItem = {
  company: string;
  department?: string;
  title?: string;
  duties?: string;
  employment_type?: string;
  period?: string;
  start_date?: string;
  end_date?: string;
};

type TimelineEntry =
  | { type: "edu"; sortKey: string; data: EducationItem }
  | { type: "car"; sortKey: string; data: CareerItem };

function yearOf(s?: string): string {
  if (!s) return "";
  const m = s.match(/^(\d{4})/);
  return m ? m[1] : "";
}

function rangeLabel(start?: string, end?: string): string {
  // 경력은 백엔드가 기간 한 칸("2017.03 ~ 2019.02")을 start_date 에 통째로 넣어 보냄(timeline-bar.tsx 와 같음)
  if (!end && start?.includes("~")) {
    const [a, b] = start.split("~").map((x) => x.trim());
    start = a;
    end = b || "현재";
  }
  const s = yearOf(start);
  const e = end && !/재직|현재/.test(end) ? yearOf(end) : end || "";
  if (!s && !e) return "";
  if (!e) return s;
  if (!s) return e;
  return s === e ? s : `${s} ~ ${e}`;
}

export default function TimelineSection({
  education,
  career,
  limit,
}: {
  education: EducationItem[] | null | undefined;
  career: CareerItem[] | null | undefined;
  /** 최신순으로 이만큼만 그림. 인쇄물처럼 높이가 정해진 자리에서 씀 */
  limit?: number;
}) {
  const entries: TimelineEntry[] = [
    ...(education || []).map((e) => ({
      type: "edu" as const,
      sortKey: (e.start_date || e.end_date || "0000").slice(0, 10),
      data: e,
    })),
    ...(career || []).map((c) => ({
      type: "car" as const,
      sortKey: (c.start_date || c.end_date || "0000").slice(0, 10),
      data: c,
    })),
  ];
  // 최신순 (역시간순)
  entries.sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));

  const shown = limit != null ? entries.slice(0, limit) : entries;

  if (entries.length === 0) {
    return (
      <p className="text-[15px] text-[var(--ink-soft)] italic py-3">
        학력·이력 정보가 없습니다(지원정보 엑셀 미등록).
      </p>
    );
  }

  return (
    <div className="relative pl-7">
      {/* 좌측 세로선 */}
      <div className="absolute left-2 top-1 bottom-1 w-px bg-[var(--line)]" />
      {shown.map((entry, i) => {
        const isLast = i === shown.length - 1;
        return (
          <div key={i} className={`print-row relative ${isLast ? "" : "pb-5"}`}>
            {/* 위 막대와 같은 색 점: 경력 노랑, 학력 남색 */}
            <div
              className="absolute -left-[24.5px] top-[7px] h-2.5 w-2.5 rounded-full ring-[3px] ring-[var(--bg)]"
              style={{ background: entry.type === "edu" ? "#373282" : "#F5C000" }}
            />
            {entry.type === "edu" ? <EduRow item={entry.data} /> : <CarRow item={entry.data} />}
          </div>
        );
      })}
    </div>
  );
}

function EduRow({ item }: { item: EducationItem }) {
  const range = rangeLabel(item.start_date, item.end_date);
  const title = item.kind === "대학교"
    ? `${item.school}${item.degree ? ` · ${item.degree}` : ""}`
    : `${item.school || item.kind}`;
  const detail = [item.major, item.status]
    .filter((x): x is string => !!x && x !== "졸업")
    .join(" · ");
  return (
    <div>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="text-[16px] text-[var(--ink)] font-medium">{title}</span>
        {item.status === "졸업" && (
          <span className="text-[13px] text-[var(--ink-soft)]">졸업</span>
        )}
        {range && (
          <span className="text-[14px] tabular-nums text-[var(--ink-muted)] ml-auto">
            {range}
          </span>
        )}
      </div>
      {detail && (
        <div className="text-[14px] text-[var(--ink-muted)] mt-0.5">{detail}</div>
      )}
    </div>
  );
}

function CarRow({ item }: { item: CareerItem }) {
  const range = rangeLabel(item.start_date, item.end_date);
  const main = [item.company, item.title].filter(Boolean).join(" · ");
  const sub = [item.department, item.employment_type].filter(Boolean).join(" · ");
  return (
    <div>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="text-[16px] text-[var(--ink)] font-medium">{main}</span>
        {/* 재직기간 칸이 비면 백엔드가 재직일자를 그대로 넣어 오른쪽 기간과 겹침 */}
        {item.period && item.period !== item.start_date && (
          <span className="text-[13px] text-[var(--ink-soft)]">({item.period})</span>
        )}
        {range && (
          <span className="text-[14px] tabular-nums text-[var(--ink-muted)] ml-auto">
            {range}
          </span>
        )}
      </div>
      {sub && <div className="text-[14px] text-[var(--ink-muted)] mt-0.5">{sub}</div>}
      {item.duties && (
        <div className="text-[14px] text-[var(--ink-muted)] mt-0.5 line-clamp-2">
          {item.duties}
        </div>
      )}
    </div>
  );
}
