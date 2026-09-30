-- =============================================================================
-- Odyssey Web — sample data taken from the design mockups
-- Run after schema.sql. Safe to use for frontend development and back-office
-- demos. Media rows point at placeholder storage keys (sample/...).
--
-- Note on locales: the mockups are written partly in English. That text is stored
-- under "th" because "th" is the site's default-locale version (what a visitor
-- sees without switching language), not a claim about the script used.
-- =============================================================================
BEGIN;

-- Seed-only helpers: deterministic ids so rows can reference each other by name.
CREATE FUNCTION pg_temp.mid(k text) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$ SELECT md5('media:' || k)::uuid $$;
CREATE FUNCTION pg_temp.cat(section text, sub text DEFAULT NULL) RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT c.id FROM category c
  WHERE (sub IS NULL AND c.parent_id IS NULL AND c.slug = section)
     OR (sub IS NOT NULL AND c.slug = sub AND c.parent_id = (SELECT id FROM category WHERE parent_id IS NULL AND slug = section))
$$;
CREATE FUNCTION pg_temp.l(th text, en text DEFAULT NULL) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN th IS NULL THEN NULL WHEN en IS NULL THEN jsonb_build_object('th', th) ELSE jsonb_build_object('th', th, 'en', en) END
$$;

-- -----------------------------------------------------------------------------
-- Users & authors
-- -----------------------------------------------------------------------------
INSERT INTO admin_user (id, email, display_name, role) VALUES
  ('00000000-0000-4000-8000-000000000001', 'admin@odyssey.local',  'Odyssey Admin',  'admin'),
  ('00000000-0000-4000-8000-000000000002', 'editor@odyssey.local', 'Odyssey Editor', 'editor');

-- Dev only: both seed accounts log in with the password "odyssey-dev".
INSERT INTO admin_credential (admin_user_id, password_hash) VALUES
  ('00000000-0000-4000-8000-000000000001', 'scrypt$16384$8$1$LyEKKeqjBiswpieXLUH2wg==$C7MYGSRPxNe2VejSiMCp1xoIDBW8sgpLKt+o/kqpeOCKVlOZCJCX1v2ov74GNyzwAH0+eUtTUN2J+Aru7LaBBQ=='),
  ('00000000-0000-4000-8000-000000000002', 'scrypt$16384$8$1$LyEKKeqjBiswpieXLUH2wg==$C7MYGSRPxNe2VejSiMCp1xoIDBW8sgpLKt+o/kqpeOCKVlOZCJCX1v2ov74GNyzwAH0+eUtTUN2J+Aru7LaBBQ==');

-- -----------------------------------------------------------------------------
-- Media (placeholders)
-- -----------------------------------------------------------------------------
INSERT INTO media (id, kind, storage_key, original_filename, mime_type, size_bytes, width, height, alt, uploaded_by)
SELECT pg_temp.mid(k), 'image', 'sample/' || k || '.jpg', k || '.jpg', 'image/jpeg', 250000, w, h,
       pg_temp.l(alt), '00000000-0000-4000-8000-000000000002'
