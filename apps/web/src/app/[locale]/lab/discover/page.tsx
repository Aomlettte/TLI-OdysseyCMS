import { api } from "@/lab/api";
import { CardList } from "@/lab/CardList";

export const dynamic = "force-dynamic";

export default async function LabDiscover({ searchParams }: PageProps<"/[locale]/lab/discover">) {
  const { locale } = await searchParams;
  const page = await api.discover(typeof locale === "string" ? locale : undefined);

  return (
    <main>
      <h1>Discover</h1>
      {(["news", "vlog", "story", "knowledge"] as const).map((key) => (
        <section key={key}>
          <h2>
            {key} ({page[key].length})
          </h2>
          <CardList cards={page[key]} />
        </section>
      ))}

      {page.webtoon && (
        <section>
          <h2>
            Webtoon — {page.webtoon.title} <small>({page.webtoon.label})</small>
          </h2>
          {page.webtoon.tagline && <p>{page.webtoon.tagline}</p>}
          <ul>
            {page.webtoon.episodes.map((episode) => (
              <li key={episode.number}>
                <a href={episode.readUrl}>
                  ตอนที่ {episode.number} : {episode.title}
                </a>
                {episode.isNew && " · New!"}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
