import { ViewTransition } from "react";

/**
 * Page transitions. A template, unlike the layout, mounts afresh on every
 * navigation, so this ViewTransition sees the old page leave and the new one
 * arrive; the header and footer live in the layout and stay put.
 *
 *   exit    the old page fades out fast, so it never competes with the new one
 *   enter   the new page rises a few pixels and comes into focus
 *   update  inside one page — a loading skeleton giving way to the content —
 *           a soft crossfade instead of a pop
 *
 * The motion is CSS (globals.css, "View transitions"); a browser without the
 * View Transitions API simply navigates as before, and reduced motion turns
 * it all off.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="vt-page-enter" exit="vt-page-exit" update="vt-page-update" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
