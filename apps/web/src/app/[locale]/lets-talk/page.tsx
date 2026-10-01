import type { Metadata } from "next";
import Link from "next/link";
import { getContactPage } from "@/lib/content";
import { socialLinks } from "@/config/site";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "Let’s Talks!",
  description: "Connect with Us. Create What's Next.",
};

/** Figma 279:6862 — static contact page. Content: src/lib/content/contact-data.ts */
export default async function LetsTalkPage() {
  const page = await getContactPage();
  const [email, address, phone] = page.details;

  return (
    <>
      <PageHeader page="letsTalk" />

      <section className="bg-surface text-fg">
        <div className="container-page section-y flex flex-col items-center gap-[72px]">
          <h2 className="type-heading-xl max-w-[1058px] text-center text-balance">
            {page.headline.map((run, i) => (
              <span key={i} className={run.small ? "type-statement-sm" : ""}>
                {run.text}
              </span>
            ))}
          </h2>

          <div className="grid w-full gap-(--space-48) lg:grid-cols-[minmax(0,622px)_minmax(0,404px)] lg:items-start lg:justify-between">
            {/* Intro */}
            <div className="flex flex-col gap-(--space-12)">
              <h3 className="type-heading-l text-(--ds-color-odyssey-based-nebula)">{page.lead.title}</h3>
              <p className="type-body-m text-fg-muted">{page.lead.body}</p>
            </div>

            {/*
              Figma 279:8530 — two columns, 12px apart:
                Email    | Address
                Phone    | Interested in joining us?
                Get connect
            */}
            <div className="grid gap-y-(--space-24) sm:grid-cols-2 sm:gap-x-(--space-12)">
              <Detail {...email} />
              <Detail {...address} />

              <div className="flex flex-col gap-(--space-24)">
                <Detail {...phone} />
                <div className="flex flex-col gap-(--space-4)">
                  <h4 className="type-heading-s text-black">{page.social.label}</h4>
                  <ul className="flex items-center gap-(--space-24)">
                    {socialLinks.map((social) => (
                      <li key={social.label}>
                        <a
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={social.label}
                          className="grid size-6 place-items-center text-[#393c3e] transition-colors hover:text-accent"
                        >
                          <Icon name={social.icon} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-col gap-(--space-32)">
                <h4 className="type-heading-s whitespace-pre-line text-black">{page.join.label}</h4>
                <Link
                  href={page.join.cta.href}
                  className="type-heading-2xs inline-flex h-[42px] w-fit items-center gap-2.5 rounded-circle border border-accent px-4 text-accent transition-colors hover:bg-accent hover:text-accent-contrast"
                >
                  {page.join.cta.label}
                  {/* A mask, not an <img>: the SVG has its colour baked in, and the
                      arrow must follow the text through hover. */}
                  <span
                    aria-hidden
                    className="h-[15px] w-[18px] bg-current [mask:url(/icons/arrow-tail-right.svg)_center/100%_100%_no-repeat]"
                  />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function Detail({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="flex flex-col gap-(--space-4)">
      <h4 className="type-heading-s text-black">{label}</h4>
      {href ? (
        <a href={href} className="font-display text-[16px] tracking-[0.32px] text-[#989898] hover:text-accent">
          {value}
        </a>
      ) : (
        <p className="font-display text-[16px] tracking-[0.32px] text-[#989898]">{value}</p>
      )}
    </div>
  );
}
