"use client";

import { cn } from "@/lib/utils";

export interface DonutSlice {
  label: string;
  value: number;
  color: string; // any CSS color: hex, rgb, or tailwind var like "var(--color-primary)"
}

interface DonutChartProps {
  title: string;
  slices: DonutSlice[];
  size?: number;        // outer diameter in px
  thickness?: number;   // ring thickness in px
  className?: string;
}

export function DonutChart({
  title,
  slices,
  size = 160,
  thickness = 20,
  className,
}: DonutChartProps) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  // Compute stroke-dasharray offsets
  let offset = 0;
  const arcs = slices.map((slice) => {
    const fraction = total > 0 ? slice.value / total : 0;
    const length = fraction * circumference;
    const arc = {
      ...slice,
      length,
      offset,
      fraction,
    };
    offset += length;
    return arc;
  });

  return (
    <div className={cn("flex flex-col", className)}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[13px] font-extrabold text-text">{title}</h3>
      </div>

      <div className="flex items-center gap-5">
        {/* Donut */}
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            style={{ transform: "rotate(-90deg)" }}
          >
            {/* Track */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#EEF0F5"
              strokeWidth={thickness}
            />
            {/* Arcs */}
            {arcs.map((arc, i) => {
              if (arc.length <= 0) return null;
              return (
                <circle
                  key={i}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={thickness}
                  strokeDasharray={`${arc.length} ${circumference - arc.length}`}
                  strokeDashoffset={-arc.offset}
                  strokeLinecap="butt"
                />
              );
            })}
          </svg>
          {/* Center total */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="font-display text-[24px] font-extrabold leading-none">
              {total}
            </div>
            <div className="text-[9.5px] text-faint font-bold uppercase tracking-wider mt-1">
              Total
            </div>
          </div>
        </div>

        {/* Legend */}
        <ul className="list-none m-0 p-0 flex-1 min-w-0 space-y-2">
          {slices.map((slice, i) => {
            const percent =
              total > 0 ? Math.round((slice.value / total) * 100) : 0;
            return (
              <li key={i} className="flex items-center gap-2.5 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="font-bold text-text flex-1 truncate">
                  {slice.label}
                </span>
                <span className="font-mono font-extrabold text-text">
                  {slice.value}
                </span>
                <span className="text-faint font-medium w-9 text-right">
                  {percent}%
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}