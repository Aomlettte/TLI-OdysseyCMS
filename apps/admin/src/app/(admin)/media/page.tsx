import { MediaLibrary } from "@/components/MediaLibrary";
import { requireUser } from "@/server/auth";
import { listMedia } from "@/server/media";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  await requireUser();
  return <MediaLibrary initial={await listMedia()} />;
}
