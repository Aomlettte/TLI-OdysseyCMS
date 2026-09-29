import type { MouseEvent } from "react";

/**
 * Makes a whole table row open its item, while the title link stays the real
 * link (keyboard, screen readers, middle-click). A click on another control in
 * the row, or one that ends a text selection, is left alone; ⌘/Ctrl-click opens
 * a new tab, as the link would.
 */
export function rowClick(href: string, go: (href: string) => void) {
  return (event: MouseEvent<HTMLTableRowElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("a, button, input, select, textarea, label, [role=button]")) return;
    if (window.getSelection()?.toString()) return;
    if (event.metaKey || event.ctrlKey) window.open(href, "_blank", "noopener");
    else go(href);
  };
}
