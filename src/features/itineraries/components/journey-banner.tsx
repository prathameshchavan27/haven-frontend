import * as React from "react"

import { cn } from "@/lib/utils"

interface JourneyBannerProps {
  dayCount: number
  stopCount: number
  className?: string
}

/** Days shown as flags; longer trips fold the rest into the summit flag. */
const MAX_FLAGS = 8
const WIDTH = 1200
const HEIGHT = 300

interface Point {
  x: number
  y: number
}

/** A smooth curve through the points (Catmull-Rom as cubic Béziers). */
function smoothPath(points: Point[]) {
  if (points.length < 2) return ""
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
    d += ` C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`
  }
  return d
}

/**
 * Trailhead, one point per day, then the summit. The trail climbs gently
 * from left to right and wanders up and down between days.
 */
function trailPoints(dayCount: number): Point[] {
  const flags = Math.min(dayCount, MAX_FLAGS)
  const segments = flags + 1
  // Kept inside the middle 3:1 of the 4:1 scene, which is never cropped.
  const startX = 190
  const endX = WIDTH - 210
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments
    const climb = 268 - t * 70
    const wander = i === 0 || i === segments ? 0 : Math.sin(i * 1.9) * 22
    return { x: startX + t * (endX - startX), y: climb + wander }
  })
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  )
  React.useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    if (!query) return
    const onChange = () => setReduced(query.matches)
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])
  return reduced
}

/**
 * A hand-drawn style trail map: hills, mountains and a dashed trail with a
 * flag for each day. The trail redraws itself whenever a day is added.
 */