FROM (VALUES
  ('ai-adventurist-cover', 1920, 1280, 'ผู้เข้าร่วม AI Adventurist 2026 ถ่ายภาพหมู่'),
  ('ai-adventurist-win-1', 1200,  800, 'ทีม Cleara รับรางวัลชนะเลิศ'),
  ('ai-adventurist-win-2', 1200,  800, 'ทีม Six Sense รับรางวัลรองชนะเลิศอันดับ 1'),
  ('ai-adventurist-win-3', 1200,  800, 'ทีม Apoller รับรางวัลรองชนะเลิศอันดับ 2'),
  ('ai-adventurist-g1',    1200,  800, 'บรรยากาศ Bootcamp'),
  ('ai-adventurist-g2',    1200,  800, 'เวที AI Adventurist 2026'),
  ('ai-adventurist-g3',    1200,  800, 'การนำเสนอผลงาน'),
  ('ai-adventurist-g4',    1200,  800, 'ภาพหมู่บนเวที'),
  ('ai-adventurist-g5',    1200,  800, 'Workshop'),
  ('ugt1-cover',           1200,  800, 'ไทยประกันชีวิตสนับสนุนการใช้ไฟฟ้าสีเขียว'),
  ('lifeverse-cover',      1200,  800, 'ไทยประกันชีวิต ไลฟ์เวิร์ส'),
  ('bdms-cover',           1200,  800, 'ไทยประกันชีวิต ผนึก BDMS'),
  ('unfading-love-cover',  1200,  800, 'โฆษณา รอยสักของแม่'),
  ('knowledge-1',          1200,  800, 'คนยืนมองอวกาศผ่านประตู'),
  ('knowledge-2',          1200,  800, 'มือสัมผัสวงแสง'),
  ('knowledge-3',          1200,  800, 'แผ่นกระจกสะท้อนแสง'),
  ('knowledge-4',          1200,  800, 'ประตูแสงหลายบาน'),
  ('knowledge-5',          1200,  800, 'We are all connected'),
  ('knowledge-6',          1200,  800, 'หุ่นยนต์ใส่แว่น VR'),
  ('story-chor-ee-tan',    1200,  800, 'Mr.Chor Ee Tan'),
  ('story-kean-hin-lim',   1200,  800, 'Mr.Kean Hin Lim'),
  ('story-boo-buddies',    1200,  800, 'นักวาดนั่งวาดการ์ตูนบนแท็บเล็ต'),
  ('story-tl52-shop',      1200,  800, 'คอลเลกชัน Shine Together'),
  ('vlog-1',                720, 1280, 'Vlog พักกลางวัน'),
  ('vlog-2',                720, 1280, 'Vlog เอานิ้วลงหมด'),
  ('vlog-3',                720, 1280, 'Vlog Sip & Share'),
  ('vlog-4',                720, 1280, 'Vlog Boot Camp Introvert Extrovert'),
  ('vlog-5',                720, 1280, 'Vlog คำนี้ได้ยินบ่อย'),
  ('innov-cleara',          900, 1200, 'ทีม Cleara'),
  ('innov-ai-platform',     900, 1200, 'AI Platform'),
  ('innov-athena',          900, 1200, 'Athena'),
  ('portfolio-1',          1002,  564, 'Customer feedback dashboard'),
  ('portfolio-2',          1000,  563, 'Data streams over a circuit board'),
  ('portfolio-3',          1000,  424, 'Hands assembling CRM gears'),
  ('portfolio-4',          1000,  500, 'Robotic hand and a medical cross'),
  ('portfolio-5',          1000,  668, 'Digital checklists replacing paper forms'),
  ('boo-buddies-logo',      800,  800, 'โลโก้ The Boo Buddies'),
  ('boo-buddies-ep17',     1200,  800, 'The Boo Buddies New Episode'),
  ('author-odyssey-team',   400,  400, 'Odyssey Team'),
  ('testi-ikk',             600,  600, 'Ikk Parada'),
  ('testi-fai',             600,  600, 'Fai Monsicha'),
  ('testi-korakit',         600,  600, 'Korakit Saelee'),
  ('testi-gunner',          600,  600, 'Gunner Suta')
) AS v(k, w, h, alt);

-- -----------------------------------------------------------------------------
-- Taxonomy
-- -----------------------------------------------------------------------------
INSERT INTO category (slug, name, description, allowed_formats, sort_order) VALUES
  ('news-update',        pg_temp.l('News & Update', 'News & Update'), NULL,                                        '{article}',                 10),
  ('odyssey-vlog',       pg_temp.l('Odyssey Vlog', 'Odyssey Vlog'),
                         pg_temp.l('Explore highlights from Odyssey activities and discover moments that inspire learning and connection.'),
                                                                                                                   '{vlog}',                    20),
  ('story',              pg_temp.l('Story in Thai Life Insurance', 'Story in Thai Life Insurance'), NULL,          '{article,video_interview}', 30),
  ('knowledge',          pg_temp.l('Knowledge', 'Knowledge'), NULL,                                                '{article}',                 40),
  ('innovation-project', pg_temp.l('Innovation Projects', 'Innovation Projects'), NULL,                            '{article}',                 50),
  ('portfolio',          pg_temp.l('Portfolios', 'Portfolios'), NULL,                                              '{article}',                 60);

