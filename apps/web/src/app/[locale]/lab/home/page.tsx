import { api } from "@/lab/api";
import { CardList } from "@/lab/CardList";

export const dynamic = "force-dynamic";

export default async function LabHome({ searchParams }: PageProps<"/[locale]/lab/home">) {
  const { locale } = await searchParams;
  const home = await api.home(typeof locale === "string" ? locale : undefined);

  return (
    <main>
      <h1>Home</h1>

      <h2>Discover ({home.discover.length})</h2>
      <CardList cards={home.discover} />

      <h2>Innovation ({home.innovation.length})</h2>
      <CardList cards={home.innovation} />

      <h2>Testimonials ({home.testimonials.length})</h2>
      <ul>
        {home.testimonials.map((t) => (
          <li key={t.name}>
            <strong>{t.name}</strong>
            {t.team ? ` — ${t.team}` : ""}: {t.quote}
          </li>
        ))}
      </ul>
    </main>
  );
}