export function JourneyBanner({ dayCount, stopCount, className }: JourneyBannerProps) {
  const id = React.useId().replace(/:/g, "")
  const reducedMotion = usePrefersReducedMotion()

  const points = trailPoints(dayCount)
  const trail = smoothPath(points)
  const dayFlags = points.slice(1, -1)
  const summit = points[points.length - 1]
  const hiddenDays = Math.max(dayCount - MAX_FLAGS, 0)

  // The front hill follows the trail a little above it.
  const hillTop = smoothPath([
    { x: -20, y: points[0].y - 10 },
    ...points.map((p) => ({ x: p.x, y: p.y - 18 })),
    { x: WIDTH + 20, y: summit.y - 30 },
  ])
  const frontHill = `${hillTop} L ${WIDTH + 20} ${HEIGHT} L -20 ${HEIGHT} Z`

  const label =
    dayCount === 0
      ? "Trail map: no days planned yet"
      : `Trail map: ${dayCount} ${dayCount === 1 ? "day" : "days"}, ${stopCount} ${stopCount === 1 ? "stop" : "stops"}`

  return (
    <div
      className={cn(
        "relative animate-scale-in overflow-hidden rounded-2xl border border-border shadow-sm",
        className
      )}
    >
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMax slice"
        className="block aspect-[3/1] w-full sm:aspect-[4/1]"
      >
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-subtle)" />
            <stop offset="100%" stopColor="var(--background)" />
          </linearGradient>
          {/* Reveals the dashed trail as the mask path draws itself. */}
          <mask id={`${id}-reveal`} maskUnits="userSpaceOnUse">
            <path
              key={`mask-${dayCount}`}
              d={trail}
              pathLength={1}
              fill="none"
              stroke="white"
              strokeWidth={14}
              strokeLinecap="round"
              className="animate-draw"
            />
          </mask>
        </defs>

        {/* Sky and sun */}
        <rect width={WIDTH} height={HEIGHT} fill={`url(#${id}-sky)`} />
        <g className="animate-float">
          <circle cx={960} cy={78} r={58} fill="var(--accent)" opacity={0.18} />
          <circle cx={960} cy={78} r={38} fill="var(--accent)" opacity={0.75} />
        </g>

        {/* Clouds */}
        <g fill="var(--surface)" opacity={0.85}>
          <g className="animate-cloud">
            <ellipse cx={240} cy={70} rx={60} ry={16} />
            <ellipse cx={275} cy={58} rx={36} ry={18} />
          </g>
          <g className="animate-cloud [animation-delay:-9s]">
            <ellipse cx={640} cy={46} rx={50} ry={13} />
            <ellipse cx={668} cy={36} rx={28} ry={14} />
          </g>
        </g>

        {/* Far range */}
        <path
          d="M0 210 L110 130 L190 175 L300 95 L420 170 L520 120 L640 185 L760 105 L880 160 L1000 115 L1110 165 L1200 135 L1200 300 L0 300 Z"
          fill="var(--secondary)"
          opacity={0.45}
        />
        {/* Mid range with snow caps */}
        <path
          d="M0 240 L140 165 L240 215 L380 125 L500 205 L620 150 L730 210 L860 135 L990 205 L1090 160 L1200 200 L1200 300 L0 300 Z"
          fill="var(--secondary)"
          opacity={0.8}
        />
        <g fill="var(--surface)" opacity={0.9}>
          <path d="M380 125 L405 147 L392 143 L380 152 L368 144 L356 146 Z" />
          <path d="M860 135 L884 155 L871 151 L860 160 L848 152 L837 154 Z" />
          <path d="M140 165 L160 182 L150 179 L140 186 L130 180 L121 182 Z" />
        </g>

        {/* Pines on the mid slopes */}
        <g fill="var(--primary)" opacity={0.55}>
          {[180, 205, 470, 492, 690, 1030, 1052].map((x, i) => (
            <path key={x} d={`M${x} ${226 - (i % 2) * 6} l9 22 h-18 z`} />
          ))}
        </g>

        {/* Front hill */}
        <path d={frontHill} fill="var(--primary)" />

        {/* Trail: a faint guide, then the drawn dashed path on top */}
        <path
          d={trail}
          fill="none"
          stroke="var(--primary-foreground)"
          strokeOpacity={0.18}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d={trail}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray="2 12"
          mask={`url(#${id}-reveal)`}
        />

        {/* A walker strolling along the trail */}
        {!reducedMotion && dayCount > 0 && (
          <g key={`walker-${dayCount}`}>
            <circle r={9} fill="var(--accent)" opacity={0.3}>
              <animateMotion dur={`${6 + dayCount}s`} repeatCount="indefinite" path={trail} begin="2s" />
            </circle>
            <circle r={5} fill="var(--surface)" stroke="var(--accent)" strokeWidth={2}>
              <animateMotion dur={`${6 + dayCount}s`} repeatCount="indefinite" path={trail} begin="2s" />
            </circle>
          </g>
        )}

        {/* Trailhead tent */}
        <g className="animate-marker-in">
          <path
            d={`M${points[0].x - 16} ${points[0].y + 4} L${points[0].x} ${points[0].y - 22} L${points[0].x + 16} ${points[0].y + 4} Z`}
            fill="var(--accent)"
          />
          <path
            d={`M${points[0].x - 4} ${points[0].y + 4} L${points[0].x} ${points[0].y - 6} L${points[0].x + 4} ${points[0].y + 4} Z`}
            fill="var(--primary)"
          />
        </g>

        {/* One flag per day */}
        {dayFlags.map((point, index) => (
          <g
            key={`${dayCount}-${index}`}
            className="animate-marker-in"
            style={{ animationDelay: `${400 + index * 160}ms` }}
          >
            <circle cx={point.x} cy={point.y} r={15} fill="var(--surface)" stroke="var(--accent)" strokeWidth={3} />
            <text
              x={point.x}
              y={point.y}
              dy="0.35em"
              textAnchor="middle"
              fontSize={14}
              fontWeight={600}
              fill="var(--primary)"
            >
              {index + 1}
            </text>
          </g>
        ))}

        {/* Summit flag */}
        <g className="animate-marker-in" style={{ animationDelay: `${500 + dayFlags.length * 160}ms` }}>
          <line
            x1={summit.x}
            y1={summit.y + 4}
            x2={summit.x}
            y2={summit.y - 40}
            stroke="var(--surface)"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <path
            d={`M${summit.x} ${summit.y - 40} l26 8 l-26 9 z`}
            fill={dayCount > 0 ? "var(--accent)" : "var(--secondary)"}
          />
          {hiddenDays > 0 && (
            <text
              x={summit.x + 4}
              y={summit.y + 22}
              textAnchor="middle"
              fontSize={13}
              fontWeight={600}
              fill="var(--primary-foreground)"
            >
              +{hiddenDays} more
            </text>
          )}
        </g>
      </svg>
    </div>
  )
}
