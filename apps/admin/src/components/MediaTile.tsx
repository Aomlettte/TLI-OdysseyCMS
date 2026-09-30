import type { MediaItem } from "@/server/media";

/**
 * One picture in a media grid: a square frame the whole picture fits inside
 * (contain, not crop — so its real shape shows), its pixel size and
 * orientation in a corner badge, the filename under it — cut short, and
 * written out in full on hover or focus. No `title`: the browser's tooltip
 * stays put while the grid scrolls, so it ends up over another picture.
 */
export function MediaTile({ item, onClick, selected }: { item: MediaItem; onClick?: () => void; selected?: boolean }) {
  const size = item.width && item.height ? `${item.width}×${item.height}` : null;
  const shape =
    item.width && item.height
      ? item.width === item.height
        ? "1:1"
        : item.width > item.height
          ? "แนวนอน"
          : "แนวตั้ง"
      : null;
  return (
    <button
      type="button"
      className="media-tile"
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className="media-tile-frame">
        {item.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.url} alt={item.altTh ?? ""} loading="lazy" />
        ) : (
          <span className="media-tile-kind">{item.kind === "video" ? "วิดีโอ" : "ไฟล์"}</span>
        )}
        {size && (
          <span className="media-tile-size">
            {size}
            {shape && <span className="media-tile-shape"> · {shape}</span>}
          </span>
        )}
      </span>
      <span className="media-tile-name" data-full={item.filename}>
        {item.filename}
      </span>
    </button>
  );
}

/** Page numbers with ‹ › — a window of pages around the current one. */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  if (pages <= 1) return null;
  const from = Math.max(1, Math.min(page - 2, pages - 4));
  const to = Math.min(pages, from + 4);
  const nums = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return (
    <nav className="pager" aria-label="หน้า">
      <button type="button" className="pager-btn" aria-label="หน้าก่อน" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ‹
      </button>
      {from > 1 && <span className="pager-gap">…</span>}
      {nums.map((n) => (
        <button
          key={n}
          type="button"
          className="pager-btn"
          aria-current={n === page ? "page" : undefined}
          onClick={() => onPage(n)}
        >
          {n}
        </button>
      ))}
      {to < pages && <span className="pager-gap">…</span>}
      <button type="button" className="pager-btn" aria-label="หน้าถัดไป" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        ›
      </button>
    </nav>
  );
}
