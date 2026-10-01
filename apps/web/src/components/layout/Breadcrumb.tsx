import { IntentLink } from "@/components/ui/IntentLink";
import { Icon } from "@/components/ui/Icon";

export type Crumb = { label: string; href?: string };

/**
 * Figma breadcrumb (834:28670) — label_s 20/22 links in breadcrumb blue, a
 * 16px caret between them, and the current page in the medium weight.
 */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center">
        {items.map((item, i) => {
          const current = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center">
              {i > 0 && (
                <Icon name="caret-right" size={16} className="mx-(--space-8) text-breadcrumb-separator" />
              )}
              {current || !item.href ? (
                <span aria-current="page" className="type-label-s leading-[22px] font-medium text-breadcrumb-active">
                  {item.label}
                </span>
              ) : (
                <IntentLink
                  href={item.href}
                  className="type-label-s leading-[22px] text-breadcrumb transition-colors hover:text-breadcrumb-hover active:text-breadcrumb-active"
                >
                  {item.label}
                </IntentLink>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
