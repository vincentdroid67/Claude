// Tiny helpers for building the interface without a framework.

import { language } from '../i18n';

type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, string | number | boolean | null | undefined | EventListener | Partial<CSSStyleDeclaration>>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') {
      el.addEventListener(k.slice(2), v as EventListener);
    } else if (k === 'style' && typeof v === 'object') {
      Object.assign(el.style, v);
    } else if (k === 'html') {
      el.innerHTML = String(v);
    } else if (v === true) {
      el.setAttribute(k, '');
    } else {
      el.setAttribute(k, String(v));
    }
  }
  append(el, ...children);
  return el;
}

export function append(el: Element, ...children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function clear(el: Element): void {
  while (el.firstChild) el.firstChild.remove();
}

export function euro(n: number): string {
  return language() === 'en' ? `€${n}` : `${n} €`;
}

/** A button that works well with fingers: reacts on tap, not on scroll. */
export function button(label: Child | Child[], onTap: () => void, attrs: Attrs = {}): HTMLButtonElement {
  const kids = Array.isArray(label) ? label : [label];
  const b = h('button', { type: 'button', ...attrs }, ...kids);
  b.addEventListener('click', (e) => {
    e.preventDefault();
    onTap();
  });
  return b;
}

/** Scrolls a row just far enough to show the chosen thing completely. */
export function reveal(el: HTMLElement | null): void {
  const row = el?.parentElement;
  if (!el || !row) return;
  const box = row.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  if (b.left < box.left) row.scrollLeft += b.left - box.left - 12;
  else if (b.right > box.right) row.scrollLeft += b.right - box.right + 12;
}

export function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export const reducedMotion = (): boolean => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};
