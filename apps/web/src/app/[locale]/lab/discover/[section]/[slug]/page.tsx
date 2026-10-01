import Link from "next/link";
import { api } from "@/lab/api";
import { BlockRenderer } from "@/lab/BlockRenderer";
import { CardList } from "@/lab/CardList";

export const dynamic = "force-dynamic";

/**
 * Detail page. The BFF answers 301 when the slug is old or the section in the
 * URL is wrong, and `api` turns that into a Next redirect, so a shared link
 * from before a rename still lands on the article.
 */
export default async function LabPost({ params, searchParams }: PageProps<"/[locale]/lab/discover/[section]/[slug]">) {
  const { section, slug } = await params;
  const { locale } = await searchParams;
  const loc = typeof locale === "string" ? locale : undefined;

  const post = await api.post(slug, { section, locale: loc });
  const related = await api.related(slug, loc);

  return (
    <main>
      <p>
        <small>
          <Link href="/lab/discover">Discover</Link> ›{" "}
          <Link href={`/lab/discover/${post.section.slug}`}>{post.section.name}</Link> › {post.title}
        </small>
      </p>

      <h1>{post.title}</h1>
      <p>
        <small>
          {post.label} · {post.publishAt.slice(0, 10)} · {post.viewCount} views
          {post.author ? ` · ${post.author.name}` : ""}
        </small>
      </p>

      {post.cover && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={post.cover.url}
          alt={post.cover.alt ?? ""}
          style={{ maxWidth: "100%", height: "auto" }}
        />
      )}

      {post.videoUrl && (
        <p>
          <a href={post.videoUrl}>▶ watch the interview</a>
        </p>
      )}
      {post.preview && <p>{post.preview}</p>}

      <BlockRenderer blocks={post.body} />

      {post.gallery.length > 0 && (
        <section>
          <h2>Pictures ({post.gallery.length})</h2>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {post.gallery.map((media) => (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img key={media.id} src={media.url} alt={media.alt ?? ""} width={180} height={120} style={{ objectFit: "cover" }} />
            ))}
          </div>
        </section>
      )}

      {post.tags.length > 0 && (
        <p>
          {post.tags.map((tag) => (
            <span key={tag.slug}>#{tag.name} </span>
          ))}
        </p>
      )}

      <h2>Related</h2>
      <CardList cards={related} />
    </main>
  );
}
