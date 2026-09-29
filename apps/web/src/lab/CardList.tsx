import Link from "next/link";
import type { Card } from "@odyssey/contract";

/** Bare list of cards — enough to see what the API returned, nothing more. */
export function CardList({ cards }: { cards: Card[] }) {
  if (cards.length === 0) return <p>(no cards)</p>;
  return (
    <ul style={{ display: "grid", gap: "1rem", listStyle: "none", padding: 0 }}>
      {cards.map((card) => (
        <li key={`${card.kind}-${card.slug}`} style={{ display: "flex", gap: "1rem" }}>
          {card.cover && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={card.cover.url} alt={card.cover.alt ?? ""} width={120} height={80} style={{ objectFit: "cover" }} />
          )}
          <div>
            <small>
              {card.label} · {card.publishAt.slice(0, 10)} · {card.format}
              {card.isNew && " · NEW"}
              {card.likeCount !== null && ` · ♡ ${card.likeCount}`}
              {card.hasPlayIcon && " · ▶"}
            </small>
            <div>
              {card.href.startsWith("http") ? (
                <a href={card.href}>{card.title}</a>
              ) : (
                <Link href={`/lab${card.href}`}>{card.title}</Link>
              )}
            </div>
            {card.interviewee && (
              <small>
                {card.interviewee.name}
                {card.interviewee.title ? ` (${card.interviewee.title})` : ""}
              </small>
            )}
            {card.preview && <p style={{ margin: "0.25rem 0", color: "#555" }}>{card.preview}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
