-- =============================================================================
-- Odyssey Web — Content Data Model
-- Target  : PostgreSQL 16+ (uses gen_random_uuid(), no extensions required)
-- Version : 0.2.0 (MVP) — hashtags merged into Knowledge chips, slug redirects
-- Spec    : see DATA_MODEL.md — this file is the source of truth for structure,
--           DATA_MODEL.md explains *why* and how each page reads the data.
--
-- Conventions (read before changing anything)
--   * Primary keys are UUID. They are stable across systems (CMS migration safe).
--     Never expose internal serials; URLs use `slug`.
--   * Translatable text is JSONB  {"th": "...", "en": "..."}  ("localized text").
--     `th` is the primary locale and is required once content is published.
--   * Rich body is JSONB  {"th": [Block...], "en": [Block...]}  — see
--     body-blocks.schema.json. Never store HTML.
--   * Files live in object storage; DB stores `media.storage_key` only.
--     Public URL = <CDN_BASE_URL>/<storage_key>.
--   * Soft delete with `deleted_at`. Rows with deleted_at IS NOT NULL are
--     invisible to the public site and to admin lists by default.
--   * Public visibility rule (single definition, see view v_post_public):
--       status = 'published' AND publish_at <= now() AND deleted_at IS NULL
--     so scheduled publishing works by setting a future publish_at.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Enums
-- -----------------------------------------------------------------------------
CREATE TYPE content_status AS ENUM ('draft', 'published', 'archived');

-- Decides which form fields the back office shows for a post.
CREATE TYPE post_format AS ENUM (
  'article',          -- normal rich-text article (News, Knowledge, Our story, Portfolio, Innovation project)
  'video_interview',  -- article + clip + interviewee name/title (Executive interview)
  'vlog'              -- short TikTok clip: cover + URL + like count, no body (Odyssey Vlog)
);

CREATE TYPE media_kind  AS ENUM ('image', 'video', 'file');
CREATE TYPE admin_role  AS ENUM ('admin', 'publisher', 'editor', 'viewer');

-- -----------------------------------------------------------------------------
-- 1. Validation helpers (used by CHECK constraints)
-- -----------------------------------------------------------------------------

-- Localized text: NULL, or an object whose keys are only th/en and values are strings.
CREATE FUNCTION is_localized_text(j jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT j IS NULL OR (
    jsonb_typeof(j) = 'object'
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_each(j) e
      WHERE e.key NOT IN ('th', 'en') OR jsonb_typeof(e.value) <> 'string'
    )
  )
$$;

-- True when the Thai value exists and is not blank.
CREATE FUNCTION has_th(j jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT j IS NOT NULL AND length(btrim(coalesce(j ->> 'th', ''))) > 0
$$;

-- Localized blocks: NULL, or {"th": [...], "en": [...]} where every element is
-- an object with a known "type". Deep validation lives in body-blocks.schema.json
-- (enforce it in the API layer); this is the last line of defence.
CREATE FUNCTION is_localized_blocks(j jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT j IS NULL OR (
    jsonb_typeof(j) = 'object'
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_each(j) e
      WHERE e.key NOT IN ('th', 'en') OR jsonb_typeof(e.value) <> 'array'
    )
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_each(j) e, jsonb_array_elements(e.value) b
      WHERE jsonb_typeof(b) <> 'object'
         OR (b ->> 'type') IS NULL
         OR (b ->> 'type') NOT IN ('heading', 'paragraph', 'list', 'image', 'image_row', 'quote', 'embed', 'divider', 'section')
    )
  )
$$;

CREATE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- Slug format shared by every table: lowercase ascii, digits, single hyphens.
CREATE DOMAIN slug_text AS text
  CHECK (VALUE ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(VALUE) <= 120);

