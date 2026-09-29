import type { Block, InlineNode, LeafBlock, MediaRef } from "@odyssey/contract";

/**
 * Renders every block type in the contract, in plain HTML.
 *
 * This is the proof that the stored body survives the round trip: whatever an
 * editor builds, it arrives here as data with its pictures already resolved.
 * The designed site will style these same cases — the switch below is the list
 * it has to cover.
 */

function Inline({ nodes }: { nodes: InlineNode[] }) {
  return (
    <>
      {nodes.map((node, i) => {
        // A run of text, or a link wrapping more runs.
        if (!("text" in node)) {
          return (
            <a key={i} href={node.href}>
              <Inline nodes={node.children} />
            </a>
          );
        }
        let content: React.ReactNode = node.text;
        if (node.bold) content = <strong>{content}</strong>;
        if (node.italic) content = <em>{content}</em>;
        if (node.underline) content = <u>{content}</u>;
        return <span key={i}>{content}</span>;
      })}
    </>
  );
}

function Picture({ media, caption }: { media: MediaRef; caption?: string }) {
  return (
    <figure style={{ margin: "1rem 0" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={media.url}
        alt={media.alt ?? ""}
        width={media.width ?? undefined}
        height={media.height ?? undefined}
        style={{ maxWidth: "100%", height: "auto" }}
      />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function Leaf({ block }: { block: LeafBlock }) {
  switch (block.type) {
    case "heading": {
      const Tag = `h${Math.min(block.level + 1, 6)}` as "h2";
      return (
        <Tag>
          <Inline nodes={block.children} />
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p>
          <Inline nodes={block.children} />
        </p>
      );
    case "list":
      return block.style === "ordered" ? (
        <ol>
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline nodes={item} />
            </li>
          ))}
        </ol>
      ) : (
        <ul>
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline nodes={item} />
            </li>
          ))}
        </ul>
      );
    case "image":
      return <Picture media={block.media} caption={block.caption} />;
    case "image_row":
      return (
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {block.media.map((media) => (
            <Picture key={media.id} media={media} />
          ))}
        </div>
      );
    case "quote":
      return (
        <blockquote>
          <Inline nodes={block.children} />
          {block.cite && <cite> — {block.cite}</cite>}
        </blockquote>
      );
    case "embed":
      return (
        <p>
          <a href={block.url}>
            [{block.provider}] {block.url}
          </a>
        </p>
      );
    case "divider":
      return <hr />;
  }
}

export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) =>
        block.type === "section" ? (
          <section key={i} style={{ border: "1px solid #ddd", padding: "0.5rem 1rem", margin: "1rem 0" }}>
            {block.title && <h3>{block.title}</h3>}
            {block.blocks.map((inner, j) => (
              <Leaf key={j} block={inner} />
            ))}
          </section>
        ) : (
          <Leaf key={i} block={block} />
        ),
      )}
    </>
  );
}
