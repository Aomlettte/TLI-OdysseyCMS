import Image from "next/image";
import type { Block, InlineNode, LeafBlock, MediaRef } from "@odyssey/contract";

/**
 * The stored article body, rendered.
 *
 * Every case in `body-blocks.schema.json` has to appear here, because an editor
 * can reach all of them. Pictures arrive as `MediaRef` with their URL already
 * built, so nothing here knows about storage keys — and nothing stored is HTML,
 * which is why formatting comes through as marks on runs of text.
 */

function Inline({ nodes }: { nodes: InlineNode[] }) {
  return (
    <>
      {nodes.map((node, index) => {
        if (!("text" in node)) {
          return (
            <a key={index} href={node.href} className="text-link underline underline-offset-2 hover:text-link-hover active:text-link-press">
              <Inline nodes={node.children} />
            </a>
          );
        }
        let content: React.ReactNode = node.text;
        if (node.bold) content = <strong className="font-semibold">{content}</strong>;
        if (node.italic) content = <em>{content}</em>;
        if (node.underline) content = <u>{content}</u>;
        return <span key={index}>{content}</span>;
      })}
    </>
  );
}

const HEADING_CLASS: Record<number, string> = {
  1: "type-heading-xl",
  2: "type-heading-l",
  3: "type-heading-m",
  4: "type-heading-s",
};

/** `content` stays in the text column; `wide` and `full` break out of it. */
const WIDTH_CLASS: Record<string, string> = {
  content: "",
  wide: "lg:-mx-(--space-48)",
  full: "lg:-mx-(--space-48) xl:-mx-(--space-72)",
};

function Picture({
  media,
  caption,
  width = "content",
  priority = false,
}: {
  media: MediaRef;
  caption?: string;
  width?: string;
  priority?: boolean;
}) {
  return (
    <figure className={`flex flex-col gap-(--space-8) ${WIDTH_CLASS[width] ?? ""}`}>
      <Image
        src={media.url}
        alt={media.alt ?? ""}
        width={media.width ?? 1200}
        height={media.height ?? 800}
        priority={priority}
        sizes="(min-width: 960px) 960px, 100vw"
        className="h-auto w-full rounded-m object-cover"
      />
      {caption && <figcaption className="type-body-s text-fg-subtle">{caption}</figcaption>}
    </figure>
  );
}

function Leaf({ block }: { block: LeafBlock }) {
  switch (block.type) {
    case "heading": {
      // The article title is `post.title`; body headings start below it.
      const Tag = `h${Math.min(block.level + 1, 6)}` as "h2";
      return (
        <Tag className={`${HEADING_CLASS[block.level] ?? "type-heading-m"} text-fg`}>
          <Inline nodes={block.children} />
        </Tag>
      );
    }

    case "paragraph":
      return (
        <p className="type-body-l whitespace-pre-line text-fg-muted">
          <Inline nodes={block.children} />
        </p>
      );

    case "list": {
      const List = block.style === "ordered" ? "ol" : "ul";
      return (
        <List
          className={`type-body-l flex flex-col gap-(--space-8) pl-(--space-24) text-fg-muted ${
            block.style === "ordered" ? "list-decimal" : "list-disc"
          }`}
        >
          {block.items.map((item, index) => (
            <li key={index}>
              <Inline nodes={item} />
            </li>
          ))}
        </List>
      );
    }

    case "image":
      return <Picture media={block.media} caption={block.caption} width={block.width ?? "content"} />;

    case "image_row":
      return (
        <div
          className="grid gap-(--space-16)"
          style={{ gridTemplateColumns: `repeat(${block.media.length}, minmax(0, 1fr))` }}
        >
          {block.media.map((media) => (
            <Picture key={media.id} media={media} />
          ))}
        </div>
      );

    case "quote":
      return (
        <blockquote className="border-l-4 border-accent pl-(--space-24)">
          <p className="type-heading-s text-fg">
            <Inline nodes={block.children} />
          </p>
          {block.cite && <cite className="type-body-s not-italic text-fg-subtle">— {block.cite}</cite>}
        </blockquote>
      );

    case "embed":
      // Providers are a closed list in the schema, so this cannot frame anything
      // an editor was not offered.
      return (
        <div className="aspect-video w-full overflow-hidden rounded-m bg-surface-subtle">
          <iframe
            src={embedSrc(block.provider, block.url)}
            title={`${block.provider} embed`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      );

    case "divider":
      return <hr className="border-fg-subtle/20" />;
  }
}

/** Turn a watch URL into the provider's embed URL; leave anything else alone. */
function embedSrc(provider: string, url: string): string {
  if (provider === "youtube") {
    const id = /[?&]v=([^&]+)/.exec(url)?.[1] ?? url.split("/").pop();
    return id ? `https://www.youtube.com/embed/${id}` : url;
  }
  if (provider === "vimeo") {
    const id = url.split("/").pop();
    return id ? `https://player.vimeo.com/video/${id}` : url;
  }
  return url;
}

const SECTION_CLASS: Record<string, string> = {
  default: "",
  highlight: "rounded-l bg-surface-subtle p-(--space-32)",
  muted: "rounded-l border border-fg-subtle/15 p-(--space-32)",
};

export function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-(--space-24)">
      {blocks.map((block, index) =>
        block.type === "section" ? (
          <section
            key={index}
            className={`flex flex-col gap-(--space-24) ${SECTION_CLASS[block.variant ?? "default"] ?? ""}`}
          >
            {block.title && <h2 className="type-heading-l text-fg">{block.title}</h2>}
            {block.blocks.map((inner, innerIndex) => (
              <Leaf key={innerIndex} block={inner} />
            ))}
          </section>
        ) : (
          <Leaf key={index} block={block} />
        ),
      )}
    </div>
  );
}
