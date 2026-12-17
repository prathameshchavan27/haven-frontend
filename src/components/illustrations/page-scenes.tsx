import * as React from "react"

import { usePrefersReducedMotion } from "@/lib/use-reduced-motion"

/*
 * Decorative scenes for page headers. Each is drawn in a 1200 × 320 box and
 * anchored to the bottom right, so the right ~420 units always show (phones)
 * and the rest fills in on wider screens. Colours come from theme tokens only.
 */

export type SceneName = "trails" | "road" | "cabins" | "lodge" | "explorer"

const W = 1200
const H = 320

interface SceneProps {
  id: string
  reducedMotion: boolean
}

/* ---------- Shared pieces ---------- */

function Sky({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent-subtle)" />
          <stop offset="100%" stopColor="var(--background)" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
    </>
  )
}

function Sun({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g className="animate-float">
      <circle cx={cx} cy={cy} r={50} fill="var(--accent)" opacity={0.16} />
      <circle cx={cx} cy={cy} r={32} fill="var(--accent)" opacity={0.7} />
    </g>
  )
}

function Clouds() {
  return (
    <g fill="var(--surface)" opacity={0.85}>
      <g className="animate-cloud">
        <ellipse cx={720} cy={64} rx={54} ry={14} />
        <ellipse cx={750} cy={53} rx={30} ry={15} />
      </g>
      <g className="animate-cloud [animation-delay:-11s]">
        <ellipse cx={1090} cy={40} rx={44} ry={11} />
        <ellipse cx={1112} cy={31} rx={24} ry={12} />
      </g>
    </g>
  )
}

function Pine({ x, y, s = 1, opacity = 0.75 }: { x: number; y: number; s?: number; opacity?: number }) {
  return (
    <g fill="var(--primary)" opacity={opacity}>
      <path d={`M${x} ${y - 34 * s} l${12 * s} ${20 * s} h${-6 * s} l${9 * s} ${14 * s} h${-30 * s} l${9 * s} ${-14 * s} h${-6 * s} z`} />
      <rect x={x - 2 * s} y={y} width={4 * s} height={6 * s} />
    </g>
  )
}

function FarRange() {
  return (
    <path
      d="M0 230 L120 170 L230 205 L360 140 L470 200 L600 150 L720 195 L850 120 L960 180 L1080 130 L1200 175 L1200 320 L0 320 Z"
      fill="var(--secondary)"
      opacity={0.35}
    />
  )
}

