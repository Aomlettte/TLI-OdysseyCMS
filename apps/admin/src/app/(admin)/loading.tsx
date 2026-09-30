/**
 * Shown the moment a menu item or row is clicked, while the next page's data
 * loads: the sidebar stays (it is the layout) and the main area shows the
 * skeleton from the design tokens (ds/components/skeleton.css) — a heading
 * and action, a toolbar, and the skeleton table: a header row and data rows,
 * each a thumbnail and lines of text. Without it the old page sat there until
 * the server answered, and a click felt ignored.
 */
export default function Loading() {
  return (
    <div className="skeleton-page" role="status" aria-label="กำลังโหลด">
      <div className="skeleton-head">
        <span className="skeleton skeleton-title" />
        <span className="skeleton skeleton-button" />
      </div>
      <div className="skeleton-toolbar">
        <span className="skeleton" />
        <span className="skeleton" />
        <span className="skeleton" />
      </div>
      <div className="skeleton-table">
        <div className="skeleton-tr header">
          <span className="skeleton skeleton-grow" />
          <span className="skeleton skeleton-w80" />
          <span className="skeleton skeleton-w80" />
          <span className="skeleton skeleton-w120" />
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton-tr">
            <span className="skeleton skeleton-thumb" />
            <span className="skeleton-lines">
              <span className="skeleton skeleton-w60" />
              <span className="skeleton skeleton-w40" />
            </span>
            <span className="skeleton skeleton-w80" />
            <span className="skeleton skeleton-w80" />
            <span className="skeleton skeleton-w120" />
          </div>
        ))}
      </div>
    </div>
  );
}
