/**
 * Reference-counted body scroll lock so nested modals / menu transitions
 * do not leave document.body stuck with overflow:hidden.
 */
let lockCount = 0;

export function lockBodyScroll() {
  lockCount += 1;
  if (lockCount === 1) {
    document.body.style.overflow = "hidden";
  }
}

export function unlockBodyScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.body.style.overflow = "";
    document.body.style.removeProperty("overflow");
  }
}

/** Dev / recovery: reset if a component failed to unlock (avoid using in normal flows). */
export function resetBodyScrollLock() {
  lockCount = 0;
  document.body.style.overflow = "";
  document.body.style.removeProperty("overflow");
}