INSERT INTO category (parent_id, slug, name, allowed_formats, sort_order)
SELECT pg_temp.cat('story'), slug, pg_temp.l(name, name), fmts::post_format[], ord
FROM (VALUES
  ('executive-interview', 'Executive interview', '{video_interview}', 10),
  ('our-story',           'The our story',       '{article}',         20)
) v(slug, name, fmts, ord);

INSERT INTO category (parent_id, slug, name, sort_order)
SELECT pg_temp.cat('knowledge'), slug, pg_temp.l(name, name), ord
FROM (VALUES
  ('ai',                   'AI',                     10),
  ('technology',           'Technology',             20),
  ('insuretech',           'Insuretech',             30),
  ('innovation-culture',   'Innovation Culture',     40),
  ('career-skill-growth',  'Career & Skill Growth',  50),
  ('experiences',          'Experiences',            60),
  ('creative',             'Creative',               70),
  ('sustainability-tech',  'Sustainability & Tech',  80)
) v(slug, name, ord);

-- Knowledge chips are also the hashtag vocabulary.
UPDATE category SET is_tag_source = true WHERE parent_id IS NULL AND slug = 'knowledge';

INSERT INTO author (slug, name, avatar_media_id) VALUES
  ('odyssey-team', pg_temp.l('Odyssey Team', 'Odyssey Team'), pg_temp.mid('author-odyssey-team'));

-- -----------------------------------------------------------------------------
-- Posts
-- -----------------------------------------------------------------------------

-- News & Update — the fully built detail page from the mockup
INSERT INTO post (slug, format, category_id, status, publish_at, title, preview, cover_media_id, author_id, created_by, body)
VALUES (
  'ai-adventurist-2026', 'article', pg_temp.cat('news-update'), 'published', '2026-07-03 10:00+07',
  pg_temp.l('AI Adventurist 2026'),
  pg_temp.l('AI Adventurist ran from January to July 2026 — a 9-day AI & Design Thinking journey structured as Learn → Build → Test → Pitch. It engaged 40 participants across 3 business functions (28 departments) in cross-functional teams.'),
  pg_temp.mid('ai-adventurist-cover'),
  (SELECT id FROM author WHERE slug = 'odyssey-team'),
  '00000000-0000-4000-8000-000000000002',
  jsonb_build_object('th', jsonb_build_array(
    jsonb_build_object('type','heading','level',2,'children',jsonb_build_array(jsonb_build_object('text','THE PROGRAM'))),
    jsonb_build_object('type','paragraph','children',jsonb_build_array(jsonb_build_object('text',
      'AI Adventurist ran from January to July 2026 — a 9-day AI & Design Thinking journey structured as Learn → Build → Test → Pitch. It engaged 40 participants across 3 business functions (28 departments) in cross-functional teams, moving them from foundational training through hands-on prototyping to a final Bootcamp showcase judged by a panel.'))),
    jsonb_build_object('type','heading','level',4,'children',jsonb_build_array(jsonb_build_object('text','WHAT WAS DELIVERED'))),
    jsonb_build_object('type','list','style','bullet','items',jsonb_build_array(
      jsonb_build_array(jsonb_build_object('text','7 AI prototypes built on real business use cases, from claims automation to AI voice agents — all with practical implementation potential')),
      jsonb_build_array(jsonb_build_object('text','3 winning teams recognized for innovation, business impact, and feasibility (Cleara · Six Sense · Apoller)')),
      jsonb_build_array(jsonb_build_object('text','A concluding Prototype Showcase & Pitching Session to leadership and judges')))),
    jsonb_build_object('type','image_row','media_ids',jsonb_build_array(pg_temp.mid('ai-adventurist-win-1'), pg_temp.mid('ai-adventurist-win-2'), pg_temp.mid('ai-adventurist-win-3'))),
    jsonb_build_object('type','section','title','The winner','blocks',jsonb_build_array(
      jsonb_build_object('type','heading','level',4,'children',jsonb_build_array(jsonb_build_object('text','1st Cleara','bold',true))),
      jsonb_build_object('type','list','style','bullet','items',jsonb_build_array(
        jsonb_build_array(jsonb_build_object('text','Develop an AI-powered data pipeline to standardize and process customer medical data into a unified medical database.')),
        jsonb_build_array(jsonb_build_object('text','Enable enterprise-wide use across Underwriting, Claims, Product Development, Fraud Monitoring, and other business functions.')))),
      jsonb_build_object('type','heading','level',4,'children',jsonb_build_array(jsonb_build_object('text','2nd Six Sense','bold',true))),
      jsonb_build_object('type','list','style','bullet','items',jsonb_build_array(
        jsonb_build_array(jsonb_build_object('text','“Nong Skye,” an AI Voice Agent available 24/7 through the Call Center.')),
        jsonb_build_array(jsonb_build_object('text','Reduces call waiting times and securely handles both general and personalized customer inquiries.')))),
      jsonb_build_object('type','heading','level',4,'children',jsonb_build_array(jsonb_build_object('text','3rd Apoller','bold',true))),
      jsonb_build_object('type','list','style','bullet','items',jsonb_build_array(
        jsonb_build_array(jsonb_build_object('text','Enhance LINE OA AI Chat with LLM-powered personalization.')),
        jsonb_build_array(jsonb_build_object('text','Reduce drop-off with instant premium estimates.')),
        jsonb_build_array(jsonb_build_object('text','Leverage conversation history for contextual engagement.')),
        jsonb_build_array(jsonb_build_object('text','Generate AI insights to continuously optimize customer interactions.')))))
    )
  ))
);

