import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { calm } from "./glass";
import { leaveField } from "./focus";

interface Item<T extends string> { id: T; label: string; icon?: string }
interface Props<T extends string> { kind: "tabs" | "segments"; label: string; items: Item<T>[]; value: T; onPick: (id: T) => void }

/**
 * A row of choices with one glass lens on the chosen one. The lens can be tapped to a new place or dragged along,
 * and it moves like a drop: it lifts, stretches with its speed and settles softly.
 * The lens holds a second, coloured copy of the row, so a word changes its colour exactly at the edge of the glass.
 * --p is the place of the lens, counted in cells (1.5 = between the second and the third).
 */
export function LensBar<T extends string>({ kind, label, items, value, onPick }: Props<T>) {
  const bar = useRef<HTMLElement>(null);
  const index = Math.max(0, items.findIndex((i) => i.id === value));
  const [first] = useState(index);
  const lens = useRef({ at: first, speed: 0, goal: first, held: false, frame: 0 });

  const go = (goal: number) => {
    const l = lens.current;
    l.goal = goal;
    if (l.frame) return;
    let before = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - before) / 1000, 1 / 30);
      before = now;
      const pace = l.held ? 34 : 17; // a held lens sticks to the finger
      l.speed += (pace * pace * (l.goal - l.at) - 2 * (l.held ? 0.85 : 0.7) * pace * l.speed) * t;
      l.at += l.speed * t;
      const still = calm() || (Math.abs(l.goal - l.at) < 0.002 && Math.abs(l.speed) < 0.02);
      if (still) [l.at, l.speed] = [l.goal, 0];
      bar.current?.style.setProperty("--p", l.at.toFixed(4));
      bar.current?.style.setProperty("--stretch", Math.min(Math.abs(l.speed) * 0.018, 0.2).toFixed(3));
      bar.current?.toggleAttribute("data-live", !calm() && (l.held || Math.abs(l.goal - l.at) > 0.06));
      l.frame = still ? 0 : requestAnimationFrame(step);
    };
    l.frame = requestAnimationFrame(step);
  };
  useEffect(() => { if (!lens.current.held) go(index); }, [index]);
  useEffect(() => () => cancelAnimationFrame(lens.current.frame), []);

  const place = (e: PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.min(items.length - 1, Math.max(0, ((e.clientX - box.left) / box.width) * items.length - 0.5));
  };
  const start = useRef(0);
  const down = (e: PointerEvent) => {
    if (e.button) return;
    lens.current.held = true;
    start.current = e.clientX;
    go(Math.round(place(e)));
  };
  const move = (e: PointerEvent) => {
    if (!lens.current.held) return;
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
      if (Math.abs(e.clientX - start.current) < 8) return;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    go(place(e));
  };
  const up = (e: PointerEvent) => {
    if (!lens.current.held) return;
    lens.current.held = false;
    const next = Math.round(place(e));
    go(next);
    leaveField();
    onPick(items[next].id);
  };
  const cancel = () => { lens.current.held = false; go(index); };

  const cell = (item: Item<T>) => (
    <span className="cell">{item.icon && <svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.icon} /></svg>}{item.label}</span>
  );
  const Tag = kind === "tabs" ? "nav" : "div";
  return (
    <Tag ref={bar as never} className={`lens-bar ${kind}${kind === "tabs" ? " glass" : ""}`} role={kind === "tabs" ? undefined : "group"} aria-label={label}
      style={{ "--n": items.length, "--p": first } as CSSProperties}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      {items.map((item, i) => (
        // The click is for the keyboard and VoiceOver. After a touch it only repeats the choice.
        <button key={item.id} style={{ "--i": i } as CSSProperties} onClick={() => onPick(item.id)}
          {...(kind === "tabs" ? { "aria-current": i === index ? "page" as const : undefined } : { "aria-pressed": i === index })}>
          {cell(item)}
        </button>
      ))}
      <span className="lens" aria-hidden="true"><span className="copy">{items.map((item) => <span key={item.id}>{cell(item)}</span>)}</span></span>
    </Tag>
  );
}
