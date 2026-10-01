/**
 * Inline in <head> (app/layout.tsx): marks the page for scroll reveal before
 * the first paint, and un-marks it if RevealObserver has not started in 4s.
 * A plain module, not the client component's: a "use client" file cannot hand
 * a string to a server component.
 */
export const REVEAL_BOOT = `(function(){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var h=document.documentElement;h.classList.add("reveal-ready");setTimeout(function(){if(!window.__reveal)h.classList.remove("reveal-ready")},4000)}catch(e){}})();`;
