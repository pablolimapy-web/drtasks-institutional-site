// Shared by the institutional shell and real browser controls. No DOM work at import time.
export const SITE20_MOBILE_HEADER = "(max-width: 1280px)";

export function createScrollLock(style: Pick<CSSStyleDeclaration, "overflow">) {
  let count = 0, previous = "";
  return () => {
    if (count++ === 0) { previous = style.overflow; style.overflow = "hidden"; }
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (--count === 0) style.overflow = previous;
    };
  };
}
let lock: ReturnType<typeof createScrollLock> | undefined;
export function lockPageScroll() {
  lock ??= createScrollLock(document.body.style);
  return lock();
}

const focusable = 'a[href],button,input,select,textarea,summary,audio[controls],video[controls],[tabindex],[contenteditable="true"]';
export function tabStops(...regions: HTMLElement[]): HTMLElement[] {
  return regions.flatMap(region => Array.from(region.querySelectorAll<HTMLElement>(focusable)))
    .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && !el.closest("[hidden],[inert]") &&
      el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden");
}

// Exclude only branches outside the two allowed mobile navigation regions.
// Keep pre-existing inert elements intact, including when a late launcher mounts.
export function isolateNavigation(regions: HTMLElement[]) {
  const changed = new Set<HTMLElement>();
  function visit(parent: HTMLElement) {
    for (const child of Array.from(parent.children)) {
      if (!(child instanceof HTMLElement) || regions.includes(child)) continue;
      if (regions.some(region => child.contains(region))) visit(child);
      else if (!child.inert) { child.inert = true; changed.add(child); }
    }
  }
  const update = () => visit(document.body);
  update();
  const observer = new MutationObserver(update);
  observer.observe(document.body, {childList:true,subtree:true});
  return () => { observer.disconnect(); changed.forEach(el => {el.inert = false;}); };
}

export function initialRevealState(top:number, viewportHeight:number): "pending"|"visible" {
  // Above-the-fold content must not disappear as hydration starts.
  return top >= viewportHeight ? "pending" : "visible";
}
