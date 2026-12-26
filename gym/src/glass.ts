export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Safari has a real iOS switch: Apple's own glass knob, and a small tick in the finger. Other browsers ignore it. */
export const nativeSwitch = "switch" in HTMLInputElement.prototype ? { switch: "" } : null;

/**
 * Glass answers a touch at once: it lights up under the finger and gives way a little, like gel.
 * One listener for the whole page marks the touched element; styles.css does the rest.
 *   data-pressed   the finger is on it
 *   --gx, --gy     where the finger is, and with it the light
 *   --dx, --dy     how far the finger pulls it
 */
export function listenForTouch() {
  let el: HTMLElement | null = null;
  let x = 0, y = 0, since = 0;
  let box = new DOMRect();

  const light = (e: PointerEvent) => {
    el?.style.setProperty("--gx", `${e.clientX - box.left}px`);
    el?.style.setProperty("--gy", `${e.clientY - box.top}px`);
  };

  const pull = (d: number) => `${(Math.tanh(d / 90) * 7).toFixed(1)}px`;
  const release = () => {
    const was = el;
    if (!was) return;
    el = null;
    // A quick tap would be over before anyone sees the light.
    setTimeout(() => {
      if (was === el) return;
      was.removeAttribute("data-pressed");
      was.style.removeProperty("--dx");
      was.style.removeProperty("--dy");
    }, Math.max(0, 130 - (performance.now() - since)));
  };

  addEventListener("pointerdown", (e) => {
    release();
    const target = e.target as Element;
    const hit = target.closest<HTMLElement>(".lens-bar") ?? target.closest<HTMLElement>("button, .plate, .file, .switch, summary");
    if (!hit || hit.ariaDisabled === "true" || hit.querySelector("button:disabled")) return;
    box = hit.getBoundingClientRect();
    el = hit;
    [x, y, since] = [e.clientX, e.clientY, performance.now()];
    light(e);
    hit.setAttribute("data-pressed", "");
  }, { passive: true });
  addEventListener("pointermove", (e) => {
    if (!el || calm()) return;
    light(e);
    el.style.setProperty("--dx", pull(e.clientX - x));
    el.style.setProperty("--dy", pull(e.clientY - y));
  }, { passive: true });
  addEventListener("pointerup", release, { passive: true });
  addEventListener("pointercancel", release, { passive: true });

  const scrolled = () => {
    document.documentElement.toggleAttribute("data-scrolled", scrollY > 20);
    // The lights stand still while the page moves, so the shine sways along the edges.
    if (!calm()) for (const g of document.querySelectorAll<HTMLElement>(".glass")) g.style.setProperty("--light", `${(Math.sin(scrollY / 170) * 42).toFixed(1)}deg`);
  };
  addEventListener("scroll", scrolled, { passive: true });
}
