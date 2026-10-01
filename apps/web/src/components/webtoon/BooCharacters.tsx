"use client";

import { useEffect, useRef, useState } from "react";
import type { BooCharacter } from "@/lib/content";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useT } from "@/i18n/LocaleProvider";

/**
 * Figma 834:28831 "Who's in The Boo Buddies" + 834:29917 modal_default.
 *
 * Each card is its Figma art (240×160, SVG) with a real design-system button
 * where Figma places it (16,112, primary size S). The button opens
 * the character's profile in a native <dialog> built from the DS modal tokens:
 * Esc, the ✕ and a click on the backdrop close it, and focus goes back to the
 * button that opened it.
 */
export function BooCharacters({ title, characters }: { title: string; characters: BooCharacter[] }) {
  const t = useT();
  const [open, setOpen] = useState<BooCharacter | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    close.current?.focus();
  }, [open]);

  return (
    <section className="flex flex-col gap-(--space-24)">
      <h2 className="font-display text-[36px] leading-[44px] font-bold">{title}</h2>
      <ul data-reveal-group className="grid justify-center gap-(--space-32) sm:justify-start lg:grid-cols-2">
        {characters.map((character) => (
          <li key={character.id} className="group relative isolate h-40 w-60 overflow-hidden rounded-(--ds-sizing-16) border border-(--ds-brand-secondary-sunshine-yellow-t900) bg-(--ds-brand-secondary-crystal-white)">
            {/* Vector art (240×160): sharp at any density, no optimiser. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={character.card}
              alt={character.name}
              width={240}
              height={160}
              loading="lazy"
              className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-300 ease-out group-has-[button:hover]:scale-105 group-has-[button:focus-visible]:scale-105 motion-reduce:transition-none"
            />
            <Button
              size="s"
              onClick={() => setOpen(character)}
              aria-haspopup="dialog"
              className="absolute top-28 left-4 hover:shadow-(--ds-shadow-lv2) focus-visible:shadow-(--ds-shadow-lv2)"
            >
              {t.meet(character.name)}
            </Button>
          </li>
        ))}
      </ul>

      {open && (
        <dialog
          ref={dialog}
          aria-labelledby="boo-profile-title"
          onClose={() => setOpen(null)}
          onClick={(event) => {
            if (event.target === dialog.current) dialog.current?.close();
          }}
          className="m-auto w-[min(624px,calc(100vw-40px))] max-w-none overflow-hidden rounded-(--ds-modal-modal-default-sizing-corner-radius-top-left) bg-(--ds-modal-modal-default-color-bg-color) p-0 pb-(--space-24) shadow-(--ds-shadow-lv4) backdrop:bg-(--ds-color-accent-bg-overlay) sm:pb-(--space-48)"
        >
          <div className="flex items-start gap-(--space-4) px-(--ds-modal-modal-default-sizing-padding-header-left) py-(--ds-modal-modal-default-sizing-padding-header-top)">
            <h2
              id="boo-profile-title"
              className="flex-1 font-display text-[30px] leading-[36px] font-bold text-(--ds-modal-modal-default-color-title-color)"
            >
              {t.meet(open.name)}
            </h2>
            <button
              ref={close}
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label={t.close}
              className="grid size-10 shrink-0 place-items-center rounded-(--ds-sizing-8) text-(--ds-icon-button-color-ghost-default-icon-color) transition-colors hover:bg-(--ds-icon-button-color-ghost-on-hover-bg-color)"
            >
              <Icon name="x" />
            </button>
          </div>

          {/* Figma "character detail" (686:102086): banner, then the profile. */}
          <div
            className="mx-auto flex w-[min(512px,calc(100%-16px))] flex-col items-center gap-(--space-16) overflow-hidden rounded-(--ds-sizing-16) pb-(--space-16)"
            style={{ backgroundColor: open.tint }}
          >
            {/* Vector (512×136, text outlined): sharp at any size, no optimiser. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.banner} alt="" width={512} height={136} className="h-auto w-full" />
            <dl className="flex w-[calc(100%-32px)] flex-col gap-(--space-8) px-(--space-8) sm:px-(--space-24)">
              {open.profile.map((row) => (
                <div key={row.label} className="grid grid-cols-[96px_1fr] gap-x-(--space-8) sm:grid-cols-[160px_1fr] sm:gap-x-0">
                  <dt className="font-display text-[20px] leading-[26px] sm:text-[24px] sm:leading-[28px]">{row.label} :</dt>
                  <dd className="font-display text-[20px] leading-[26px] font-medium text-(--ds-brand-primary-ocean-depths-s600) sm:text-[24px] sm:leading-[28px]">
                    <Phrases text={row.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </dialog>
      )}
    </section>
  );
}

/**
 * Thai has no spaces between words; this copy puts spaces between phrases, and
 * Figma wraps only there. The browser would otherwise split a compound
 * mid-phrase ("หลาก|หลาย"), so each phrase is kept whole and lines break at the
 * spaces — and at the designer's explicit line breaks.
 */
function Phrases({ text }: { text: string }) {
  return text.split("\n").map((line, i) => (
    <span key={i} className="block">
      {line
        .trim()
        .split(/\s+/)
        .map((phrase, j) => (
          <span key={j}>
            {j > 0 && " "}
            <span className="whitespace-nowrap">{phrase}</span>
          </span>
        ))}
    </span>
  ));
}