-- -----------------------------------------------------------------------------
-- 2. Back-office users
-- -----------------------------------------------------------------------------
CREATE TABLE admin_user (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          text NOT NULL UNIQUE CHECK (email = lower(email) AND email LIKE '%@%'),
  display_name   text NOT NULL,
  role           admin_role NOT NULL DEFAULT 'editor',
  is_active      boolean NOT NULL DEFAULT true,
  last_login_at  timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE admin_user IS 'People who log into the back office: identity + role only. Their password lives in admin_credential, so SSO can replace it later without touching this table.';
COMMENT ON COLUMN admin_user.role IS 'admin = everything incl. users & taxonomy; publisher = create/edit/publish/take down content, curate slots; editor = drafts only, never a published row; viewer = read-only preview.';

-- One password per person. Kept apart from admin_user so identity and the way
-- someone proves it stay separate: SSO later would drop this table, not change
-- admin_user. The hash is scrypt with its own parameters, never the password.
CREATE TABLE admin_credential (
  admin_user_id    uuid PRIMARY KEY REFERENCES admin_user(id) ON DELETE CASCADE,
  password_hash    text NOT NULL CHECK (password_hash ~ '^scrypt\$[0-9]+\$[0-9]+\$[0-9]+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$'),
  failed_attempts  int  NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  locked_until     timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE admin_credential IS 'Back-office password per admin_user, set and reset by an admin in Settings > Users. No row = cannot log in with a password.';
COMMENT ON COLUMN admin_credential.password_hash IS 'scrypt$N$r$p$<salt base64>$<hash base64>. Never the password itself.';
COMMENT ON COLUMN admin_credential.failed_attempts IS 'Wrong passwords in a row; reaching the limit sets locked_until and starts again from 0. A good login or a reset clears it.';
COMMENT ON COLUMN admin_credential.locked_until IS 'No login until this time, even with the right password. A password reset clears it.';

-- -----------------------------------------------------------------------------
-- 3. Media library
-- -----------------------------------------------------------------------------
CREATE TABLE media (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind               media_kind NOT NULL,
  storage_key        text NOT NULL UNIQUE,          -- e.g. 2026/09/7f3c...-ai-adventurist.jpg
  original_filename  text NOT NULL,
  mime_type          text NOT NULL,
  size_bytes         bigint NOT NULL CHECK (size_bytes > 0),
  width              int CHECK (width  > 0),
  height             int CHECK (height > 0),
  duration_sec       numeric(8,2) CHECK (duration_sec > 0),
  checksum_sha256    text,
  alt                jsonb CHECK (is_localized_text(alt)),
  caption            jsonb CHECK (is_localized_text(caption)),
  uploaded_by        uuid REFERENCES admin_user(id) ON DELETE SET NULL,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  deleted_at         timestamptz,
  CHECK (kind <> 'image' OR (width IS NOT NULL AND height IS NOT NULL))
);
COMMENT ON TABLE  media IS 'Every uploaded file. Content tables reference media.id — never store URLs to our own files in content.';
COMMENT ON COLUMN media.storage_key IS 'Object-storage key. Public URL = CDN_BASE_URL + "/" + storage_key. Keeps content portable across CMS / CDN changes.';
COMMENT ON COLUMN media.alt IS 'Default alt text (localized). A usage site may override it (e.g. post_media.caption).';
CREATE INDEX media_created_idx ON media (created_at DESC) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX media_checksum_uq ON media (checksum_sha256) WHERE checksum_sha256 IS NOT NULL AND deleted_at IS NULL;

-- -----------------------------------------------------------------------------
-- 4. Taxonomy: category tree (Section → Subcategory). Hashtags = chips of the tag-source section
-- -----------------------------------------------------------------------------
CREATE TABLE category (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id        uuid REFERENCES category(id) ON DELETE RESTRICT,
  slug             slug_text NOT NULL,
  name             jsonb NOT NULL CHECK (is_localized_text(name) AND has_th(name)),
  description      jsonb CHECK (is_localized_text(description)),
  allowed_formats  post_format[],       -- NULL = inherit from parent; root NULL = any format
  is_tag_source    boolean NOT NULL DEFAULT false,
  sort_order       int NOT NULL DEFAULT 0,
  is_active        boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (parent_id IS NULL OR parent_id <> id),
  CHECK (NOT is_tag_source OR parent_id IS NULL)
);
COMMENT ON TABLE  category IS 'Two-level tree. Root (parent_id NULL) = Section = a listing page (Knowledge, Story in Thai Life Insurance, News & Update, ...). Child = Subcategory = a filter chip on that page (AI, Technology, Executive interview, ...).';
COMMENT ON COLUMN category.allowed_formats IS 'Which post formats may be filed here. Drives which form the back office shows after choosing a category.';
COMMENT ON COLUMN category.is_tag_source IS 'Root flag. The chips of this section (Knowledge) ARE the hashtag vocabulary: #Technology = chip "Technology". Exactly one section should have it. Add a hashtag = add a chip here.';
COMMENT ON COLUMN category.description IS 'Section subtitle, e.g. "Explore highlights from Odyssey activities..." on the Discover page.';
-- slug unique among siblings (roots unique among roots)
CREATE UNIQUE INDEX category_root_slug_uq  ON category (slug) WHERE parent_id IS NULL;
CREATE UNIQUE INDEX category_child_slug_uq ON category (parent_id, slug) WHERE parent_id IS NOT NULL;
CREATE INDEX category_parent_idx ON category (parent_id, sort_order);
CREATE UNIQUE INDEX category_one_tag_source_uq ON category ((true)) WHERE is_tag_source;

-- -----------------------------------------------------------------------------
-- 5. Authors
-- -----------------------------------------------------------------------------
CREATE TABLE author (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             slug_text NOT NULL UNIQUE,
  name             jsonb NOT NULL CHECK (is_localized_text(name) AND has_th(name)),
  bio              jsonb CHECK (is_localized_text(bio)),
  avatar_media_id  uuid REFERENCES media(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE author IS 'Byline shown at the bottom of an article ("AUTHOR — Odyssey Team"). Not a login account.';

-- -----------------------------------------------------------------------------
-- 6. Posts — every listable piece of content
-- -----------------------------------------------------------------------------
CREATE TABLE post (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                  slug_text NOT NULL UNIQUE,
  format                post_format NOT NULL DEFAULT 'article',
  category_id           uuid NOT NULL REFERENCES category(id) ON DELETE RESTRICT,
  status                content_status NOT NULL DEFAULT 'draft',
  publish_at            timestamptz,

  -- common fields (card + detail)
  title                 jsonb CHECK (is_localized_text(title)),
  preview               jsonb CHECK (is_localized_text(preview)),
  body                  jsonb CHECK (is_localized_blocks(body)),
  cover_media_id        uuid REFERENCES media(id) ON DELETE RESTRICT,
  author_id             uuid REFERENCES author(id) ON DELETE SET NULL,

  -- format = video_interview
  cover_video_media_id  uuid REFERENCES media(id) ON DELETE SET NULL,
  video_url             text CHECK (video_url ~ '^https://'),
  interviewee_name      jsonb CHECK (is_localized_text(interviewee_name)),
  interviewee_title     jsonb CHECK (is_localized_text(interviewee_title)),

  -- format = vlog
  external_url          text CHECK (external_url ~ '^https://'),
  like_count            int CHECK (like_count >= 0),

  -- SEO (falls back to title / preview / cover when NULL)
  seo_title             jsonb CHECK (is_localized_text(seo_title)),
  seo_description       jsonb CHECK (is_localized_text(seo_description)),

  created_by            uuid REFERENCES admin_user(id) ON DELETE SET NULL,
  updated_by            uuid REFERENCES admin_user(id) ON DELETE SET NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  deleted_at            timestamptz,

  -- ---- publish-time rules: drafts may be incomplete, published may not ----
  CONSTRAINT post_published_has_date
    CHECK (status <> 'published' OR publish_at IS NOT NULL),
  CONSTRAINT post_published_has_cover
    CHECK (status <> 'published' OR cover_media_id IS NOT NULL),
  CONSTRAINT post_published_has_title
    CHECK (status <> 'published' OR format = 'vlog' OR has_th(title)),
  CONSTRAINT post_article_fields
    CHECK (format <> 'article' OR (video_url IS NULL AND external_url IS NULL AND like_count IS NULL)),
  CONSTRAINT post_interview_fields
    CHECK (format <> 'video_interview' OR (external_url IS NULL AND like_count IS NULL
           AND (status <> 'published' OR (video_url IS NOT NULL AND has_th(interviewee_name))))),
  CONSTRAINT post_vlog_fields
    CHECK (format <> 'vlog' OR (body IS NULL AND video_url IS NULL AND interviewee_name IS NULL
           AND (status <> 'published' OR external_url IS NOT NULL)))
);
COMMENT ON TABLE  post IS 'One row per content item that appears in a listing. Where it appears = category_id (leaf). What form it has = format.';
COMMENT ON COLUMN post.category_id IS 'Must be a LEAF category (a chip, or a section that has no chips). Enforced by trigger post_category_guard.';
COMMENT ON COLUMN post.publish_at IS 'Date shown on cards ("August 8, 2026") and sort key. Future value = scheduled.';
COMMENT ON COLUMN post.preview IS 'Card text. For video_interview the card shows interviewee_name + interviewee_title instead.';
COMMENT ON COLUMN post.body IS '{"th":[Block],"en":[Block]} — see body-blocks.schema.json. NULL for vlog.';
COMMENT ON COLUMN post.external_url IS 'vlog: public TikTok URL.';
COMMENT ON COLUMN post.like_count IS 'vlog: entered manually (TikTok oEmbed does not expose likes).';
COMMENT ON COLUMN post.cover_video_media_id IS 'video_interview: optional short looping clip used instead of the cover image.';

CREATE INDEX post_listing_idx  ON post (category_id, publish_at DESC) WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX post_publish_idx  ON post (publish_at DESC)              WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX post_admin_idx    ON post (updated_at DESC)              WHERE deleted_at IS NULL;
CREATE INDEX post_title_th_idx ON post USING gin (to_tsvector('simple', coalesce(title ->> 'th', '') || ' ' || coalesce(title ->> 'en', '')));

-- Gallery ("Pictures" field — the carousel under the article)
CREATE TABLE post_media (
  post_id    uuid NOT NULL REFERENCES post(id) ON DELETE CASCADE,
  position   int  NOT NULL CHECK (position >= 0),
  media_id   uuid NOT NULL REFERENCES media(id) ON DELETE RESTRICT,
  caption    jsonb CHECK (is_localized_text(caption)),
  PRIMARY KEY (post_id, position)
);
COMMENT ON TABLE post_media IS 'Ordered gallery for a post (carousel at the end of the article). Images inside the body are referenced from body blocks instead.';
CREATE INDEX post_media_media_idx ON post_media (media_id);

-- Extra hashtags on a post. Values are chips of the tag-source section (Knowledge).
-- A Knowledge post's own chip already counts as its tag (see v_post_tag); do not repeat it here.
CREATE TABLE post_tag (
  post_id      uuid NOT NULL REFERENCES post(id)     ON DELETE CASCADE,
  category_id  uuid NOT NULL REFERENCES category(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, category_id)
);
COMMENT ON TABLE post_tag IS 'Hashtags (#Technology, #Creative). Vocabulary = chips under the section with is_tag_source (Knowledge); enforced by trigger post_tag_guard.';
CREATE INDEX post_tag_category_idx ON post_tag (category_id);

-- Old slugs of published posts, so links that were shared keep working.
CREATE TABLE slug_redirect (
  old_slug    slug_text PRIMARY KEY,
  post_id     uuid NOT NULL REFERENCES post(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE slug_redirect IS 'Filled automatically by trigger post_slug_history when a published post changes slug. Lookup order: live post by slug first, then this table → 301 to the post''s current canonical URL. Always points at the post (not at an intermediate slug), so chains never form.';
CREATE INDEX slug_redirect_post_idx ON slug_redirect (post_id);

-- View counter. Written by the backend (e.g. flushed from a Valkey INCR counter),
-- never by editors, and kept out of `post` so hits do not bump post.updated_at.
CREATE TABLE post_stat (
  post_id     uuid PRIMARY KEY REFERENCES post(id) ON DELETE CASCADE,
  view_count  bigint NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 7. Webtoon — series with numbered episodes that link out to the reader
-- -----------------------------------------------------------------------------
CREATE TABLE webtoon_series (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             slug_text NOT NULL UNIQUE,
  title            jsonb NOT NULL CHECK (is_localized_text(title) AND has_th(title)),
  tagline          jsonb CHECK (is_localized_text(tagline)),      -- "Read Comment and Play — let's join The boo buddies Universe"
  description      jsonb CHECK (is_localized_text(description)),
  logo_media_id    uuid REFERENCES media(id) ON DELETE SET NULL,
  cover_media_id   uuid REFERENCES media(id) ON DELETE SET NULL,  -- default cover for episodes without their own
  home_url         text CHECK (home_url ~ '^https://'),
  category_id      uuid REFERENCES category(id) ON DELETE SET NULL,  -- label only: episodes show this category's name (e.g. "Knowledge")
  status           content_status NOT NULL DEFAULT 'draft',
  sort_order       int NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz
);

CREATE TABLE webtoon_episode (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id        uuid NOT NULL REFERENCES webtoon_series(id) ON DELETE CASCADE,
  episode_number   int  NOT NULL CHECK (episode_number >= 0),  -- EP.0 is the series intro
  title            jsonb NOT NULL CHECK (is_localized_text(title) AND has_th(title)),
  preview          jsonb CHECK (is_localized_text(preview)),
  read_url         text NOT NULL CHECK (read_url ~ '^https://'),
  cover_media_id   uuid REFERENCES media(id) ON DELETE SET NULL,
  status           content_status NOT NULL DEFAULT 'draft',
  publish_at       timestamptz,
  created_by       uuid REFERENCES admin_user(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz,
  UNIQUE (series_id, episode_number),
  CHECK (status <> 'published' OR publish_at IS NOT NULL)
);
COMMENT ON COLUMN webtoon_series.category_id IS 'Which category people consider this series part of. Used only for the card label; episodes still render in their own Webtoon block on Discover, not inside the Knowledge listing.';
COMMENT ON TABLE webtoon_episode IS 'One row per episode. The "New!" badge is computed (latest published episode of the series) — see v_webtoon_episode_public.is_latest. No editor checkbox.';

-- -----------------------------------------------------------------------------
-- 8. Testimonials (Home page carousel)
-- -----------------------------------------------------------------------------
CREATE TABLE testimonial (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_name      jsonb NOT NULL CHECK (is_localized_text(person_name) AND has_th(person_name)),
  team             jsonb CHECK (is_localized_text(team)),
  quote            jsonb NOT NULL CHECK (is_localized_text(quote) AND has_th(quote)),
  photo_media_id   uuid REFERENCES media(id) ON DELETE SET NULL,
  accent_color     text CHECK (accent_color ~ '^#[0-9A-Fa-f]{6}$'),  -- photo background tint
  sort_order       int NOT NULL DEFAULT 0,
  status           content_status NOT NULL DEFAULT 'draft',
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz
);

-- -----------------------------------------------------------------------------
-- 9. Curated placements ("what shows in the big card on Home")
-- -----------------------------------------------------------------------------
CREATE TABLE featured_slot (
  key                  text PRIMARY KEY CHECK (key ~ '^[a-z]+\.[a-z_]+$'),  -- '<page>.<area>'
  label                text NOT NULL,                  -- shown in back office
  max_items            int  NOT NULL CHECK (max_items BETWEEN 1 AND 20),
  section_category_id  uuid REFERENCES category(id) ON DELETE SET NULL,  -- restrict picks to this section; NULL = any
  accepts_webtoon      boolean NOT NULL DEFAULT false,
  description          text
);
COMMENT ON TABLE featured_slot IS 'Fixed list of curated areas, created by developers (seed), edited by nobody. Editors only fill featured_item. Empty slot => frontend falls back to latest posts of section_category_id.';

CREATE TABLE featured_item (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_key            text NOT NULL REFERENCES featured_slot(key) ON DELETE CASCADE,
  position            int  NOT NULL CHECK (position >= 0),     -- 0 = the large card
  post_id             uuid REFERENCES post(id) ON DELETE CASCADE,
  webtoon_episode_id  uuid REFERENCES webtoon_episode(id) ON DELETE CASCADE,
  created_by          uuid REFERENCES admin_user(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (slot_key, position),
  CHECK (num_nonnulls(post_id, webtoon_episode_id) = 1)
);

-- -----------------------------------------------------------------------------
-- 10. Revision history (cheap undo / audit for editors)
-- -----------------------------------------------------------------------------
CREATE TABLE content_revision (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entity_type  text NOT NULL CHECK (entity_type IN ('post', 'webtoon_series', 'webtoon_episode', 'testimonial', 'category', 'author')),
  entity_id    uuid NOT NULL,
  action       text NOT NULL CHECK (action IN ('create', 'update', 'publish', 'unpublish', 'delete', 'restore')),
  snapshot     jsonb NOT NULL,        -- full row (incl. tags/gallery for post) AFTER the change
  created_by   uuid REFERENCES admin_user(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE content_revision IS 'Append-only. Written by the back-office API on every save. Restore = write snapshot back as a new revision.';
CREATE INDEX content_revision_entity_idx ON content_revision (entity_type, entity_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 11. Integrity triggers (rules a CHECK cannot express)
-- -----------------------------------------------------------------------------

-- 11a. Category tree is max 2 levels; a category that holds posts cannot get children.
CREATE FUNCTION category_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM category WHERE id = NEW.parent_id AND parent_id IS NOT NULL) THEN
      RAISE EXCEPTION 'category tree is limited to 2 levels (section → subcategory)'
        USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (SELECT 1 FROM post WHERE category_id = NEW.parent_id AND deleted_at IS NULL) THEN
      RAISE EXCEPTION 'category % already holds posts; move them to a subcategory before adding subcategories', NEW.parent_id
        USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (SELECT 1 FROM category WHERE parent_id = NEW.id) THEN
      RAISE EXCEPTION 'a section with subcategories cannot become a subcategory'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER category_guard BEFORE INSERT OR UPDATE OF parent_id ON category
  FOR EACH ROW EXECUTE FUNCTION category_guard();

-- 11b. Post must sit on a leaf category, and its format must be allowed there.
CREATE FUNCTION post_category_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  allowed post_format[];
BEGIN
  IF EXISTS (SELECT 1 FROM category WHERE parent_id = NEW.category_id) THEN
    RAISE EXCEPTION 'post must be filed under a subcategory (leaf), not under section %', NEW.category_id
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT coalesce(c.allowed_formats, p.allowed_formats) INTO allowed
  FROM category c LEFT JOIN category p ON p.id = c.parent_id
  WHERE c.id = NEW.category_id;

  IF allowed IS NOT NULL AND NOT (NEW.format = ANY (allowed)) THEN
    RAISE EXCEPTION 'format "%" is not allowed in this category (allowed: %)', NEW.format, allowed
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER post_category_guard BEFORE INSERT OR UPDATE OF category_id, format ON post
  FOR EACH ROW EXECUTE FUNCTION post_category_guard();

-- 11c. Featured items: respect slot size, section restriction and webtoon flag.
CREATE FUNCTION featured_item_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  s featured_slot%ROWTYPE;
  post_root uuid;
BEGIN
  SELECT * INTO s FROM featured_slot WHERE key = NEW.slot_key;
  IF NEW.position >= s.max_items THEN
    RAISE EXCEPTION 'slot % holds at most % items (position % is out of range)', s.key, s.max_items, NEW.position
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.webtoon_episode_id IS NOT NULL AND NOT s.accepts_webtoon THEN
    RAISE EXCEPTION 'slot % does not accept webtoon episodes', s.key USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.post_id IS NOT NULL AND s.section_category_id IS NOT NULL THEN
    SELECT coalesce(c.parent_id, c.id) INTO post_root
    FROM post p JOIN category c ON c.id = p.category_id WHERE p.id = NEW.post_id;
    IF post_root <> s.section_category_id THEN
      RAISE EXCEPTION 'slot % only accepts posts from its section', s.key USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER featured_item_guard BEFORE INSERT OR UPDATE ON featured_item
  FOR EACH ROW EXECUTE FUNCTION featured_item_guard();

-- 11d. Hashtags must come from the tag-source section's chips.
CREATE FUNCTION post_tag_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM category c JOIN category sec ON sec.id = c.parent_id
    WHERE c.id = NEW.category_id AND sec.is_tag_source
  ) THEN
    RAISE EXCEPTION 'hashtag must be a chip of the tag-source section (Knowledge)'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER post_tag_guard BEFORE INSERT OR UPDATE ON post_tag
  FOR EACH ROW EXECUTE FUNCTION post_tag_guard();

-- 11e. Slug history: remember the old slug of a published post; a slug that is
--      taken (again) by a live post stops being a redirect.
CREATE FUNCTION post_slug_history() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.slug IS DISTINCT FROM OLD.slug AND OLD.status = 'published' THEN
    INSERT INTO slug_redirect (old_slug, post_id) VALUES (OLD.slug, NEW.id)
    ON CONFLICT (old_slug) DO UPDATE SET post_id = EXCLUDED.post_id, created_at = now();
  END IF;
  DELETE FROM slug_redirect WHERE old_slug = NEW.slug;
  RETURN NEW;
END $$;
CREATE TRIGGER post_slug_history AFTER INSERT OR UPDATE OF slug ON post
  FOR EACH ROW EXECUTE FUNCTION post_slug_history();

-- 11f. updated_at maintenance
CREATE TRIGGER admin_user_updated_at      BEFORE UPDATE ON admin_user      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER admin_credential_updated_at BEFORE UPDATE ON admin_credential FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER media_updated_at           BEFORE UPDATE ON media           FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER category_updated_at        BEFORE UPDATE ON category        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER author_updated_at          BEFORE UPDATE ON author          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER post_updated_at            BEFORE UPDATE ON post            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER webtoon_series_updated_at  BEFORE UPDATE ON webtoon_series  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER webtoon_episode_updated_at BEFORE UPDATE ON webtoon_episode FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER testimonial_updated_at     BEFORE UPDATE ON testimonial     FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 12. Read views — the ONLY things the public site should query
-- -----------------------------------------------------------------------------

-- Every visible post, flattened with its section/subcategory for cards & filters.
CREATE VIEW v_post_public AS
SELECT
  p.id, p.slug, p.format, p.publish_at,
  p.title, p.preview, p.body,
  p.cover_media_id, p.cover_video_media_id, p.video_url,
  p.interviewee_name, p.interviewee_title,
  p.external_url, p.like_count,
  p.seo_title, p.seo_description, p.author_id,
  coalesce(sec.id,   c.id)   AS section_id,
  coalesce(sec.slug, c.slug) AS section_slug,
  coalesce(sec.name, c.name) AS section_name,
  CASE WHEN c.parent_id IS NULL THEN NULL ELSE c.id   END AS subcategory_id,
  CASE WHEN c.parent_id IS NULL THEN NULL ELSE c.slug END AS subcategory_slug,
  c.name AS card_label,                       -- label on the card: "Knowledge" / "Executive interview"
  coalesce(st.view_count, 0) AS view_count
FROM post p
JOIN category c        ON c.id = p.category_id
LEFT JOIN category sec ON sec.id = c.parent_id
LEFT JOIN post_stat st ON st.post_id = p.id
WHERE p.status = 'published'
  AND p.publish_at <= now()
  AND p.deleted_at IS NULL
  AND c.is_active
  AND (sec.id IS NULL OR sec.is_active);

-- All hashtags of a post = its own chip (if it lives in the tag-source section) + post_tag.
CREATE VIEW v_post_tag AS
SELECT p.id AS post_id, c.id AS category_id, c.slug, c.name, c.sort_order, true AS is_primary
FROM post p
JOIN category c   ON c.id = p.category_id
JOIN category sec ON sec.id = c.parent_id AND sec.is_tag_source
UNION
SELECT pt.post_id, c.id, c.slug, c.name, c.sort_order, false
FROM post_tag pt
JOIN category c ON c.id = pt.category_id
WHERE NOT EXISTS (SELECT 1 FROM post p WHERE p.id = pt.post_id AND p.category_id = pt.category_id);

CREATE VIEW v_webtoon_episode_public AS
SELECT
  e.id, e.series_id, s.slug AS series_slug, e.episode_number, e.title, e.preview,
  e.read_url, coalesce(e.cover_media_id, s.cover_media_id) AS cover_media_id, e.publish_at,
  e.episode_number = max(e.episode_number) OVER (PARTITION BY e.series_id) AS is_latest
FROM webtoon_episode e
JOIN webtoon_series s ON s.id = e.series_id
WHERE e.status = 'published' AND e.publish_at <= now() AND e.deleted_at IS NULL
  AND s.status = 'published' AND s.deleted_at IS NULL;

-- One card shape for anything that can appear in a grid or curated slot.
-- Lets Home › Discover mix posts and webtoon episodes in one list.
CREATE VIEW v_card AS
SELECT
  'post'::text           AS kind,
  p.id, p.slug, p.format::text AS format, p.title, p.preview,
  p.interviewee_name, p.interviewee_title,
  p.card_label, p.publish_at, p.cover_media_id,
  (p.format = 'video_interview') AS has_play_icon,
  p.external_url         AS link_url,          -- vlog opens TikTok; others open /<section>/<slug>
  p.like_count,
  p.section_id, p.section_slug, p.subcategory_slug,
  false                  AS is_new
FROM v_post_public p
UNION ALL
SELECT
  'webtoon_episode', e.id, e.series_slug || '-ep-' || e.episode_number, 'webtoon_episode',
  e.title, e.preview, NULL, NULL,
  coalesce(wc.name, s.title), e.publish_at, e.cover_media_id,
  false, e.read_url, NULL,
  NULL, NULL, NULL,
  e.is_latest
FROM v_webtoon_episode_public e
JOIN webtoon_series s ON s.id = e.series_id
LEFT JOIN category wc ON wc.id = s.category_id;

COMMIT;
