-- =============================================================================
-- Odyssey Web — reference queries, one per screen
-- These define the contract between the data model and the pages. An API
-- (REST/GraphQL/CMS) must return the same data these queries return.
-- Run with psql; parameters use psql variables, e.g.  \set slug 'ai-adventurist-2026'
-- Localized fields come back as {"th":..,"en":..}; pick the locale in the API:
--   coalesce(title ->> :'locale', title ->> 'th')
-- =============================================================================

\set locale 'th'

-- ─────────────────────────────────────────────────────────────────────────────
-- Q1. Curated slot with fallback  (Home › Discover, Home › Innovation,
--     Discover › News/Vlog/Story/Knowledge)
--     Editor picks come first by position; empty positions are filled with the
--     latest items of the slot's section that were not already picked.
--     A picked webtoon episode stands for its series: it is shown as the
--     series' newest published episode, so the "New! Episode" card updates
--     itself when an episode is published.
-- ─────────────────────────────────────────────────────────────────────────────
\set slot 'home.discover'
WITH s AS (
  SELECT * FROM featured_slot WHERE key = :'slot'
), picked AS (
  SELECT 0 AS src, fi.position AS pos, c.*
  FROM featured_item fi
  JOIN v_card c ON c.id = coalesce(fi.post_id, (
    SELECT l.id FROM webtoon_episode e
    JOIN v_webtoon_episode_public l ON l.series_id = e.series_id AND l.is_latest
    WHERE e.id = fi.webtoon_episode_id))
  WHERE fi.slot_key = :'slot'
), fallback AS (
  SELECT 1 AS src, NULL::int AS pos, c.*
  FROM v_card c, s
  WHERE c.kind = 'post'
    AND (s.section_category_id IS NULL OR c.section_id = s.section_category_id)
    AND c.id NOT IN (SELECT id FROM picked)
  ORDER BY c.publish_at DESC
  LIMIT (SELECT max_items FROM s)
), merged AS (
  SELECT * FROM picked UNION ALL SELECT * FROM fallback
)
SELECT row_number() OVER (ORDER BY src, pos, publish_at DESC) - 1 AS position,
       kind, slug, coalesce(title ->> :'locale', title ->> 'th') AS title,
       coalesce(card_label ->> :'locale', card_label ->> 'th') AS label,
       publish_at::date, has_play_icon, is_new
FROM merged
ORDER BY position
LIMIT (SELECT max_items FROM s);

-- ─────────────────────────────────────────────────────────────────────────────
-- Q2. Section listing page: filter chips  (Knowledge / Story in Thai Life Insurance)
-- ─────────────────────────────────────────────────────────────────────────────
\set section 'knowledge'
SELECT c.slug, coalesce(c.name ->> :'locale', c.name ->> 'th') AS chip
FROM category c
JOIN category sec ON sec.id = c.parent_id AND sec.slug = :'section' AND sec.parent_id IS NULL
WHERE c.is_active
ORDER BY c.sort_order, c.slug;
-- Frontend prepends the "All" chip itself.

-- ─────────────────────────────────────────────────────────────────────────────
-- Q3. Section listing page: cards (chip = All → leave :chip empty)
-- ─────────────────────────────────────────────────────────────────────────────
\set chip ''
\set page_size 9
\set page 1
SELECT slug, format, coalesce(title ->> :'locale', title ->> 'th') AS title,
       coalesce(preview ->> :'locale', preview ->> 'th') AS preview,
       interviewee_name ->> 'th' AS interviewee, interviewee_title ->> 'th' AS interviewee_title,
       publish_at::date, cover_media_id,
       count(*) OVER () AS total
FROM v_post_public
WHERE section_slug = :'section'
  AND (:'chip' = '' OR subcategory_slug = :'chip')
ORDER BY publish_at DESC, id
LIMIT :page_size OFFSET (:page - 1) * :page_size;

-- ─────────────────────────────────────────────────────────────────────────────
-- Q4. Detail page  (/discover/<section>/<slug>)
-- ─────────────────────────────────────────────────────────────────────────────
\set slug 'ai-adventurist-2026'
SELECT
  p.slug, p.format, p.section_slug, p.section_name ->> 'th' AS breadcrumb_section,
  p.card_label ->> 'th' AS label, p.publish_at,
  coalesce(p.title ->> :'locale', p.title ->> 'th') AS title,
  coalesce(p.body -> :'locale', p.body -> 'th')      AS body_blocks,
  p.cover_media_id, p.video_url, p.view_count,
  (SELECT jsonb_build_object('name', a.name, 'avatar_media_id', a.avatar_media_id)
     FROM author a WHERE a.id = p.author_id)                                        AS author,
  (SELECT coalesce(jsonb_agg(jsonb_build_object('slug', t.slug, 'name', t.name) ORDER BY t.is_primary DESC, t.sort_order), '[]')
     FROM v_post_tag t WHERE t.post_id = p.id)                                      AS tags,
  (SELECT coalesce(jsonb_agg(pm.media_id ORDER BY pm.position), '[]')
     FROM post_media pm WHERE pm.post_id = p.id)                                    AS gallery
FROM v_post_public p
WHERE p.slug = :'slug';