INSERT INTO post_media (post_id, position, media_id)
SELECT (SELECT id FROM post WHERE slug = 'ai-adventurist-2026'), n - 1, pg_temp.mid('ai-adventurist-g' || n)
FROM generate_series(1, 5) n;

INSERT INTO post_tag (post_id, category_id)
SELECT (SELECT id FROM post WHERE slug = 'ai-adventurist-2026'), pg_temp.cat('knowledge', t)
FROM unnest(ARRAY['technology', 'creative', 'sustainability-tech']) t;

INSERT INTO post_stat (post_id, view_count)
SELECT id, 165 FROM post WHERE slug = 'ai-adventurist-2026';

-- Other news, knowledge and story articles (card-level data)
INSERT INTO post (slug, format, category_id, status, publish_at, title, preview, cover_media_id, author_id)
SELECT slug, 'article', pg_temp.cat(sec, sub), 'published', '2026-08-08 09:00+07'::timestamptz - (ord || ' minutes')::interval,
       pg_temp.l(title), pg_temp.l(preview), pg_temp.mid(cover), (SELECT id FROM author WHERE slug = 'odyssey-team')
FROM (VALUES
  (1, 'utility-green-tariff-ugt1', 'news-update', NULL, 'Utility Green Tariff 1 (UGT1)',
      'ยกระดับการดำเนินธุรกิจควบคู่กับการดูแลสิ่งแวดล้อม ด้วยการใช้ไฟฟ้าสีเขียวแบบไม่เจาะจงแหล่งที่มา ภายในอาคารไทยประกันชีวิต สำนักงานใหญ่', 'ugt1-cover'),
  (2, 'lifeverse', 'news-update', NULL, 'ไลฟ์เวิร์ส',
      'ประกันชีวิต ไลฟ์เวิร์ส กรมธรรม์เดียว ที่ตอบโจทย์ทุกความต้องการของคุณ', 'lifeverse-cover'),
  (3, 'thai-life-bdms-partnership', 'news-update', NULL, 'ไทยประกันชีวิต เดินหน้ายกระดับประสบการณ์การดูแลที่มากกว่าการประกันชีวิต',
      'ไทยประกันชีวิตผนึก BDMS เติมเต็มการดูแลทุกช่วงชีวิต ส่งมอบสิทธิพิเศษด้านสุขภาพแก่ลูกค้า', 'bdms-cover'),
  (4, 'unfading-love-5-awards', 'news-update', NULL, 'โฆษณาไทยประกันชีวิต "รอยสักของแม่" คว้า 5 รางวัลใหญ่ จาก 3 เวทีประกวดโฆษณาระดับโลก',
      'บริษัท ไทยประกันชีวิต จำกัด (มหาชน) ผู้บุกเบิกการสร้างแบรนด์ผ่านภาพยนตร์โฆษณา ภายใต้แนวคิดการตระหนักถึงคุณค่าของชีวิต', 'unfading-love-cover'),
  (5, 'how-curiosity-shapes-better-ideas', 'knowledge', 'innovation-culture', 'How Curiosity Shapes Better Ideas',
      'แรงบันดาลใจที่ดีที่สุด มักเริ่มจากคำถามง่าย ๆ ที่ยังไม่มีคำตอบ ความสงสัยจึงเป็นพลังที่ผลักให้เราเดินไปสู่สิ่งใหม่', 'knowledge-1'),
  (6, 'why-collaboration-beats-lone-genius', 'knowledge', 'career-skill-growth', 'Why Collaboration Beats Lone Genius',
      'นวัตกรรมไม่ได้เกิดจากคนเก่งเพียงคนเดียว แต่เกิดจากทีมที่เปิดใจ แลกเปลี่ยน และเสริมพลังกันจนเกิดไอเดียที่ใหญ่กว่าเดิม', 'knowledge-2'),
  (7, 'start-before-youre-ready', 'knowledge', 'experiences', 'Start Before You''re Ready: The Future Belongs to Action Takers Blog',
      'ไม่จำเป็นต้องพร้อม 100% ก่อนจะเริ่ม เพราะความสำเร็จมักมาจากการลงมือก่อนเรียนรู้ทีหลัง และปรับปรุงระหว่างทาง', 'knowledge-3'),
  (8, 'how-failing-fast-leads-to-growth', 'knowledge', 'innovation-culture', 'How Failing Fast Leads to Growth',
      'ความผิดพลาดไม่ใช่จุดจบ แต่คือข้อมูลสำคัญที่ช่วยให้เราพัฒนาเร็วขึ้น ยิ่งกล้าลอง ยิ่งเร็วขึ้นหนึ่งก้าวเสมอ', 'knowledge-4'),
  (9, 'the-power-of-small-starts', 'knowledge', 'creative', 'The Power of Small Starts: Why Your First Step Matters',
      'ไอเดียดีมีค่าเสมอ แต่พลังที่แท้จริงเกิดขึ้นเมื่อถูกนำไปใช้จริง ลงมือเล็ก ๆ วันนี้ อาจสร้างความเปลี่ยนแปลงใหญ่ในวันหน้า', 'knowledge-5'),
  (10,'the-future-is-human', 'knowledge', 'ai', 'The Future Is Human: Why Empathy Drives Better Innovation',
      'ในโลกที่เทคโนโลยีพัฒนาเร็วขึ้นทุกวัน ความเข้าใจมนุษย์คือหัวใจสำคัญของนวัตกรรม เพราะทุกการออกแบบเริ่มต้นจากคนจริง ๆ', 'knowledge-6'),
  (11,'the-boo-buddies-webtoon', 'story', 'our-story', 'The boo buddies Webtoon',
      'Discover the inspiration behind the characters and explore how ideas evolve into compelling Webtoon stories.', 'story-boo-buddies'),
  (12,'inspiration-behind-tl-52-shop', 'story', 'our-story', 'The Inspiration Behind the TL 52 Shop Collection',
      'Explore the inspiration, design process, and creative thinking behind the Shine Together Collection.', 'story-tl52-shop')
) v(ord, slug, sec, sub, title, preview, cover);

