"use client";

import { IntentLink } from "@/components/ui/IntentLink";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { employeeLink, mainNav } from "@/config/site";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Logo } from "./Logo";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Figma: Navigation — sticky white bar, 80px desktop. */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 isolate">
      {/* Bar + blur live in a child: a transform/backdrop-filter on <header>
          itself would become the containing block for the fixed mobile menu. */}
      <Reveal from="top" className="relative">
        <div aria-hidden className="absolute inset-0 -z-10 bg-nav backdrop-blur-md" />
        <div className="container-page flex h-(--layout-nav-height) items-center justify-between gap-6">
          <Logo className="h-10 lg:h-13" />

          <nav aria-label="Main" className="hidden xl:block">
            {/* Design system nav_menu_group / nav_menu_item. The current page
                carries the item's icon_left (the star) in the item's icon
                colour, which is the same token family as its text. */}
            <ul className="flex items-center gap-(--ds-nav-menu-group-menu-gap-horizontal)">
              {mainNav.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <IntentLink
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className="group type-label-m flex min-h-(--ds-nav-menu-item-sizing-min-height) items-center gap-(--ds-nav-menu-item-sizing-gap-vertical) rounded-(--ds-nav-menu-item-sizing-corner-radius-top-left) bg-(--ds-nav-menu-item-color-default-bg-color) px-(--ds-nav-menu-item-sizing-padding-left) py-(--ds-nav-menu-item-sizing-padding-top) whitespace-nowrap text-(--ds-nav-menu-item-color-default-text-color) transition-colors hover:bg-(--ds-nav-menu-item-color-default-bg-color-hover) hover:text-(--ds-nav-menu-item-color-default-text-color-hover)"
                    >
                      {active && (
                        <Icon
                          name="sparkle"
                          size="var(--ds-nav-menu-item-sizing-icon-size)"
                          className="text-(--ds-nav-menu-item-color-default-icon-color) group-hover:text-(--ds-nav-menu-item-color-default-icon-color-hover)"
                        />
                      )}
                      {item.label}
                    </IntentLink>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-(--space-8)">
            <div className="hidden items-center gap-(--space-8) sm:flex">
              {/* Figma nav_button_group: secondary + primary, size L. */}
              <ButtonLink href="/" variant="outline" size="l" aria-label="Language: English">
                EN
              </ButtonLink>
              <ButtonLink href={employeeLink.href} size="l" arrow>
                {employeeLink.label}
              </ButtonLink>
            </div>
            <button
              type="button"
              className="relative grid size-10 place-items-center xl:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              <span
                aria-hidden
                className={`absolute h-0.5 w-6 rounded-circle bg-fg-strong transition-transform duration-300 ${open ? "rotate-45" : "-translate-y-1.75"}`}
              />
              <span
                aria-hidden
                className={`absolute h-0.5 w-6 rounded-circle bg-fg-strong transition-opacity duration-200 ${open ? "opacity-0" : ""}`}
              />
              <span
                aria-hidden
                className={`absolute h-0.5 w-6 rounded-circle bg-fg-strong transition-transform duration-300 ${open ? "-rotate-45" : "translate-y-1.75"}`}
              />
            </button>
          </div>
        </div>
      </Reveal>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        hidden={!open}
        className="fixed inset-x-0 top-(--layout-nav-height) bottom-0 overflow-y-auto bg-surface xl:hidden"
      >
        <nav aria-label="Mobile" className="container-page flex flex-col gap-2 py-6">
          {mainNav.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <IntentLink
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className="type-heading-m flex items-center gap-3 border-b border-black/5 py-4 text-(--ds-nav-menu-item-color-default-text-color)"
              >
                {active && (
                  <Icon name="sparkle" className="text-(--ds-nav-menu-item-color-default-icon-color)" />
                )}
                {item.label}
              </IntentLink>
            );
          })}
          <div className="mt-6 flex gap-(--space-8) sm:hidden">
            <ButtonLink href="/" variant="outline" size="l" onClick={() => setOpen(false)}>
              EN
            </ButtonLink>
            <ButtonLink href={employeeLink.href} size="l" arrow onClick={() => setOpen(false)}>
              {employeeLink.label}
            </ButtonLink>
          </div>
        </nav>
      </div>
    </header>
  );
}
