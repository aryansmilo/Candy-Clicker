import { useEffect, useRef } from "react";
import { type Game, t } from "./state";
export const candy = "./assets/candy.png";
const shapes = [
  "M8 19L3 12V9H5L8 12V2H10V9H11V6H13V9H14V7H16V10H18V15L15 19Z",
  "M2 19V15H4V12H2V7H3V4H6V2H14V4H17V7H18V12H16V15H18V19ZM5 7V11H8V7ZM12 7V11H15V7Z",
  "M1 19V16H3L1 12V9H3V7H7V8H9L11 10L16 1L18 2L13 12H16V14H18V17H19V19ZM4 10V12H6V10Z",
  "M1 18L4 10L9 7L12 12L16 10L19 18ZM5 6L10 2L17 4L12 5L6 15L4 13L10 5Z",
  "M3 18V3H17V18H14V10H6V18ZM7 6H13V8H7Z",
  "M1 7L10 1L19 7V8H1ZM3 9H6V16H3ZM9 9H11V16H9ZM14 9H17V16H14ZM1 17H19V19H1Z",
  "M3 18V12L7 8V5H5V2H15V5H13V8L17 12V18Z",
  "M6 2H14V4H12V9L18 16V18H2V16L8 9V4H6Z",
  "M1 12H19L15 18H5ZM9 2V11H2ZM11 3L17 10H11Z",
  "M2 18V8L7 11V8L12 11V2H16L18 18Z",
  "M3 18L7 3H13L17 18H14L10 6L6 18ZM7 11H13V16H7Z",
  "M6 1H14V4L19 8V14L14 19H6L1 14V8L6 4ZM9 6V12H15V10H11V6Z",
  "M7 1H13V4L17 3L19 9L16 11L18 15L13 18L10 15L7 18L2 15L4 11L1 9L3 3L7 4ZM7 8V13H13V8Z",
  "M5 6L9 2H11L15 6H18V9H20L16 16H5L1 9H5Z",
  "M1 7L10 1L19 7H16V12H18V18H2V12H4V7ZM6 7V12H14V7Z",
  "M2 2H18V18H2ZM5 5V15H8V5ZM11 5V15H14V5Z",
  "M2 17V3H9L10 5L11 3H18V17H12L10 19L8 17Z",
  "M2 15V10L5 7H7L9 3H14L16 9H19V15L16 18H5Z",
  "M3 18V8H1V5L6 3L10 6L14 1L19 5V8H17V18Z",
  "M1 17L3 5L8 10L10 2L13 10L19 5L17 17Z",
  "M2 2H15L18 5V18H2ZM6 3V8H14V3ZM5 12V17H15V12Z",
  "M4 2H16V9L12 13L15 19L10 16L5 19L8 13L4 9Z",
];
export function Icon({
  i,
  size = 44,
  tier = 0,
}: {
  i: number;
  size?: number;
  tier?: number;
}) {
  const fill =
    i === 0 && !tier
      ? "#fff6ff"
      : i === 20
        ? "#ffc087"
        : "hsl(" + ((i * 57 + tier * 47 + 175) % 360) + " 90% 72%)";
  return (
    <svg
      aria-hidden="true"
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
    >
      <g transform={i === 0 && size > 40 ? "rotate(23 10 10)" : ""}>
        <path
          d={shapes[i % shapes.length]}
          fillRule="evenodd"
          stroke="#20091e"
          strokeWidth="1.6"
          paintOrder="stroke"
          fill={fill}
        />
        {i > 0 && (
          <path fill="#fff" opacity=".75" d="M6 11h2V9h1v3H6zM11 13h3v1h-3z" />
        )}
      </g>
      {tier > 0 && (
        <text
          x="19"
          y="19"
          textAnchor="end"
          fontSize="7"
          stroke="#220923"
          strokeWidth="1.5"
          paintOrder="stroke"
          fill="white"
        >
          {tier}
        </text>
      )}
    </svg>
  );
}
export function texture(host: HTMLElement) {
  const c = document.createElement("canvas");
  c.width = c.height = 180;
  const ctx = c.getContext("2d")!;
  const pixels = ctx.createImageData(180, 180);
  for (let i = 0; i < 180 * 180; i++) {
    const x = i % 180,
      y = Math.floor(i / 180);
    const value =
      Math.random() * 96 +
      79 +
      16 * Math.cos(((x + y) * Math.PI) / 5) +
      13 * Math.cos(((x - y) * Math.PI) / 3);
    pixels.data.set([value, value, value, 255], i * 4);
  }
  ctx.putImageData(pixels, 0, 0);
  host.style.setProperty("--texture", "url(" + c.toDataURL() + ")");
}
export function Frost({ quality }: { quality: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext("2d")!;
    function paint() {
      const w = (canvas.width = canvas.clientWidth),
        h = (canvas.height = canvas.clientHeight);
      let seed = 473567;
      function rand() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      }
      c.strokeStyle = "#ffceff";
      c.fillStyle = "#ffc8ff";
      c.shadowColor = "#ee73f5";
      for (let i = 0; i < (w * h) / (quality ? 65 : 170); i++) {
        const x = rand() * w,
          y = rand() * h;
        c.globalAlpha = rand() ** 3 * 0.36;
        c.shadowBlur = 0;
        c.fillRect(x, y, rand() * 2, rand() * 2);
      }
      for (let i = 0; i < (w * h) / (quality ? 1010 : 1850); i++) {
        const x = rand() * w,
          y = rand() * h,
          r = rand() ** 1.8 * 16 + 2.6;
        c.save();
        c.translate(x, y);
        c.rotate(rand() * 6);
        c.globalAlpha =
          (0.2 + rand() * 0.73) *
          (0.44 + 0.56 * Math.sin((Math.PI * y) / h) ** 0.5);
        c.lineWidth = r * 0.063 + 0.25;
        c.shadowBlur = r * 0.21;
        c.beginPath();
        const kind = rand(),
          n = kind < 0.65 ? 6 : 8;
        for (let a = 0; a < n; a++) {
          c.rotate((Math.PI * 2) / n);
          if (kind > 0.7) {
            for (const [u, v, s] of [
              [0.24, 0, 0.075],
              [0.55, 0, 0.1],
              [0.76, 0.15, 0.075],
              [0.76, -0.15, 0.075],
              [0.97, 0, 0.05],
            ]) {
              c.moveTo((u + s) * r, v * r);
              c.arc(u * r, v * r, r * s, 0, Math.PI * 2);
            }
            continue;
          }
          c.moveTo(0, 0);
          c.lineTo(r, 0);
          for (let k = 1; k <= 3; k++)
            for (const sign of [-1, 1]) {
              c.moveTo(r * k * 0.22, 0);
              c.lineTo(r * (k * 0.22 + 0.15), sign * r * 0.18);
            }
          c.moveTo(0.22 * r, 0);
          c.lineTo(0.3 * r, r * 0.21);
          c.lineTo(0.45 * r, 0);
        }
        c.stroke();
        c.restore();
      }
    }
    const obs = new ResizeObserver(paint);
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [quality]);
  return <canvas className="frost" ref={ref} />;
}
let context: AudioContext | undefined;
export function pop(g: Game) {
  if (g.settings.mute || !window.AudioContext) return;
  const ctx = (context ??= new AudioContext());
  if (ctx.state === "suspended") void ctx.resume();
  const o = ctx.createOscillator(),
    a = ctx.createGain(),
    now = ctx.currentTime;
  o.frequency.value = g.settings.alternate ? 960 : 520;
  o.frequency.exponentialRampToValueAtTime(160, now + 0.095);
  a.gain.value = 0.004 * g.settings.volume;
  a.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  o.connect(a).connect(ctx.destination);
  o.start();
  o.stop(now + 0.12);
}
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  birth: number;
  label: string;
  color: string;
};
const pool: Spark[] = [],
  active: Spark[] = [];
