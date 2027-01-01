import { useState, type PointerEvent } from "react";
import { fmt } from "./training";

const W = 340, LEFT = 12, RIGHT = 12, TOP = 34;
/** Text at the edge must not stick out of the drawing. */
const anchor = (x: number) => (x < 66 ? "start" : x > W - 66 ? "end" : "middle");
/** Where the finger is, in units of the drawing. Tap or slide along. */
const slide = (pick: (x: number) => void) => {
  const at = (e: PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    pick(((e.clientX - box.left) / box.width) * W);
  };
  return { onPointerDown: at, onPointerMove: at };
};

interface LineProps {
  points: { date: number; value: number }[]; unit: string; label: string;
  /** the smallest range shown, so that a tiny change does not look like a big one */
  minSpan?: number;
  /** the line of text below, for the chosen point */
  note: (index: number) => string;
}
/** A curve over time: the distance between two points is the time between them. */
export function LineChart({ points, unit, label, minSpan = 0, note }: LineProps) {
  const H = 160, BOTTOM = 10;
  const [index, setIndex] = useState<number | null>(null); // null = always the newest
  const at = Math.min(index ?? points.length - 1, points.length - 1);
  const values = points.map((p) => p.value);
  const high = Math.max(...values), span = Math.max(high - Math.min(...values), minSpan);
  const low = (high + Math.min(...values) - span) / 2;
  const first = points[0].date, time = points[points.length - 1].date - first;
  const x = (i: number) => LEFT + (time > 0 ? (points[i].date - first) / time : i / Math.max(1, points.length - 1)) * (W - LEFT - RIGHT);
  const y = (v: number) => (span ? H - BOTTOM - 8 - ((v - low) / span) * (H - TOP - BOTTOM - 8) : (H + TOP - BOTTOM) / 2);
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");
  const pick = (px: number) => setIndex(points.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0));
  return (
    <>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} {...slide(pick)}>
        <line className="axis" x1={LEFT} x2={W - RIGHT} y1={H - BOTTOM} y2={H - BOTTOM} />
        <line className="axis" x1={x(at)} x2={x(at)} y1={TOP - 8} y2={H - BOTTOM} />
        <defs>
          <linearGradient id="under" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0091ff" stopOpacity=".42" /><stop offset="1" stopColor="#0091ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon className="area" points={`${LEFT},${H - BOTTOM} ${line} ${W - RIGHT},${H - BOTTOM}`} />
        <polyline points={line} />
        <circle cx={x(at)} cy={y(points[at].value)} r="6" />
        <text className="value" x={x(at)} y="18" textAnchor={anchor(x(at))}>{fmt(points[at].value)} {unit}</text>
      </svg>
      <p className="point">{note(at)}</p>
    </>
  );
}

/** One column per week or day. The chosen one is blue and shows its number. goal = a line to reach. */
export function Columns({ items, label, goal = 0 }: { items: { value: number; text: string; note: string }[]; label: string; goal?: number }) {
  const H = 150, BASE = H - 4, WIDE = 24;
  const [index, setIndex] = useState(items.length - 1);
  const slot = (W - LEFT - RIGHT) / items.length;
  const most = Math.max(goal, ...items.map((i) => i.value));
  const level = BASE - (goal / most) * (BASE - TOP);
  const middle = (i: number) => LEFT + slot * (i + 0.5);
  const column = (value: number, i: number) => {
    const tall = (value / most) * (BASE - TOP), r = Math.min(4, tall), left = middle(i) - WIDE / 2;
    return `M${left},${BASE}v${r - tall}q0,${-r} ${r},${-r}h${WIDE - 2 * r}q${r},0 ${r},${r}v${tall - r}z`;
  };
  const pick = (px: number) => setIndex(Math.max(0, Math.min(items.length - 1, Math.floor((px - LEFT) / slot))));
  return (
    <>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${items.map((i) => `${i.note} ${i.text}`).join(", ")}`} {...slide(pick)}>
        {items.map((item, i) => item.value > 0 && <path key={i} className={i === index ? "column chosen" : "column"} d={column(item.value, i)} />)}
        <line className="axis" x1={LEFT} x2={W - RIGHT} y1={BASE} y2={BASE} />
        {goal > 0 && <line className="goal" x1={LEFT} x2={W - RIGHT} y1={level} y2={level} />}
        <text className="value" x={middle(index)} y="18" textAnchor={anchor(middle(index))}>{items[index].text}</text>
      </svg>
      <p className="point">{items[index].note}</p>
    </>
  );
}

/** Names with a bar each, to compare them. */
export function Bars({ items }: { items: { name: string; value: number; text: string }[] }) {
  const most = Math.max(...items.map((i) => i.value));
  return (
    <ul className="bars">
      {items.map((i) => (
        <li key={i.name}><span>{i.name}</span> <span>{i.text}</span><i><b style={{ width: `${(i.value / most) * 100}%` }} /></i></li>
      ))}
    </ul>
  );
}
