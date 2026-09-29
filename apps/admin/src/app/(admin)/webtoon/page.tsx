import { WebtoonEditor } from "@/components/WebtoonEditor";
import { requireUser } from "@/server/auth";
import { getMediaByIds, listMedia } from "@/server/media";
import { listSections } from "@/server/taxonomy";
import { listSeries } from "@/server/webtoon";

export const dynamic = "force-dynamic";

export default async function WebtoonPage() {
  await requireUser();

  const [series, sections] = await Promise.all([listSeries(), listSections()]);

  const used = series.flatMap((item) => [
    item.logoMediaId,
    item.coverMediaId,
    ...item.episodes.map((episode) => episode.coverMediaId),
  ]).filter((id): id is string => id !== null);

  const [inUse, recent] = await Promise.all([getMediaByIds(used), listMedia()]);
  const media = [...inUse, ...recent.filter((item) => !used.includes(item.id))].slice(0, 60);

  return <WebtoonEditor series={series} media={media} sections={sections} />;
}
