import { footer, socialLinks } from "@/config/site";
import { Icon } from "@/components/ui/Icon";
import { dictionary, type Locale } from "@/i18n";

/**
 * Figma: Footer (601:15265) — socials, copyright/address, back-to-top, on the
 * design system: icons in color/neutral/icon/secondary, the back-to-top an
 * icon_button (ghost, invert, size L).
 */
export function SiteFooter({ locale }: { locale: Locale }) {
  const t = dictionary(locale);
  return (
    <footer className="bg-surface-inverse text-fg-invert">
      <div className="container-page grid grid-cols-1 items-start gap-6 py-(--space-24) md:grid-cols-[1fr_auto_1fr]">
        <ul className="flex items-center justify-center gap-(--space-16) md:justify-start">
          {socialLinks.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="block size-6 text-(--ds-color-neutral-icon-secondary) transition-colors hover:text-(--ds-color-neutral-icon-invert)"
              >
                <Icon name={s.icon} className="size-full" size="100%" />
              </a>
            </li>
          ))}
        </ul>

        <div className="flex max-w-[576px] flex-col items-center gap-1 text-center">
          <p className="font-body text-(length:--body-s-size) leading-[1.4] font-semibold">{footer.copyright}</p>
          <p className="type-body-xs">
            {t.footerOwnerPrefix}{" "}
            <a
              href={footer.ownerHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-(--ds-brand-primary-skyline-blue-000) underline"
            >
              {t.footerOwner}
            </a>
            <br />
            {t.footerAddress}
          </p>
        </div>

        <div className="flex justify-center md:justify-end">
          <a
            href="#top"
            aria-label="Back to top"
            className="grid size-(--ds-icon-button-sizing-size-l-min-width) place-items-center rounded-(--ds-icon-button-sizing-corner-radius-top-left) bg-(--ds-icon-button-color-ghost-default-bg-color-invert) text-(--ds-icon-button-color-ghost-default-icon-color-invert) transition-colors hover:bg-(--ds-icon-button-color-ghost-on-hover-bg-color-invert) hover:text-(--ds-icon-button-color-ghost-on-hover-icon-color-invert) [--focus-ring:var(--ds-focus-ring-color-invert)]"
          >
            <Icon name="arrow-circle-up" size="var(--ds-icon-button-sizing-icon-size-l)" />
          </a>
        </div>
      </div>
    </footer>
  );
}
