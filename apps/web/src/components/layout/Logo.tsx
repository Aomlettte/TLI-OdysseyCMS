import { IntentLink } from "@/components/ui/IntentLink";

/** Figma: Logo (mark + "odyssey" wordmark), 172×52 on desktop. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <IntentLink href="/" aria-label="Odyssey home" className={`relative block aspect-[172/52] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.svg" alt="" className="absolute top-[11.6%] left-0 h-[77%] w-[30%]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo-wordmark.svg"
        alt=""
        className="absolute top-[23.85%] left-[36.72%] h-[53.8%] w-[61.87%]"
      />
    </IntentLink>
  );
}
