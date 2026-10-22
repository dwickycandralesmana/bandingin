"use client";
import { useSyncExternalStore } from "react";

function getSnapshot() {
  const viewport = window.visualViewport;
  const editing = /INPUT|TEXTAREA|SELECT/.test(
    document.activeElement?.tagName ?? "",
  );
  const phone = window.matchMedia(
    "(max-width: 767px) and (pointer: coarse)",
  ).matches;
  // resizes-content can shrink both viewports equally; focus is the reliable phone fallback.
  return (
    editing &&
    (phone || (!!viewport && window.innerHeight - viewport.height > 150))
  );
}
function subscribe(callback: () => void) {
  window.visualViewport?.addEventListener("resize", callback);
  document.addEventListener("focusin", callback);
  document.addEventListener("focusout", callback);
  return () => {
    window.visualViewport?.removeEventListener("resize", callback);
    document.removeEventListener("focusin", callback);
    document.removeEventListener("focusout", callback);
  };
}
export function useMobileKeyboard() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