-- Executive interviews
INSERT INTO post (slug, format, category_id, status, publish_at, title, preview, cover_media_id,
                  video_url, interviewee_name, interviewee_title)
VALUES
  ('shaping-the-future-with-ai', 'video_interview', pg_temp.cat('story', 'executive-interview'), 'published', '2026-08-08 10:00+07',
   pg_temp.l('Shaping the Future with AI'), pg_temp.l('How our vision for AI empowers people, transforms work, and creates lasting value.'),
   pg_temp.mid('story-chor-ee-tan'), 'https://m.youtube.com/watch?v=oL1HDABbhc0',
   pg_temp.l('Mr.Chor Ee Tan'), pg_temp.l('Senior Executive Vice President and Chief Strategy and Innovation Officer')),
  ('vision-to-impact', 'video_interview', pg_temp.cat('story', 'executive-interview'), 'published', '2026-08-08 08:00+07',
   pg_temp.l('Vision to Impact'), NULL,
   pg_temp.mid('story-kean-hin-lim'), 'https://www.youtube.com/watch?v=EXAMPLE002',
   pg_temp.l('Mr.Kean Hin Lim'), pg_temp.l('President'));

-- Odyssey Vlog (TikTok)
INSERT INTO post (slug, format, category_id, status, publish_at, title, cover_media_id, external_url, like_count)
-- 3–5 are real clips on @thailifeinsurance (titles from their captions); 1–2
-- are placeholders with made-up ids, kept as drafts so they never go live.
SELECT 'vlog-' || n, 'vlog', pg_temp.cat('odyssey-vlog'),
       (CASE WHEN n <= 2 THEN 'draft' ELSE 'published' END)::content_status,
       '2026-08-01 12:00+07'::timestamptz + (n || ' days')::interval,
       pg_temp.l(t), pg_temp.mid('vlog-' || n), url, 123
