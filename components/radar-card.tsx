"use client";

import {
  Polygon,
  type PolygonProps,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

interface Props {
  /** value 가 null 이면 그 꼭짓점은 그리지 않음 (판정 불가와 0점은 다름) */
  data: Array<{ axis: string; value: number | null }>;
  color?: string;
  max?: number;
  /** 비교 기준선 (예: 합격자 평균). 축 이름 -> 값. 연한 음영으로 함께 표시 */
  baseline?: Record<string, number> | null;
  /** 본 시리즈 / 기준선 범례 라벨 */
  valueLabel?: string;
  baselineLabel?: string;
  /** 그림 높이(px). 좁은 칸에 여러 개를 나란히 놓을 때만 줄임 */
  height?: number;
  /** 꼭짓점 라벨 크기(px). 칸이 좁아지면 라벨끼리 붙어 읽기 어려움 */
  labelSize?: number;
  /** 인쇄에서는 끔. 숨은 툴팁(role=status)이 pdf-renderer 의 불러오기 끝 기다림을 막음 */
  tooltip?: boolean;
}

type Point = { x: number; y: number; value?: number | null };

/** recharts 3 은 빈 값을 가운데(0점 자리)로 이으므로 그 꼭짓점의 좌표를 비워 선을 끊음. 이웃이 없는 값도 보이게 점을 찍음 */
function openPolygon({ points, ...rest }: Omit<PolygonProps, "points"> & { points: Point[] }) {
  const n = points.length;
  if (points.every((p) => p.value != null)) return <Polygon {...rest} points={points} />;
  // 빈 꼭짓점 바로 다음 점부터 그려야 Polygon 이 끝과 처음을 잇지 않음
  const start = Math.max(0, points.findIndex((p, i) => p.value != null && points[(i + n - 1) % n].value == null));
  const cut = points.map((_, i) => points[(start + i) % n]).map((p) => (p.value == null ? { ...p, x: NaN, y: NaN } : p));
  return (
    <g>
      <Polygon {...rest} points={cut} />
      {cut.map((p, i) => p.value != null && <circle key={i} cx={p.x} cy={p.y} r={3} fill={rest.stroke} />)}
    </g>
  );
}

export default function RadarCard({
  data,
  color = "#373282",
  max = 10,
  baseline = null,
  valueLabel = "지원자",
  baselineLabel = "합격자 평균",
  height = 320,
  labelSize = 13,
  tooltip = true,
}: Props) {
  const hasBaseline = baseline != null && Object.keys(baseline).length > 0;
  const merged = data.map((d) => ({
    ...d,
    baseline: hasBaseline ? baseline?.[d.axis] : undefined,
  }));

  return (
    <div className="print-figure w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {/* Tab 으로 닿는 그림이라 축 이름과 값을 그림 이름으로 줌 */}
        <RadarChart data={merged} outerRadius="65%" title={data.map((d) => `${d.axis} ${d.value?.toFixed(1) ?? "-"}`).join(", ")}>
          <PolarGrid stroke="var(--line)" />
          <PolarAngleAxis dataKey="axis" tick={{ fill: "var(--ink)", fontSize: labelSize, fontWeight: 600 }} />
          <PolarRadiusAxis domain={[0, max]} tick={false} axisLine={false} />
          {/* 합격자 평균: 연한 음영(아래쪽에 먼저 그려 지원자 라인이 위로) */}
          {hasBaseline && (
            <Radar
              name={baselineLabel}
              dataKey="baseline"
              stroke="var(--ink-soft)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              fill="var(--ink-soft)"
              fillOpacity={0.1}
              isAnimationActive={false}
              shape={openPolygon}
            />
          )}
          <Radar
            name={valueLabel}
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={color}
            fillOpacity={0.22}
            isAnimationActive
            shape={openPolygon}
          />
          {hasBaseline && (
            <Legend
              verticalAlign="bottom"
              height={24}
              iconType="plainline"
              wrapperStyle={{ fontSize: 12, color: "var(--ink-muted)" }}
            />
          )}
          {tooltip && <Tooltip
            contentStyle={{
              background: "#fff",
              border: "1px solid var(--line-strong)",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              color: "var(--ink)",
            }}
            formatter={(v, name) => [typeof v === "number" ? v.toFixed(1) : String(v), String(name)]}
          />}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