-- Media referenced anywhere in the page (cover, gallery, body blocks) in one call,
-- so the API can resolve all URLs at once.
WITH p AS (SELECT * FROM post WHERE slug = :'slug')
SELECT m.id, m.storage_key, m.width, m.height, m.alt ->> 'th' AS alt
FROM media m
WHERE m.id IN (
  SELECT cover_media_id FROM p
  UNION SELECT pm.media_id FROM post_media pm, p WHERE pm.post_id = p.id
  UNION SELECT (jsonb_path_query(p.body, 'strict $.*[*].** ? (@.type() == "object").media_id') #>> '{}')::uuid FROM p
  UNION SELECT (jsonb_path_query(p.body, 'strict $.*[*].** ? (@.type() == "object").media_ids[*]') #>> '{}')::uuid FROM p
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Q5. Related (bottom of detail page): shared tags first, then same section, newest.
-- ─────────────────────────────────────────────────────────────────────────────
WITH me AS (SELECT id, section_id FROM v_post_public WHERE slug = :'slug')
SELECT c.slug, c.title ->> 'th' AS title, c.publish_at::date,
       (SELECT count(*) FROM v_post_tag a JOIN v_post_tag b ON a.category_id = b.category_id
         WHERE a.post_id = me.id AND b.post_id = c.id) AS shared_tags
FROM v_post_public c, me
WHERE c.id <> me.id AND c.format <> 'vlog'
ORDER BY shared_tags DESC, (c.section_id = me.section_id) DESC, c.publish_at DESC
LIMIT 3;

-- ─────────────────────────────────────────────────────────────────────────────
-- Q6. Webtoon block (Discover): series + latest 3 episodes, newest first
-- ─────────────────────────────────────────────────────────────────────────────
SELECT e.episode_number, e.title ->> 'th' AS title, e.read_url, e.is_latest AS show_new_badge
FROM v_webtoon_episode_public e
WHERE e.series_slug = 'the-boo-buddies'
ORDER BY e.episode_number DESC
LIMIT 3;

-- ─────────────────────────────────────────────────────────────────────────────
-- Q7. Testimonials (Home)
-- ─────────────────────────────────────────────────────────────────────────────
SELECT person_name ->> 'th' AS name, team ->> 'th' AS team, quote ->> 'th' AS quote, photo_media_id, accent_color
FROM testimonial
WHERE status = 'published' AND deleted_at IS NULL
ORDER BY sort_order;

-- ─────────────────────────────────────────────────────────────────────────────
-- Q8. Tag page (#Technology) — every post carrying the hashtag, from any section
--     (Knowledge posts filed under the chip + other posts tagged with it).
-- ─────────────────────────────────────────────────────────────────────────────
\set tag 'technology'
SELECT p.slug, p.title ->> 'th' AS title, p.section_slug, p.publish_at::date
FROM v_post_public p
JOIN v_post_tag t ON t.post_id = p.id AND t.slug = :'tag'
ORDER BY p.publish_at DESC;

-- ─────────────────────────────────────────────────────────────────────────────
-- Q9. Slug resolution for /discover/<section>/<slug>
--     1) live post with this slug → 200 (or 301 if <section> in the URL is not its section)
--     2) else old slug in slug_redirect → 301 to the post's current URL
--     3) else 404
-- ─────────────────────────────────────────────────────────────────────────────
\set req_slug 'unfading-love-5-awards'
SELECT 'live' AS hit, p.section_slug, p.slug FROM v_post_public p WHERE p.slug = :'req_slug'
UNION ALL
SELECT 'redirect', p.section_slug, p.slug
FROM slug_redirect r JOIN v_post_public p ON p.id = r.post_id
WHERE r.old_slug = :'req_slug'
  AND NOT EXISTS (SELECT 1 FROM v_post_public WHERE slug = :'req_slug')
LIMIT 1;

-- =============================================================================
-- Back office
-- =============================================================================

-- B0. Hashtag picker in the post form (= Knowledge chips)
SELECT c.id, c.slug, '#' || (c.name ->> 'th') AS label
FROM category c JOIN category sec ON sec.id = c.parent_id AND sec.is_tag_source
WHERE c.is_active
ORDER BY c.sort_order;

-- B1. Category picker in the post form: leaves only, labelled "Section › Chip",
--     with the formats each one allows (drives which fields the form shows).
SELECT c.id,
       CASE WHEN sec.id IS NULL THEN c.name ->> 'th'
            ELSE (sec.name ->> 'th') || ' › ' || (c.name ->> 'th') END AS label,
       coalesce(c.allowed_formats, sec.allowed_formats) AS allowed_formats
FROM category c
LEFT JOIN category sec ON sec.id = c.parent_id
WHERE c.is_active
  AND NOT EXISTS (SELECT 1 FROM category ch WHERE ch.parent_id = c.id)
ORDER BY coalesce(sec.sort_order, c.sort_order), c.sort_order;

-- B2. Content list with filters (status / section / search), newest edit first.
\set f_status ''
\set f_section ''
\set q ''
SELECT p.id, p.slug, p.format, p.status, p.title ->> 'th' AS title,
       coalesce(sec.slug, c.slug) AS section, p.publish_at, p.updated_at,
       (p.status = 'published' AND p.publish_at > now()) AS is_scheduled
FROM post p
JOIN category c ON c.id = p.category_id
LEFT JOIN category sec ON sec.id = c.parent_id
WHERE p.deleted_at IS NULL
  AND (:'f_status'  = '' OR p.status::text = :'f_status')
  AND (:'f_section' = '' OR coalesce(sec.slug, c.slug) = :'f_section')
  AND (:'q' = '' OR (p.title ->> 'th') ILIKE '%' || :'q' || '%' OR (p.title ->> 'en') ILIKE '%' || :'q' || '%')
ORDER BY p.updated_at DESC
LIMIT 50;

-- B3. Media still in use? (block delete in the media library if any row returns)
\set media_id '00000000-0000-0000-0000-000000000000'
SELECT 'post.cover' AS used_by, slug FROM post WHERE cover_media_id = :'media_id'
UNION ALL SELECT 'post.gallery', p.slug FROM post_media pm JOIN post p ON p.id = pm.post_id WHERE pm.media_id = :'media_id'
UNION ALL SELECT 'post.body', slug FROM post WHERE body::text LIKE '%' || :'media_id' || '%';