FROM (VALUES
  (1, 'พักกลางวันแบบนี้ ทำอะไรกันนะ', 'https://www.tiktok.com/@odyssey/video/7400000000000000001'),
  (2, 'เอานิ้วลงหมด ถ้าคุณมีนิสัยแบบ odyssey', 'https://www.tiktok.com/@odyssey/video/7400000000000000002'),
  (3, 'วางแผนใช้ชีวิต อยู่ครบสัญญารับเงินก้อน เพื่อใช้ชีวิตได้ตามใจไหวต่อไป', 'https://www.tiktok.com/@thailifeinsurance/video/7680773837201591572'),
  (4, 'ทำตามหัวหน้าแล้วจะดีเอง ชีวิตดี แฮปปี้ด้วย ไทยประกันชีวิต แฮปปี้มีเงินใช้', 'https://www.tiktok.com/@thailifeinsurance/video/7687927674609683733'),
  (5, '5 สิ่งที่พนักงานออฟฟิศมีแล้วคุ้มแน่นอน สิ่งสำคัญคือ ประกันสุขภาพ ไทยประกันชีวิต Health Fit DD', 'https://www.tiktok.com/@thailifeinsurance/video/7688275536145042708')
) v(n, t, url);

-- Innovation projects
INSERT INTO post (slug, format, category_id, status, publish_at, title, preview, cover_media_id)
VALUES
  ('cleara', 'article', pg_temp.cat('innovation-project'), 'published', '2026-07-10 09:00+07',
   pg_temp.l('Cleara'), pg_temp.l('Build an AI-powered pipeline that standardizes customer medical data into a unified medical database.'), pg_temp.mid('innov-cleara')),
  ('ai-platform', 'article', pg_temp.cat('innovation-project'), 'published', '2026-07-09 09:00+07',
   pg_temp.l('AI Platform'), pg_temp.l('A hands-on space to experiment with AI tools, discover new possibilities, and build practical solutions.'), pg_temp.mid('innov-ai-platform')),
  ('athena', 'article', pg_temp.cat('innovation-project'), 'published', '2026-07-08 09:00+07',
   pg_temp.l('Athena'), pg_temp.l('Adaptive Twin-based Hypothetical Engine for Navigation & Analysis'), pg_temp.mid('innov-athena'));