/** A map pin whose tip sits at (x, y). */
function Pin({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  return (
    <g className="animate-float" style={{ animationDelay: `${delay}s` }}>
      <path
        d={`M${x} ${y} C ${x - 4} ${y - 10}, ${x - 13} ${y - 16}, ${x - 13} ${y - 26} A 13 13 0 1 1 ${x + 13} ${y - 26} C ${x + 13} ${y - 16}, ${x + 4} ${y - 10}, ${x} ${y} Z`}
        fill="var(--accent)"
      />
      <circle cx={x} cy={y - 26} r={5} fill="var(--surface)" />
    </g>
  )
}

/* ---------- Itineraries: trails up the mountains ---------- */

function TrailsScene({ id }: SceneProps) {
  const trail = "M720 320 C 780 290, 760 260, 830 245 S 900 215, 880 190 S 930 140, 985 92"
  return (
    <>
      <Sky id={id} />
      <Sun cx={1110} cy={72} />
      <Clouds />
      <FarRange />
      {/* Main peaks */}
      <path d="M640 320 L800 190 L870 230 L985 80 L1090 190 L1140 160 L1200 200 L1200 320 Z" fill="var(--secondary)" opacity={0.85} />
      <path d="M985 80 L1015 118 L1000 113 L985 124 L971 114 L956 117 Z" fill="var(--surface)" opacity={0.95} />
      <path d="M800 190 L818 206 L806 204 L800 210 L792 204 L784 206 Z" fill="var(--surface)" opacity={0.9} />
      {/* Trail, drawn in */}
      <defs>
        <mask id={`${id}-trail`} maskUnits="userSpaceOnUse">
          <path d={trail} pathLength={1} fill="none" stroke="white" strokeWidth={12} className="animate-draw" />
        </mask>
      </defs>
      <path d={trail} fill="none" stroke="var(--primary)" strokeOpacity={0.15} strokeWidth={4} strokeLinecap="round" />
      <path
        d={trail}
        fill="none"
        stroke="var(--primary)"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeDasharray="2 10"
        mask={`url(#${id}-trail)`}
      />
      {/* Summit flag */}
      <g className="animate-marker-in [animation-delay:1.6s]">
        <line x1={985} y1={84} x2={985} y2={50} stroke="var(--primary)" strokeWidth={3} strokeLinecap="round" />
        <path d="M985 50 l24 7 l-24 8 z" fill="var(--accent)" />
      </g>
      {/* Front hill */}
      <path d="M560 320 C 700 285, 820 300, 920 290 S 1100 270, 1200 280 L1200 320 Z" fill="var(--primary)" />
      <Pine x={1120} y={276} s={1.1} opacity={0.9} />
      <Pine x={1150} y={281} s={0.8} opacity={0.9} />
      <Pin x={830} y={245} delay={0.2} />
      <Pin x={880} y={190} delay={0.9} />
      <Pin x={1060} y={250} delay={1.6} />
    </>
  )
}

/* ---------- Pools: a road with shared rides ---------- */

function Car() {
  return (
    <g>
      <rect x={-22} y={-16} width={44} height={14} rx={5} fill="var(--accent)" />
      <path d="M-13 -16 L-8 -26 H8 L14 -16 Z" fill="var(--accent)" />
      <path d="M-9 -17 L-6 -23 H-1 V-17 Z M2 -17 V-23 H7 L11 -17 Z" fill="var(--surface)" />
      <circle cx={-12} cy={-2} r={5} fill="var(--foreground)" />
      <circle cx={12} cy={-2} r={5} fill="var(--foreground)" />
    </g>
  )
}

function Scooter() {
  return (
    <g>
      <circle cx={-11} cy={-3} r={4.5} fill="var(--foreground)" />
      <circle cx={11} cy={-3} r={4.5} fill="var(--foreground)" />
      <path d="M-14 -6 H6 L10 -18 H14" fill="none" stroke="var(--primary)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <rect x={-12} y={-12} width={14} height={6} rx={2} fill="var(--primary)" />
      {/* Riders */}
      <circle cx={-2} cy={-24} r={4} fill="var(--primary)" />
      <path d="M-2 -20 L-4 -12" stroke="var(--primary)" strokeWidth={3} strokeLinecap="round" />
      <circle cx={-9} cy={-22} r={3.5} fill="var(--secondary-foreground)" />
    </g>
  )
}

function RoadScene({ id, reducedMotion }: SceneProps) {
  const road = "M560 330 C 760 312, 820 250, 960 236 S 1150 214, 1260 206"
  return (
    <>
      <Sky id={id} />
      <Sun cx={880} cy={78} />
      <Clouds />
      <FarRange />
      <path d="M600 320 C 700 240, 860 220, 960 226 S 1140 190, 1200 196 L1200 320 Z" fill="var(--secondary)" opacity={0.75} />
      <Pine x={760} y={262} s={0.9} />
      <Pine x={790} y={258} s={1.1} />
      <Pine x={1080} y={208} s={0.8} />
      <Pine x={1105} y={205} s={1} />
      {/* Road and lane markings */}
      <path d={road} fill="none" stroke="var(--foreground)" strokeOpacity={0.72} strokeWidth={30} strokeLinecap="round" />
      <path
        d={road}
        fill="none"
        stroke="var(--surface)"
        strokeWidth={3}
        strokeDasharray="18 16"
        className={reducedMotion ? undefined : "animate-road"}
      />
      {/* Front meadow */}
      <path d="M520 320 C 640 300, 760 318, 900 312 S 1100 296, 1200 300 L1200 320 Z" fill="var(--primary)" />
      <Pine x={1150} y={298} s={1.2} opacity={0.95} />
      {/* Rides heading the same way */}
      {reducedMotion ? (
        <>
          <g transform="translate(900 250)"><Car /></g>
          <g transform="translate(1030 228)"><Scooter /></g>
        </>
      ) : (
        <>
          <g>
            <Car />
            <animateMotion dur="9s" repeatCount="indefinite" path={road} rotate="auto" />
          </g>
          <g>
            <Scooter />
            <animateMotion dur="9s" begin="-4.5s" repeatCount="indefinite" path={road} rotate="auto" />
          </g>
        </>
      )}
      <Pin x={1150} y={204} delay={0.5} />
    </>
  )
}

/* ---------- Hostels: cabins in the pines ---------- */

function Cabin({ x, y, s = 1, smoke = true }: { x: number; y: number; s?: number; smoke?: boolean }) {
  const w = 86 * s
  const h = 54 * s
  return (
    <g>
      {smoke &&
        [0, 1.2, 2.4].map((delay) => (
          <circle
            key={delay}
            cx={x + w * 0.72}
            cy={y - h - 22 * s}
            r={6 * s}
            fill="var(--surface)"
            className="animate-smoke"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      <rect x={x + w * 0.66} y={y - h - 26 * s} width={10 * s} height={22 * s} fill="var(--secondary-foreground)" />
      <rect x={x} y={y - h} width={w} height={h} rx={3} fill="var(--surface)" />
      <path d={`M${x - 10 * s} ${y - h + 2} L${x + w / 2} ${y - h - 36 * s} L${x + w + 10 * s} ${y - h + 2} Z`} fill="var(--primary)" />
      <rect x={x + w * 0.42} y={y - 28 * s} width={15 * s} height={28 * s} rx={2} fill="var(--primary)" opacity={0.85} />
      <rect x={x + w * 0.12} y={y - h + 14 * s} width={18 * s} height={15 * s} rx={2} fill="var(--accent)" className="animate-glow" />
      <rect x={x + w * 0.7} y={y - h + 14 * s} width={18 * s} height={15 * s} rx={2} fill="var(--accent)" className="animate-glow [animation-delay:-1.5s]" />
    </g>
  )
}

/** A board post with a little QR-like grid, like the hostel boards. */
function BoardPost({ x, y }: { x: number; y: number }) {
  const cells = [
    [0, 0], [2, 0], [3, 0], [0, 1], [1, 2], [3, 1], [0, 3], [2, 2], [3, 3], [1, 3],
  ]
  return (
    <g>
      <rect x={x - 2} y={y - 40} width={4} height={40} fill="var(--secondary-foreground)" />
      <rect x={x - 20} y={y - 72} width={40} height={36} rx={4} fill="var(--surface)" stroke="var(--primary)" strokeWidth={2} />
      {cells.map(([cx, cy]) => (
        <rect key={`${cx}-${cy}`} x={x - 13 + cx * 7} y={y - 65 + cy * 6} width={5} height={5} fill="var(--primary)" />
      ))}
    </g>
  )
}

function CabinsScene({ id }: SceneProps) {
  return (
    <>
      <Sky id={id} />
      <Sun cx={760} cy={70} />
      <Clouds />
      <FarRange />
      <path d="M620 320 C 720 250, 860 236, 980 246 S 1140 228, 1200 236 L1200 320 Z" fill="var(--secondary)" opacity={0.8} />
      <Pine x={700} y={268} s={1} />
      <Pine x={1170} y={240} s={1.1} />
      <Cabin x={880} y={262} s={1} />
      <Cabin x={1020} y={258} s={0.8} />
      <Pine x={985} y={262} s={1.2} opacity={0.9} />
      <BoardPost x={800} y={290} />
      <path d="M540 320 C 680 296, 820 312, 960 304 S 1120 292, 1200 296 L1200 320 Z" fill="var(--primary)" />
    </>
  )
}

/* ---------- One hostel: a lodge with a campfire ---------- */

function Campfire({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y - 10} r={26} fill="var(--accent)" opacity={0.18} className="animate-glow" />
      <path d={`M${x - 16} ${y} L${x + 16} ${y - 6} M${x - 16} ${y - 6} L${x + 16} ${y}`} stroke="var(--secondary-foreground)" strokeWidth={4} strokeLinecap="round" />
      <path
        d={`M${x} ${y - 4} C ${x - 12} ${y - 10}, ${x - 6} ${y - 22}, ${x} ${y - 34} C ${x + 6} ${y - 22}, ${x + 12} ${y - 10}, ${x} ${y - 4} Z`}
        fill="var(--accent)"
        className="animate-flicker"
      />
      <path
        d={`M${x} ${y - 5} C ${x - 6} ${y - 9}, ${x - 3} ${y - 16}, ${x} ${y - 22} C ${x + 3} ${y - 16}, ${x + 6} ${y - 9}, ${x} ${y - 5} Z`}
        fill="var(--warning)"
        className="animate-flicker [animation-delay:-0.4s]"
      />
    </g>
  )
}

function LodgeScene({ id }: SceneProps) {
  return (
    <>
      <Sky id={id} />
      <Sun cx={1120} cy={66} />
      <Clouds />
      <FarRange />
      <path d="M600 320 C 720 246, 880 230, 1000 240 S 1150 226, 1200 232 L1200 320 Z" fill="var(--secondary)" opacity={0.8} />
      <Pine x={760} y={262} s={1.1} />
      <Pine x={790} y={268} s={0.8} />
      <Pine x={1160} y={250} s={1.2} />
      <Cabin x={900} y={270} s={1.35} />
      <path d="M520 320 C 660 298, 820 314, 960 306 S 1120 294, 1200 298 L1200 320 Z" fill="var(--primary)" />
      <Campfire x={1110} y={300} />
      <BoardPost x={850} y={304} />
    </>
  )
}

/* ---------- Profile: the traveller's world ---------- */

function Plane() {
  return (
    <path
      d="M14 0 L-6 -5 L-12 -14 L-16 -14 L-12 -4 L-18 -3 L-21 -8 L-24 -8 L-22 0 L-24 8 L-21 8 L-18 3 L-12 4 L-16 14 L-12 14 L-6 5 Z"
      fill="var(--primary)"
    />
  )
}

function ExplorerScene({ id, reducedMotion }: SceneProps) {
  const flight = "M700 270 C 760 120, 980 20, 1180 110"
  return (
    <>
      <Sky id={id} />
      <Clouds />
      {/* Globe */}
      <g>
        <circle cx={1010} cy={210} r={118} fill="var(--secondary-subtle)" stroke="var(--secondary)" strokeWidth={3} />
        <g fill="var(--secondary)" opacity={0.8}>
          <path d="M930 160 C 960 140, 1000 150, 990 180 S 940 200, 925 185 Z" />
          <path d="M1030 130 C 1070 120, 1100 150, 1080 170 S 1040 165, 1030 150 Z" />
          <path d="M1000 230 C 1040 220, 1080 250, 1060 290 S 1000 300, 990 270 Z" />
        </g>
        <g fill="none" stroke="var(--secondary)" strokeWidth={1.5} opacity={0.7}>
          <ellipse cx={1010} cy={210} rx={50} ry={118} />
          <ellipse cx={1010} cy={210} rx={118} ry={40} />
        </g>
      </g>
      {/* Compass */}
      <g transform="translate(840 250) scale(0.85)">
        <circle r={42} fill="var(--surface)" stroke="var(--primary)" strokeWidth={3} />
        <circle r={34} fill="none" stroke="var(--secondary)" strokeWidth={1.5} strokeDasharray="3 5" />
        <g className="animate-spin-slow">
          <path d="M0 -30 L7 0 L0 30 L-7 0 Z" fill="var(--secondary)" />
          <path d="M0 -30 L7 0 L-7 0 Z" fill="var(--accent)" />
        </g>
        <circle r={4} fill="var(--primary)" />
      </g>
      {/* Flight path and plane */}
      <path d={flight} fill="none" stroke="var(--primary)" strokeOpacity={0.4} strokeWidth={2.5} strokeDasharray="3 9" strokeLinecap="round" />
      {reducedMotion ? (
        <g transform="translate(980 46) rotate(8)"><Plane /></g>
      ) : (
        <g>
          <Plane />
          <animateMotion dur="7s" repeatCount="indefinite" path={flight} rotate="auto" />
        </g>
      )}
      <Pin x={700} y={272} delay={0.3} />
      <Pin x={1180} y={112} delay={1.1} />
      {/* Ground */}
      <path d="M560 320 C 700 300, 860 318, 1000 312 S 1140 300, 1200 304 L1200 320 Z" fill="var(--primary)" />
    </>
  )
}

const scenes: Record<SceneName, (props: SceneProps) => React.ReactNode> = {
  trails: TrailsScene,
  road: RoadScene,
  cabins: CabinsScene,
  lodge: LodgeScene,
  explorer: ExplorerScene,
}

/** Fills its positioned parent with the named scene. Purely decorative. */
export function PageScene({ scene, className }: { scene: SceneName; className?: string }) {
  const id = React.useId().replace(/:/g, "")
  const reducedMotion = usePrefersReducedMotion()
  const Scene = scenes[scene]

  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMaxYMax slice"
      className={className}
    >
      <Scene id={id} reducedMotion={reducedMotion} />
    </svg>
  )
}
