import Image from "next/image";
import Link from "next/link";
import { cutCornerPolygon } from "@/lib/cut-corner";
import { formatDate, type PortfolioItem, type PortfolioPage, type PortfolioStep } from "@/lib/content";

/*
 * Portfolios page sections (Figma 591:10155). Static content —
 * see src/lib/content/portfolio-data.ts.
 */

const P = "/images/portfolios";

/**
 * OUR INNOVATION FRAMEWORK — dark band with five numbered badges joined by
 * arrows, and the step copy underneath. Below 1024px the steps stack and the
 * arrows are dropped.
 */
export function FrameworkSection({ framework }: { framework: PortfolioPage["framework"] }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#00060a] text-fg-invert">
      {/*
        Figma 623:8409 — the artwork is scaled to 153.56% x 194.47% of the band
        and rotated 180deg, so the bright wave runs across the upper half.
      */}
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden opacity-20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${P}/bg-framework.webp`}
          alt=""
          className="absolute max-w-none rotate-180"
          style={{ width: "153.56%", height: "194.47%", left: "-51.73%", top: "-90.77%" }}
        />
      </div>
      {/* Figma: the artwork fades into the band from 76% down. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0) 76.257%, #00060a 100%)" }}
      />

      <div className="container-page section-y flex flex-col gap-(--space-32)">
        <h2 className="type-heading-xl text-center">{framework.title}</h2>

        {/* Figma 623:8067: inset 56px, five 191px columns 52px apart (5*191 + 4*52 = 1163). */}
        <ul className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-5 lg:gap-x-[52px] lg:px-14">
          {framework.steps.map((step, i) => (
            <li key={step.number} className="flex flex-col gap-(--space-16)">
              <div className="flex items-center justify-between gap-(--space-16)">
                <StepBadge step={step} />
                {i < framework.steps.length - 1 && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={`${P}/step-arrow.svg`}
                    alt=""
                    aria-hidden
                    className="hidden h-[122px] w-12 shrink-0 lg:block"
                  />
                )}
              </div>
              <div className="flex flex-col">
                <h3 className="type-heading-s">{step.title}</h3>
                <p className="type-description-s">{step.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Figma 622:7894 — 122px tile. The fill is a 30%-opacity brand gradient over a
 * blurred copy of the band artwork, the 110px frame is a gradient hairline, the
 * number sits behind the icon and carries a 1px gradient stroke of its own.
 */
function StepBadge({ step }: { step: PortfolioStep }) {
  const gradientId = `step-number-${step.number}`;
  return (
    <div className="relative size-[122px] shrink-0">
      {/* Tile: translucent gradient + background blur (Figma: blur m). */}
      <div
        className="absolute inset-0 backdrop-blur-md"
        style={{
          clipPath: cutCornerPolygon("30px", "bottom-right", 12),
          backgroundImage:
            "linear-gradient(336.84deg, rgb(30 82 255 / 0.3) 63.88%, rgb(11 255 141 / 0.3) 100%)",
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${P}/badge-inner.svg`} alt="" aria-hidden className="absolute top-[6px] left-[6px] size-[110px]" />

      {/* Number — fill 08266C, 1px outside stroke fading 1E52FF -> white. */}
      <svg
        aria-hidden
        width="80"
        height="72"
        viewBox="0 0 80 72"
        className="absolute top-[62px] left-[72px] overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1e52ff" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        <text
          x="0"
          y="56"
          fill="#08266c"
          stroke={`url(#${gradientId})`}
          strokeWidth="2"
          paintOrder="stroke"
          style={{ font: "700 60px/72px var(--font-family-display)" }}
        >
          {step.number}
        </text>
      </svg>

      {/* Icon last so it reads on top of the number (Figma layer order). */}
      <div className="absolute top-[23px] left-[20px] h-[70px] w-[78px] overflow-hidden">
        <Image
          src={`${P}/framework-icons.webp`}
          alt=""
          width={1536}
          height={1024}
          sizes="452px"
          className="absolute max-w-none"
          style={{
            width: `${step.iconCrop.width}%`,
            height: `${step.iconCrop.height}%`,
            left: `${step.iconCrop.left}%`,
            top: `${step.iconCrop.top}%`,
          }}
        />
      </div>
    </div>
  );
}

/** OUR PORTFOLIOS — 606×405 covers (radius 24) in two columns. */
export function PortfolioGrid({ projects }: { projects: PortfolioPage["projects"] }) {
  return (
    <section className="bg-surface text-fg">
      <div className="container-page section-y flex flex-col gap-(--space-32)">
        <h2 className="type-heading-xl">{projects.title}</h2>
        <ul className="grid gap-x-(--space-32) gap-y-(--space-48) lg:grid-cols-2">
          {projects.items.map((item) => (
            <li key={item.slug}>
              <PortfolioCard item={item} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function PortfolioCard({ item }: { item: PortfolioItem }) {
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