-- Our Portfolios (Figma 591:10155). Same day on purpose; the minutes keep
-- the design's order, since the listing sorts by publish_at.
INSERT INTO post (slug, format, category_id, status, publish_at, title, preview, cover_media_id)
VALUES
  ('voice-of-customer', 'article', pg_temp.cat('portfolio'), 'published', '2026-08-08 09:05+07',
   pg_temp.l('Voice of Customer'), pg_temp.l('Collecting and analyzing customer feedback to identify opportunities for service improvement and innovation.'), pg_temp.mid('portfolio-1')),
  ('process-automation', 'article', pg_temp.cat('portfolio'), 'published', '2026-08-08 09:04+07',
   pg_temp.l('Process Automation'), pg_temp.l('Leveraging automation technologies to simplify repetitive tasks, improve operational accuracy, and increase productivity.'), pg_temp.mid('portfolio-2')),
  ('smart-customer-insights', 'article', pg_temp.cat('portfolio'), 'published', '2026-08-08 09:03+07',
   pg_temp.l('Smart Customer Insights'), pg_temp.l('Transforming customer data into actionable insights that empower teams to deliver more personalized services and better business decisions.'), pg_temp.mid('portfolio-3')),
  ('ai-claims-assistant', 'article', pg_temp.cat('portfolio'), 'published', '2026-08-08 09:02+07',
   pg_temp.l('AI Claims Assistant'), pg_temp.l('An AI-powered assistant designed to streamline the claims process, enabling faster responses, reducing manual tasks, and improving customer experience.'), pg_temp.mid('portfolio-4')),
  ('paperless-operations', 'article', pg_temp.cat('portfolio'), 'published', '2026-08-08 09:01+07',
   pg_temp.l('Paperless Operations'), pg_temp.l('Driving operational efficiency by digitizing internal workflows and reducing paper-based processes across the organization.'), pg_temp.mid('portfolio-5'));

-- Extra hashtag on a Knowledge post (its own chip "AI" is already its first tag)
INSERT INTO post_tag (post_id, category_id)
SELECT id, pg_temp.cat('knowledge', 'creative') FROM post WHERE slug = 'the-future-is-human';

-- Slug renamed after publishing → old link is kept as a redirect automatically
UPDATE post SET slug = 'unfading-love-wins-5-awards' WHERE slug = 'unfading-love-5-awards';

-- A draft, to show that drafts may be incomplete and stay invisible
INSERT INTO post (slug, format, category_id, status, title)
VALUES ('draft-portfolio-example', 'article', pg_temp.cat('portfolio'), 'draft', pg_temp.l('ตัวอย่างผลงาน (ร่าง)'));

-- -----------------------------------------------------------------------------
-- Webtoon
-- -----------------------------------------------------------------------------
INSERT INTO webtoon_series (slug, title, tagline, logo_media_id, cover_media_id, home_url, status, category_id)
VALUES ('the-boo-buddies', pg_temp.l('The Boo Buddies', 'The Boo Buddies'),
        pg_temp.l('Read Comment and Play — let''s join The boo buddies Universe'),
        pg_temp.mid('boo-buddies-logo'), pg_temp.mid('boo-buddies-ep17'),
        'https://www.webtoons.com/example/the-boo-buddies', 'published', pg_temp.cat('knowledge'));

INSERT INTO webtoon_episode (series_id, episode_number, title, preview, read_url, status, publish_at)
SELECT (SELECT id FROM webtoon_series WHERE slug = 'the-boo-buddies'), n, pg_temp.l(t), pg_temp.l(p),
       'https://www.webtoons.com/example/the-boo-buddies/ep-' || n, 'published',
       '2026-08-08 09:00+07'::timestamptz - ((20 - n) * 7 || ' days')::interval
