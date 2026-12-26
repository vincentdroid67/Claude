import type { ReactNode } from "react";

/** Top of every screen: a large title that shrinks into the bar while scrolling. The bar keeps "children" in sight. */
export function Bar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <>
      <div className="bar"><span aria-hidden="true">{title}</span>{children}</div>
      <h1 tabIndex={-1} className={children ? "beside" : undefined}>{title}</h1>
    </>
  );
}