let frame = 0;
export function burst(g: Game, x: number, y: number, label: string) {
  const canvas = document.querySelector<HTMLCanvasElement>(
    "#candy-clicker-game #sparks",
  )!;
  if (
    !canvas ||
    g.settings.reduced ||
    matchMedia("(prefers-reduced-motion:reduce)").matches
  )
    return;
  const c = canvas.getContext("2d")!;
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  for (let i = 0; i <= (g.settings.particles ? 12 : 0); i++) {
    if (!i && !g.settings.numbers) continue;
    const a = Math.random() * 6.28,
      v = 30 + Math.random() * 100;
    const p = pool.pop() ?? ({} as Spark);
    Object.assign(p, {
      x,
      y,
      vx: i ? Math.cos(a) * v : 0,
      vy: i ? Math.sin(a) * v - 50 : -115,
      birth: performance.now(),
      label: i ? "" : label,
      color: i % 2 ? "#ffd579" : "#fff1fc",
    });
    if (active.length >= 160) pool.push(active.shift()!);
    active.push(p);
  }
  function draw(now: number) {
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.font = "600 25px " + getComputedStyle(canvas).fontFamily;
    c.textAlign = "center";
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i],
        s = Math.max(0, (now - p.birth) / 1000);
      if (s > 0.8) {
        pool.push(...active.splice(i, 1));
        continue;
      }
      c.globalAlpha = 1 - s / 0.8;
      c.fillStyle = p.color;
      const x = p.x + s * p.vx,
        y = p.y + s * p.vy;
      if (p.label) {
        c.lineWidth = 3;
        c.strokeStyle = "#320532";
        c.strokeText(p.label, x, y - 12);
        c.fillText(p.label, x, y - 12);
      } else {
        c.fillRect(x - 1, y - 4, 2, 8);
        c.fillRect(x - 4, y - 1, 8, 2);
      }
    }
    frame = active.length ? requestAnimationFrame(draw) : 0;
  }
  if (!frame) frame = requestAnimationFrame(draw);
}

export function Portrait({ g }: { g: Game }) {
  const [face, coat, hat] = g.portrait;
  return (
    <svg
      aria-label={t(g, "Candy maker", "Confitero")}
      viewBox="0 0 100 110"
      width="100"
      role="img"
    >
      <path
        d="M15 106Q15 62 50 62T85 106Z"
        fill={"hsl(" + coat * 58 + " 75% 60%)"}
      />
      <circle
        cx="50"
        cy="49"
        r="29"
        fill={
          ["#f6bf83", "#b97859", "#f1d7b4", "#834637", "#e29170", "#d6a587"][
            face
          ]
        }
      />
      <path
        d="M39 47v4m22-4v4M45 62q5 5 10 0"
        stroke="#30152f"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M20 32Q5 5 32 13Q43 -9 60 12Q95 1 80 32Z" fill="#fff4fb" />
      <g transform={"translate(" + ((hat % 3) * 15 + 21) + " 9) scale(.78)"}>
        <path
          fill={
            ["#ffd974", "#f9a3cc", "#a26aed", "#60cf9a", "#8abafa", "#ff8354"][
              hat
            ]
          }
          stroke="#531638"
          strokeWidth="2"
          fillRule="evenodd"
          d={shapes[[19, 6, 13, 2, 8, 11][hat]]}
        />
      </g>
    </svg>
  );
}