FROM (VALUES
  (17, 'ข้อมูลมีค่า อย่าปล่อยให้รั่วไหล', 'ข้อมูลมีค่า อย่าปล่อยให้รั่วไหล'),
  (18, 'คดีถุงกล้วยทอดปริศนา', NULL),
  (19, 'ภารกิจกู้ชีพ... มนุษย์ (หมด) ไฟ', NULL),
  (20, 'คาร์บอน คาใจ', NULL)
) v(n, t, p);

-- -----------------------------------------------------------------------------
-- Testimonials
-- -----------------------------------------------------------------------------
INSERT INTO testimonial (person_name, team, quote, photo_media_id, accent_color, sort_order, status) VALUES
  (pg_temp.l('Ikk Parada'),     pg_temp.l('Corporate Strategy Team'),
   pg_temp.l('Odyssey inspires a culture of action — encouraging people to try, learn, and turn ideas into meaningful impact for the company.'),
   pg_temp.mid('testi-ikk'), '#E8B4C8', 10, 'published'),
  (pg_temp.l('Fai Monsicha'),   pg_temp.l('Customer Relationship Management'),
   pg_temp.l('Empowered people, united in driving organizational success together.'),
   pg_temp.mid('testi-fai'), '#A8D5BA', 20, 'published'),
  (pg_temp.l('Korakit Saelee'), pg_temp.l('Innovation Hub & Digital Solutions Team'),
   pg_temp.l('Encourages people to challenge conventions, learn from experimentation, and work across boundaries to unlock new opportunities.'),
   pg_temp.mid('testi-korakit'), '#9FD3F5', 30, 'published'),
  (pg_temp.l('Gunner Suta'),    pg_temp.l('IT Strategic Management And Planning'),
   pg_temp.l('One team, bold ideas, real action - breaking barriers and making real impact happen.'),
   pg_temp.mid('testi-gunner'), '#FBEBC0', 40, 'published');

-- -----------------------------------------------------------------------------
-- Curated slots (defined by developers) and what is placed in them (editors)
-- -----------------------------------------------------------------------------
INSERT INTO featured_slot (key, label, max_items, section_category_id, accepts_webtoon, description) VALUES
  ('home.discover',       'Home › Discover (ใหญ่ 1 + เล็ก 2)',    3, NULL,                           true,  'position 0 = large card on the left'),
  ('home.innovation',     'Home › Innovation project',           3, pg_temp.cat('innovation-project'), false, NULL),
  ('discover.news',       'Discover › News & Update',            3, pg_temp.cat('news-update'),        false, 'position 0 = large card'),
  ('discover.vlog',       'Discover › Odyssey Vlog',            10, pg_temp.cat('odyssey-vlog'),       false, 'carousel order'),
  ('discover.story',      'Discover › Story in Thai Life Insurance', 2, pg_temp.cat('story'),          false, NULL),
  ('discover.knowledge',  'Discover › Knowledge',                3, pg_temp.cat('knowledge'),          false, NULL);

INSERT INTO featured_item (slot_key, position, post_id, webtoon_episode_id) VALUES
  ('home.discover', 0, (SELECT id FROM post WHERE slug = 'ai-adventurist-2026'), NULL),
  ('home.discover', 1, NULL, (SELECT e.id FROM webtoon_episode e JOIN webtoon_series s ON s.id = e.series_id
                              WHERE s.slug = 'the-boo-buddies' AND e.episode_number = 17)),
  ('home.discover', 2, (SELECT id FROM post WHERE slug = 'shaping-the-future-with-ai'), NULL),
  ('home.innovation', 0, (SELECT id FROM post WHERE slug = 'cleara'), NULL),
  ('home.innovation', 1, (SELECT id FROM post WHERE slug = 'ai-platform'), NULL),
  ('home.innovation', 2, (SELECT id FROM post WHERE slug = 'athena'), NULL),
  ('discover.story', 0, (SELECT id FROM post WHERE slug = 'shaping-the-future-with-ai'), NULL),
  ('discover.story', 1, (SELECT id FROM post WHERE slug = 'the-boo-buddies-webtoon'), NULL);
-- discover.news / discover.vlog / discover.knowledge are left empty on purpose:
-- the frontend falls back to the latest posts of the slot's section.

COMMIT;
