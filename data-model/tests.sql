-- =============================================================================
-- Odyssey Web — rule tests. Run after schema.sql + seed.sql.
-- Each case must FAIL with the expected error; the script prints PASS/FAIL and
-- raises at the end if any case did not behave. Everything is rolled back.
-- =============================================================================
BEGIN;

CREATE TEMP TABLE t_result (name text, ok boolean, detail text);

CREATE FUNCTION pg_temp.expect_error(name text, stmt text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE stmt;
    INSERT INTO t_result VALUES (name, false, 'statement succeeded but should have failed');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO t_result VALUES (name, true, SQLERRM);
  END;
END $$;

CREATE FUNCTION pg_temp.expect_ok(name text, stmt text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE stmt;
    INSERT INTO t_result VALUES (name, true, 'ok');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO t_result VALUES (name, false, SQLERRM);
  END;
END $$;

\o /dev/null
-- ---- category tree ----
SELECT pg_temp.expect_error('post cannot be filed on a section that has chips',
  $q$INSERT INTO post (slug, category_id) SELECT 'x1', id FROM category WHERE slug = 'knowledge' AND parent_id IS NULL$q$);

SELECT pg_temp.expect_error('tree is max 2 levels',
  $q$INSERT INTO category (parent_id, slug, name) SELECT id, 'deep', '{"th":"deep"}' FROM category WHERE slug = 'ai'$q$);

SELECT pg_temp.expect_error('cannot add chips to a section that already holds posts',
  $q$INSERT INTO category (parent_id, slug, name) SELECT id, 'sub', '{"th":"sub"}' FROM category WHERE slug = 'news-update'$q$);

SELECT pg_temp.expect_error('format must be allowed by category (vlog into Knowledge › AI)',
  $q$INSERT INTO post (slug, format, category_id) SELECT 'x2', 'vlog', id FROM category WHERE slug = 'ai'$q$);

-- ---- publish rules ----
SELECT pg_temp.expect_ok('incomplete draft is allowed',
  $q$INSERT INTO post (slug, category_id) SELECT 'x3', id FROM category WHERE slug = 'ai'$q$);

SELECT pg_temp.expect_error('published post needs publish_at',
  $q$UPDATE post SET status = 'published', title = '{"th":"t"}', cover_media_id = (SELECT id FROM media LIMIT 1) WHERE slug = 'x3'$q$);

SELECT pg_temp.expect_error('published post needs cover',
  $q$UPDATE post SET status = 'published', publish_at = now(), title = '{"th":"t"}' WHERE slug = 'x3'$q$);

SELECT pg_temp.expect_error('published post needs Thai title',
  $q$UPDATE post SET status = 'published', publish_at = now(), title = '{"en":"only en"}',
       cover_media_id = (SELECT id FROM media LIMIT 1) WHERE slug = 'x3'$q$);

SELECT pg_temp.expect_error('published interview needs video_url + interviewee',
  $q$INSERT INTO post (slug, format, category_id, status, publish_at, title, cover_media_id)
     SELECT 'x4', 'video_interview', id, 'published', now(), '{"th":"t"}', (SELECT id FROM media LIMIT 1)
     FROM category WHERE slug = 'executive-interview'$q$);

SELECT pg_temp.expect_error('published vlog needs TikTok URL',
  $q$INSERT INTO post (slug, format, category_id, status, publish_at, cover_media_id)
     SELECT 'x5', 'vlog', id, 'published', now(), (SELECT id FROM media LIMIT 1)
     FROM category WHERE slug = 'odyssey-vlog'$q$);

SELECT pg_temp.expect_error('vlog cannot have a body',
  $q$UPDATE post SET body = '{"th":[]}' WHERE slug = 'vlog-1'$q$);

-- ---- data shape ----
SELECT pg_temp.expect_error('localized text rejects unknown locale key',
  $q$UPDATE post SET title = '{"th":"a","jp":"b"}' WHERE slug = 'x3'$q$);

SELECT pg_temp.expect_error('body rejects unknown block type',
  $q$UPDATE post SET body = '{"th":[{"type":"html","value":"<b>x</b>"}]}' WHERE slug = 'x3'$q$);

SELECT pg_temp.expect_error('slug must be lowercase-hyphen',
  $q$UPDATE post SET slug = 'AI Adventurist' WHERE slug = 'x3'$q$);

SELECT pg_temp.expect_error('admin_credential stores a scrypt hash, never a plain password',
  $q$UPDATE admin_credential SET password_hash = 'odyssey-dev'
     WHERE admin_user_id = '00000000-0000-4000-8000-000000000001'$q$);

SELECT pg_temp.expect_error('webtoon episode number is not negative (EP.0 is allowed)',
  $q$INSERT INTO webtoon_episode (series_id, episode_number, title, read_url)
     SELECT id, -1, '{"th":"x"}', 'https://example.com' FROM webtoon_series WHERE slug = 'the-boo-buddies'$q$);

SELECT pg_temp.expect_error('webtoon episode number unique per series',
  $q$INSERT INTO webtoon_episode (series_id, episode_number, title, read_url)
     SELECT id, 20, '{"th":"dup"}', 'https://example.com' FROM webtoon_series WHERE slug = 'the-boo-buddies'$q$);

-- ---- curated slots ----
SELECT pg_temp.expect_error('slot size is enforced',
  $q$INSERT INTO featured_item (slot_key, position, post_id) SELECT 'home.innovation', 3, id FROM post WHERE slug = 'cleara'$q$);

SELECT pg_temp.expect_error('slot only accepts posts from its section',
  $q$INSERT INTO featured_item (slot_key, position, post_id) SELECT 'discover.knowledge', 0, id FROM post WHERE slug = 'lifeverse'$q$);

SELECT pg_temp.expect_error('slot rejects webtoon unless accepts_webtoon',
  $q$INSERT INTO featured_item (slot_key, position, webtoon_episode_id) SELECT 'discover.knowledge', 0, id FROM webtoon_episode LIMIT 1$q$);

-- ---- hashtags = Knowledge chips ----
SELECT pg_temp.expect_error('hashtag must be a Knowledge chip',
  $q$INSERT INTO post_tag (post_id, category_id)
     SELECT (SELECT id FROM post WHERE slug = 'lifeverse'), id FROM category WHERE slug = 'executive-interview'$q$);

SELECT pg_temp.expect_error('only one section can be the hashtag source',
  $q$UPDATE category SET is_tag_source = true WHERE slug = 'story' AND parent_id IS NULL$q$);

SELECT pg_temp.expect_ok('Knowledge post own chip counts as its first hashtag',
  $q$DO $d$ BEGIN
       IF NOT EXISTS (SELECT 1 FROM v_post_tag t JOIN post p ON p.id = t.post_id
                      WHERE p.slug = 'the-future-is-human' AND t.slug = 'ai' AND t.is_primary)
       THEN RAISE EXCEPTION 'own chip missing from tags'; END IF;
     END $d$$q$);

-- ---- slug redirects ----
SELECT pg_temp.expect_ok('renaming a published post keeps the old slug as redirect',
  $q$DO $d$ BEGIN
       UPDATE post SET slug = 'lifeverse-2026' WHERE slug = 'lifeverse';
       UPDATE post SET slug = 'lifeverse-v3'   WHERE slug = 'lifeverse-2026';
       IF (SELECT count(*) FROM slug_redirect r JOIN post p ON p.id = r.post_id
           WHERE p.slug = 'lifeverse-v3' AND r.old_slug IN ('lifeverse', 'lifeverse-2026')) <> 2
       THEN RAISE EXCEPTION 'expected both old slugs to point at the post (no chain)'; END IF;
     END $d$$q$);

SELECT pg_temp.expect_ok('renaming a draft creates no redirect',
  $q$DO $d$ BEGIN
       UPDATE post SET slug = 'draft-portfolio-renamed' WHERE slug = 'draft-portfolio-example';
       IF EXISTS (SELECT 1 FROM slug_redirect WHERE old_slug = 'draft-portfolio-example')
       THEN RAISE EXCEPTION 'draft rename should not redirect'; END IF;
     END $d$$q$);

SELECT pg_temp.expect_ok('a new post may reuse an old slug, which then stops redirecting',
  $q$DO $d$ BEGIN
       INSERT INTO post (slug, category_id) SELECT 'unfading-love-5-awards', id FROM category WHERE slug = 'news-update';
       IF EXISTS (SELECT 1 FROM slug_redirect WHERE old_slug = 'unfading-love-5-awards')
       THEN RAISE EXCEPTION 'redirect should be released'; END IF;
     END $d$$q$);

-- ---- visibility ----
SELECT pg_temp.expect_ok('scheduled post is hidden until publish_at',
  $q$DO $d$ BEGIN
       UPDATE post SET publish_at = now() + interval '1 day' WHERE slug = 'lifeverse';
       IF EXISTS (SELECT 1 FROM v_post_public WHERE slug = 'lifeverse') THEN RAISE EXCEPTION 'visible too early'; END IF;
     END $d$$q$);

SELECT pg_temp.expect_ok('draft is not public',
  $q$DO $d$ BEGIN
       IF EXISTS (SELECT 1 FROM v_post_public WHERE slug = 'draft-portfolio-example') THEN RAISE EXCEPTION 'draft leaked'; END IF;
     END $d$$q$);

SELECT pg_temp.expect_ok('only newest episode is marked new',
  $q$DO $d$ BEGIN
       IF (SELECT count(*) FROM v_webtoon_episode_public WHERE is_latest) <> 1 THEN RAISE EXCEPTION 'is_latest count wrong'; END IF;
     END $d$$q$);

\o
-- ---- report ----
SELECT CASE WHEN ok THEN 'PASS' ELSE 'FAIL' END AS result, name, left(detail, 90) AS detail FROM t_result;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM t_result WHERE NOT ok) THEN RAISE EXCEPTION 'some rule tests failed'; END IF;
END $$;

ROLLBACK;
