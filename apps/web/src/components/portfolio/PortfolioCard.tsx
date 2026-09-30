import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/content/categories";
import type { PortfolioItem } from "@/lib/content/types";

/** One Portfolios card: the whole card opens the post (the title's link stretches over it). */
export function PortfolioCard({ item }: { item: PortfolioItem }) {
  // The whole card opens the post: the title's link stretches over it.
  return (
    <article id={item.slug} className="group relative flex scroll-mt-(--layout-nav-height) flex-col gap-(--space-24)">
      {/* Seeded covers keep Figma's hand crop (PortfolioItem.crop); anything an
          editor uploads covers the frame. */}
      <div className="relative aspect-[606/405] w-full overflow-hidden rounded-m bg-surface-subtle">
        {item.crop ? (
          <Image
            src={item.image.src}
            alt={item.image.alt}
            width={item.image.width}
            height={item.image.height}
            sizes="(min-width: 1024px) 606px, 100vw"
            className="absolute max-w-none transition-transform duration-500 group-hover:scale-[1.03]"
            style={{
              width: `${item.crop.width}%`,
              height: `${item.crop.height}%`,
              left: `${item.crop.left}%`,
              top: `${item.crop.top}%`,
            }}
          />
        ) : (
          <Image
            src={item.image.src}
            alt={item.image.alt}
            fill
            sizes="(min-width: 1024px) 606px, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className="flex flex-col gap-(--space-8)">
        <p className="type-body-s text-fg-subtle">
          <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time>
        </p>
        <div className="flex flex-col gap-(--space-4)">
          <h3 className="type-heading-m">
            <Link
              href={item.href}
              className="after:absolute after:inset-0 group-hover:text-accent"
            >
              {item.title}
            </Link>
          </h3>
          <p className="type-body-m text-fg-muted">{item.description}</p>
        </div>
      </div>
    </article>
  );
}
