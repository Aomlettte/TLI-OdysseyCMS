import type { MetadataRoute } from "next";

/** Everything is public except the wiring probe under /lab and the media proxy's internals. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/lab/", "/api/"] },
  };
}
