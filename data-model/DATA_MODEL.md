# Odyssey Web: Content Data Model (v0.2, MVP)

เอกสารนี้อธิบายว่าข้อมูลของเว็บ Odyssey ถูกจัดเก็บอย่างไร ออกแบบแบบนี้เพราะอะไร และแต่ละหน้าดึงข้อมูลส่วนไหนไปใช้ ใช้เป็นหลักในการสร้างหลังบ้าน (back office) API และหน้าบ้าน

- โครงสร้างจริงอยู่ที่ `schema.sql` (PostgreSQL 16) **ถ้าเอกสารนี้กับ schema.sql ขัดกัน ให้ถือ schema.sql เป็นหลัก** แล้วแก้เอกสารนี้ตาม
- โครงสร้างเนื้อหาบทความอยู่ที่ `body-blocks.schema.json`
- query ของแต่ละหน้าอยู่ที่ `queries.sql` ส่วนกฎที่ต้องไม่พังอยู่ที่ `tests.sql`

---

## 1. หลักการออกแบบ

| หลักการ | ทำไม |
|---|---|
| **ไม่ผูกกับ CMS ตัวไหน** | ตอนนี้ทำ MVP ก่อน แล้วจะย้ายเข้าระบบใหญ่ภายหลัง model นี้แปลงไป Strapi, Directus, Payload หรือ API ของระบบใหญ่ได้ตรงๆ (ดูหัวข้อ 9) |
| **Content ทุกชิ้นที่ขึ้นเป็นการ์ดคือ `post`** | หน้า Discover, Related และ Tag ดึงข้ามหมวดได้ด้วย query เดียว |
| **แยก 2 มิติออกจากกัน** | `category` บอกว่า content อยู่หน้าไหนและ chip ไหน ส่วน `format` บอกว่าฟอร์มหลังบ้านมี field อะไร |
| **ID เป็น UUID และ URL ใช้ `slug`** | ย้ายระบบแล้วลิงก์และ relation ยังใช้ได้ |
| **ข้อความหลายภาษาเก็บเป็น JSONB `{"th": "...", "en": "..."}`** | 1 content = 1 row ไม่ต้องมีตาราง translation แยก โดย `th` เป็นภาษาหลักและบังคับกรอกตอน publish |
| **Body เก็บเป็น JSON blocks ไม่ใช่ HTML** | render ได้ทั้งเว็บและแอป แปลงเข้าระบบอื่นได้ด้วยสคริปต์ และ AI อ่าน/เขียนได้ง่าย |
| **ไฟล์เก็บแค่ `storage_key`** | URL จริงคือ `CDN_BASE_URL + "/" + storage_key` ถ้าเปลี่ยน CDN หรือ bucket ก็ไม่ต้องแก้ข้อมูล |
| **Draft กรอกไม่ครบได้ แต่ Published ต้องครบ** | editor บันทึกงานค้างไว้ได้ แต่ข้อมูลที่ขึ้นเว็บไม่มีทางขาด (บังคับด้วย CHECK constraint) |
| **กฎสำคัญบังคับที่ DB** | ไม่ว่าจะเขียนผ่านหลังบ้าน, script หรือ AI ก็ทำข้อมูลพังไม่ได้ |

---

## 2. ERD

```mermaid
erDiagram
  category ||--o{ category : "parent (section → chip)"
  category ||--o{ post : "filed under (leaf only)"
  author   ||--o{ post : writes
  media    ||--o{ post : "cover"
  post     ||--o{ post_media : gallery
  media    ||--o{ post_media : ""
  post     ||--o{ post_tag : "hashtags"
  category ||--o{ post_tag : "Knowledge chip = hashtag"
  post     ||--o{ slug_redirect : "old slugs"
  post     ||--o| post_stat : "view count"
  webtoon_series ||--o{ webtoon_episode : has
  featured_slot  ||--o{ featured_item : contains
  post           ||--o{ featured_item : "picked"
  webtoon_episode ||--o{ featured_item : "picked"
  media ||--o{ testimonial : photo
  admin_user ||--o{ post : "created_by / updated_by"
  admin_user ||--o{ content_revision : ""
  admin_user ||--o| admin_credential : "password"

  category { uuid id PK
    uuid parent_id FK
    slug slug
    jsonb name
    post_format[] allowed_formats
    int sort_order }
  post { uuid id PK
    slug slug UK
    post_format format
    uuid category_id FK
    content_status status
    timestamptz publish_at
    jsonb title
    jsonb preview
    jsonb body
    uuid cover_media_id FK }
  media { uuid id PK
    media_kind kind
    text storage_key UK
    int width
    int height
    jsonb alt }
  webtoon_episode { uuid id PK
    uuid series_id FK
    int episode_number
    jsonb title
    text read_url }
  featured_slot { text key PK
    int max_items
    uuid section_category_id FK
    bool accepts_webtoon }
  featured_item { uuid id PK
    text slot_key FK
    int position
    uuid post_id FK
    uuid webtoon_episode_id FK }
```

มีทั้งหมด 15 ตาราง และ 4 view สำหรับหน้าบ้าน (`v_post_public`, `v_post_tag`, `v_webtoon_episode_public`, `v_card`)

---

## 3. Content type ใน diagram เก็บไว้ที่ไหน

| Content type (diagram) | ตาราง | `category` (section › chip) | `format` |
|---|---|---|---|
| News & Update | `post` | `news-update` | `article` |
| Executive interview | `post` | `story › executive-interview` | `video_interview` |
| The our story | `post` | `story › our-story` | `article` |
| Knowledge Content | `post` | `knowledge › ai / technology / …` (8 chip) | `article` |
| Odyssey activity (Vlog) | `post` | `odyssey-vlog` | `vlog` |
| Our Portfolios | `post` | `portfolio` | `article` |
| Innovation project | `post` | `innovation-project` | `article` |
| Webtoon | `webtoon_series` + `webtoon_episode` | `webtoon_series.category_id` = `knowledge` (ใช้เป็นป้ายอย่างเดียว) | — |
| Testimonial *(มีใน mockup Home แต่ไม่มีใน diagram)* | `testimonial` | — | — |

> **เปลี่ยนจากที่เคยเสนอ:** ก่อนหน้านี้ผมเสนอให้ Portfolio และ Innovation project แยก collection แต่พอดู field จริงแล้วเป็น subset ของ article ทั้งคู่ จึงรวมเป็น `post` แล้วแยกด้วย section แทน ถ้าวันหน้า Innovation project ต้องมี field เฉพาะเพิ่ม (เช่น ทีม, สถานะโปรเจกต์, ลิงก์ demo) ให้เพิ่มเป็น `format = 'project'` พร้อม column ที่ใช้เฉพาะ format นั้น ตามแบบเดียวกับ `video_interview`

**Field จาก diagram ที่ไม่ได้เก็บ**
- *Share to social*: เป็นปุ่มฝั่งหน้าบ้าน ไม่ต้องมี field
- *View Count*: เก็บใน `post_stat` ระบบเป็นคนเขียน editor แก้ไม่ได้
- *Number of Episode*: คำนวณจากจำนวนแถวใน `webtoon_episode`

---

## 4. ตาราง

คำอธิบายรายคอลัมน์ฉบับเต็มอยู่ใน `COMMENT ON` ของ `schema.sql` ส่วนนี้สรุปเฉพาะที่ต้องรู้

### 4.1 `post`: ตารางหลัก

| Column | Type | บังคับเมื่อ | คืออะไร / ตรงกับ mockup |
|---|---|---|---|
| `slug` | slug | เสมอ | URL `/discover/<section>/<slug>` ใช้ a-z 0-9 และ `-` ถ้าหัวข้อเป็นไทย editor ต้องตั้ง slug เป็นอังกฤษเอง |
| `format` | enum | เสมอ | `article` / `video_interview` / `vlog` |
| `category_id` | FK | เสมอ | ต้องเป็น **leaf** (chip หรือ section ที่ไม่มี chip) |
| `status` | enum | เสมอ | `draft` / `published` / `archived` |
| `publish_at` | timestamptz | published | วันที่บนการ์ด ใช้เป็นตัวเรียง ถ้าตั้งเป็นเวลาในอนาคต = ตั้งเวลา publish |
| `title` | L-text | published (ยกเว้น vlog) | หัวข้อ |
| `preview` | L-text | — | ข้อความสั้นบนการ์ด |
| `body` | L-blocks | — | เนื้อหา (ดูหัวข้อ 5) ส่วน vlog ต้องเป็น NULL |
| `cover_media_id` | FK media | published | รูปปก |
| `author_id` | FK author | — | "AUTHOR: Odyssey Team" |
| `cover_video_media_id` | FK media | — | *interview*: คลิปวนแทนรูปปก |
| `video_url` | https | published interview | *interview*: คลิปเต็ม |
| `interviewee_name` / `_title` | L-text | published interview (name) | *interview*: การ์ดโชว์ "Mr.Chor Ee Tan (Senior Executive Vice President…)" แทน preview |
| `external_url` | https | published vlog | *vlog*: ลิงก์ TikTok |
| `like_count` | int | — | *vlog*: ♡ 123 กรอกเองเพราะ TikTok ไม่มี API ให้ |
| `seo_title` / `seo_description` | L-text | — | ถ้าว่างใช้ title / preview แทน |
| `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at` | | | audit + soft delete |

L-text = `{"th": string, "en"?: string}` ส่วน L-blocks = `{"th": Block[], "en"?: Block[]}`

ตารางที่ผูกกับ post:
- `post_media`: gallery "Pictures" (carousel ท้ายบทความ) เรียงด้วย `position` ส่วนรูปในเนื้อหาอ้างผ่าน body block แทน
- `post_tag`: hashtag เพิ่มเติมของโพสต์ **ค่าที่ใส่ได้คือ chip ของ Knowledge เท่านั้น** (ดู 4.2) ถ้าโพสต์อยู่ใน Knowledge อยู่แล้ว chip ของโพสต์นั้นนับเป็น hashtag ตัวแรกให้อัตโนมัติ ไม่ต้องใส่ซ้ำ ใช้ `v_post_tag` เพื่อดู hashtag ทั้งหมดของโพสต์
- `post_stat`: view count ที่ backend flush มาจาก counter (เช่น Valkey `INCR`) ไม่เขียนลง `post` ตรงๆ เพื่อไม่ให้ `updated_at` เปลี่ยนทุกครั้งที่มีคนเปิดหน้า

### 4.2 `category`: section และ chip

ต้นไม้ 2 ชั้น
- **root** (`parent_id IS NULL`) = section = หน้า listing หนึ่งหน้า
- **child** = chip กรองบนหน้านั้น

| Section | Chips | `allowed_formats` |
|---|---|---|
| `news-update` | — | article |
| `odyssey-vlog` | — | vlog |
| `story` | `executive-interview` (video_interview), `our-story` (article) | article, video_interview |
| `knowledge` | ai, technology, insuretech, innovation-culture, career-skill-growth, experiences, creative, sustainability-tech | article |
| `innovation-project` | — | article |
| `portfolio` | — | article |

- `name` คือข้อความบน chip และบน breadcrumb ส่วน `description` คือ subtitle ของ section เช่น "Explore highlights from Odyssey activities…"
- `sort_order` คือลำดับ chip ถ้า marketing จะเพิ่ม, เปลี่ยนชื่อ หรือเรียงใหม่ ทำได้ในหลังบ้านโดยไม่ต้อง deploy
- `allowed_formats` ใช้คุมฟอร์ม เมื่อ editor เลือก category แล้ว หลังบ้านจะรู้ว่าต้องโชว์ฟอร์มแบบไหน ถ้ามีได้แบบเดียวก็ไม่ต้องให้เลือก format เลย
- **ป้ายบนการ์ด** (เช่น "Knowledge", "Executive interview") = ชื่อของ category ที่โพสต์อยู่ ใช้ `v_post_public.card_label` ป้าย "Odyssey activity" ในหน้า detail ของข่าวก็คือ section News & Update (ดูหัวข้อ 10)
- **Chip ของ Knowledge คือ hashtag ชุดเดียวกัน** section `knowledge` ตั้ง `is_tag_source = true` ไว้ (มีได้แค่ section เดียว) ดังนั้น
  - #Technology บนโพสต์ข่าว = chip "Technology" ของ Knowledge
  - โพสต์ใน Knowledge อยู่ได้ 1 chip (หมวดหลัก) แต่ติด hashtag เพิ่มได้หลายตัวจากชุดเดียวกัน
  - ถ้าต้องการ hashtag ใหม่ ให้เพิ่ม chip ใน Knowledge ซึ่ง chip นั้นจะโผล่บนหน้า Knowledge ด้วย ไม่มี tag ลอยๆ นอกลิสต์นี้

### 4.3 อื่นๆ

| ตาราง | ใช้ทำอะไร |
|---|---|
| `author` | ชื่อผู้เขียนท้ายบทความ ไม่ใช่บัญชี login |
| `media` | ไฟล์ทุกไฟล์ที่อัปโหลด มี width/height (บังคับสำหรับรูป), alt (L-text) และ checksum (กันอัปไฟล์ซ้ำ) |
| `webtoon_series` | The Boo Buddies: โลโก้, tagline "Read Comment and Play…", ลิงก์หน้าหลัก และ `category_id` ที่ใช้เป็นป้ายบนการ์ด ("Knowledge") ตัวซีรีส์ยังแสดงเป็นบล็อก Webtoon ของตัวเองในหน้า Discover ไม่ไปปนใน listing ของ Knowledge |
| `webtoon_episode` | ตอนที่ n: ชื่อตอน, `read_url` (ลิงก์ออกไปอ่าน), วันที่ โดย **badge "New!" คำนวณเอง** จากตอนล่าสุดที่ publish แล้ว (`is_latest`) |
| `testimonial` | การ์ดคนใน Home: ชื่อ, ทีม, คำพูด, รูป, สีพื้นหลังรูป (`accent_color`) |
| `featured_slot` | รายการ "ช่องที่ editor เลือกของขึ้นได้" dev เป็นคนกำหนด ดูหัวข้อ 6 |
| `featured_item` | ของที่ editor วางในแต่ละช่อง (post หรือ webtoon episode) |
| `admin_user` | คนที่เข้าหลังบ้านและ role (admin / publisher / editor / viewer) เก็บแค่ตัวตนกับสิทธิ์ |
| `admin_credential` | รหัสผ่านของแต่ละคน เก็บเป็นแฮช scrypt ไม่ใช่ตัวรหัส admin ตั้ง/รีเซ็ตในหน้า Settings › ผู้ใช้งาน นับครั้งใส่ผิดและเวลาล็อก ไม่มีแถว = เข้าด้วยรหัสไม่ได้ ถ้าวันหน้าใช้ SSO ก็เลิกใช้ตารางนี้ได้โดยไม่แตะ `admin_user` |
| `content_revision` | snapshot ทุกครั้งที่บันทึก ใช้ดูประวัติและย้อนกลับ API เป็นคนเขียนลงตารางนี้ |
| `slug_redirect` | slug เก่าของโพสต์ที่เคย publish แล้ว trigger เป็นคนเขียน ไม่ต้องมีหน้าจอหลังบ้าน (ดูหัวข้อ 6.1) |

---

## 5. Body blocks

`post.body = {"th": [Block...], "en": [Block...]}` โดยสเปกเต็มอยู่ใน `body-blocks.schema.json` (JSON Schema 2020-12)

| Block | ใช้ทำ | ตัวอย่างใน mockup AI Adventurist |
|---|---|---|
| `heading` (level 1–4) | Text editor H1/H2/H3/H4 | "THE PROGRAM", "1st Cleara" |
| `paragraph` | ย่อหน้า ข้างในมี inline `{text, bold, italic, underline}` และ `link` | ย่อหน้าแรก |
| `list` (bullet/ordered) | bullet list | "7 AI prototypes built…" |
| `image` | Body pic 1 รูป | — |
| `image_row` | รูปเรียงแถว 2–4 รูป | รูปทีมชนะ 3 รูป |
| `section` | Section editor: กลุ่ม block ที่มีหัวข้อ ซ้อนกันไม่ได้ | "The winner" |
| `quote`, `embed` (youtube/vimeo/tiktok/facebook), `divider` | เผื่อใช้ | — |

กฎ
- รูปอ้างด้วย `media_id` เท่านั้น ห้ามใส่ URL
- ห้ามมี HTML ใน text
- ตัว DB ตรวจแค่ชั้นนอก (ชนิดของ block) ส่วน API ต้อง validate ด้วย JSON Schema ก่อนบันทึก
- ตัวอย่าง body ที่ครบทุกแบบคือโพสต์ `ai-adventurist-2026` ใน `seed.sql`

---

## 6. Curated slots: editor เลือกว่าอะไรขึ้นตรงไหน

หน้า Home และ Discover มีช่องแบบ "ใหญ่ 1 + เล็ก 2" หลายจุด ซึ่ง editor ต้องเลือกเองได้

| `featured_slot.key` | จำนวน | รับจาก | รับ webtoon |
|---|---|---|---|
| `home.discover` | 3 (ช่อง 0 = การ์ดใหญ่) | ทุก section | ✓ |
| `home.innovation` | 3 | innovation-project | |
| `discover.news` | 3 | news-update | |
| `discover.vlog` | 10 | odyssey-vlog | |
| `discover.story` | 2 | story | |
| `discover.knowledge` | 3 | knowledge | |

**Fallback:** ช่องที่ editor ไม่ได้เลือกจะถูกเติมด้วยโพสต์ล่าสุดของ section นั้น (`queries.sql` Q1) เพราะฉะนั้นเว็บไม่มีทางมีช่องว่าง ถึง editor จะไม่ได้ตั้งอะไรไว้เลย

ส่วนที่ไม่ได้อยู่ใน DB (hardcode ใน MVP): Hero, Vision slides, CTA "Join The Journey" และหน้า Our DNA / Let's Talks!

### 6.1 Slug redirect: ลิงก์เก่าต้องไม่ตาย

ปัญหาคือ URL ของบทความคือ `/discover/<section>/<slug>` ถ้า editor แก้ slug หรือย้าย section หลัง publish ไปแล้ว ลิงก์ที่เคยแชร์ออกไป (LINE, Facebook, Google) จะเป็น 404

วิธีแก้มีสองส่วน
1. **ตอนบันทึก (DB):** trigger `post_slug_history` ทำงานเองทุกครั้งที่แก้ slug
   - ถ้าโพสต์เคย publish แล้ว จะเก็บ slug เก่าลง `slug_redirect` โดยชี้ไปที่ **ตัวโพสต์** (`post_id`) ไม่ได้ชี้ไปที่ slug ใหม่ เพราะฉะนั้นเปลี่ยนชื่อกี่รอบก็ไม่เกิด redirect ต่อกันเป็นทอดๆ
   - ถ้ายังเป็น draft จะไม่เก็บ เพราะยังไม่มีใครมีลิงก์นั้น
   - ถ้าโพสต์ใหม่มาใช้ slug ที่อยู่ในรายการ redirect slug นั้นจะถูกคืนให้โพสต์ใหม่ และ redirect เดิมถูกลบทิ้ง
2. **ตอนเปิดหน้า (API / BFF, `queries.sql` Q9):**
   1. หาโพสต์ที่ live อยู่ด้วย slug นั้น ถ้าเจอแต่ section ใน URL ไม่ตรงกับ section ปัจจุบัน ให้ตอบ 301 ไป URL ที่ถูก (ครอบคลุมกรณีย้ายหมวด)
   2. ถ้าไม่เจอ ให้หาใน `slug_redirect` ถ้าเจอให้ตอบ 301 ไป URL ปัจจุบันของโพสต์นั้น
   3. ถ้าไม่เจอทั้งสองที่ ตอบ 404

ข้อดีคือ editor ไม่ต้องทำอะไรเพิ่ม และหน้าบ้านไม่ต้องรู้ประวัติ slug ส่วนที่ต้องระวังคือ cache ที่ Kong หรือ CDN ต้อง cache ตัว 301 ได้ แต่ควรตั้ง TTL ให้สั้นกว่า 200 เพราะ slug เก่าอาจถูกโพสต์ใหม่นำกลับมาใช้

---

## 7. หน้าไหนใช้ข้อมูลอะไร

| หน้า / ส่วน | ข้อมูล | Query |
|---|---|---|
| Home › Discover | slot `home.discover` (post + webtoon ปนกัน) | Q1 ผ่าน `v_card` |
| Home › Innovation project | slot `home.innovation` | Q1 |
| Home › Testimonial | `testimonial` | Q7 |
| Discover › News / Vlog / Story / Knowledge | slot `discover.*` | Q1 |
| Discover › Webtoon | series + 3 ตอนล่าสุด + badge New! | Q6 |
| Knowledge, Story (listing + chip) | chip จาก `category` และการ์ดจาก `v_post_public` กรองด้วย `subcategory_slug` แบบแบ่งหน้า | Q2, Q3 |
| News & Update (listing) | เหมือนด้านบนแต่ไม่มี chip | Q3 |
| Detail | post + author + tags + gallery + view count + media ทั้งหมดที่หน้าใช้ | Q4 |
| Detail › Related | hashtag ซ้ำกันมากสุด → section เดียวกัน → ใหม่สุด (3 ใบ) | Q5 |
| Tag page (#Technology) | ทุกโพสต์ที่มี hashtag นี้ ไม่ว่าจะอยู่ section ไหน (โพสต์ใน Knowledge › Technology รวมกับโพสต์อื่นที่ติด #Technology) | Q8 |
| URL เก่าหรือ URL ผิด section | 301 ไป URL ปัจจุบัน | Q9 |

**หน้าบ้านอ่านจาก view เท่านั้น** (`v_post_public`, `v_post_tag`, `v_webtoon_episode_public`, `v_card`) เพราะกฎ "อะไรขึ้นเว็บได้" (published, ถึงเวลาแล้ว, ไม่ถูกลบ, category ยัง active) กำหนดไว้ใน view ที่เดียว ห้ามเขียน `WHERE status = 'published'` ซ้ำในที่อื่น

**ภาษา:** ทุก query เลือกภาษาด้วย `coalesce(field ->> locale, field ->> 'th')` แปลว่าถ้าไม่มีภาษาอังกฤษจะแสดงภาษาไทยแทน ไม่ซ่อนโพสต์ และลิสต์ในหน้า EN มีจำนวนโพสต์เท่ากับหน้า TH เสมอ

**การ์ดแต่ละแบบ**
- `video_interview` แสดงไอคอน ▶ (`has_play_icon`) และใช้ interviewee แทน preview
- `vlog` เป็นการ์ดแนวตั้ง มี ♡ like_count และกดแล้วเปิด TikTok (`link_url`)
- `webtoon_episode` กดแล้วเปิด `read_url`

---

## 8. หลังบ้าน MVP: หน้าจอที่ต้องมี

1. **Content list**: กรองตาม status, section และคำค้น มีป้าย "ตั้งเวลาแล้ว" สำหรับโพสต์ที่ publish_at อยู่ในอนาคต (B2)
2. **สร้าง / แก้ content**
   1. เลือก category จาก dropdown ที่มีเฉพาะ leaf และแสดงเป็น "Knowledge › AI" (B1)
   2. ถ้า category อนุญาตหลาย format ให้เลือก format ต่อ
   3. ฟอร์มแสดง field ตามตาราง format ด้านล่าง
   4. มีปุ่ม Save draft / Publish / Schedule / Unpublish
3. **Media library**: อัปโหลด, ใส่ alt และดูว่าไฟล์ถูกใช้ที่ไหน โดยห้ามลบไฟล์ที่ยังถูกใช้อยู่ (B3)
4. **Taxonomy** (เฉพาะ admin): จัดการ section, chip (ลากเรียงลำดับได้) และ author ส่วนหน้าจัดการ hashtag ไม่ต้องมี เพราะคือ chip ของ Knowledge ในฟอร์มโพสต์ให้ช่อง hashtag เลือกได้หลายค่าจากลิสต์ chip (B0) และถ้าโพสต์อยู่ใน Knowledge ให้แสดง chip ของโพสต์เป็น hashtag ตัวแรกแบบล็อกไว้
5. **Curated slots**: แต่ละช่องแสดงรายการให้เลือกโพสต์และลากเรียง พร้อมบอกว่า "ช่องที่ว่างจะแสดงโพสต์ล่าสุด"
6. **Webtoon**: series → รายการตอน → เพิ่มตอน (เลขตอนถัดไปเติมให้อัตโนมัติ)
7. **Testimonials**: ลากเรียงลำดับได้

**Field ที่ต้องแสดงตาม format**

| Field | article | video_interview | vlog |
|---|:-:|:-:|:-:|
| title | ✓ | ✓ | (ไม่บังคับ ใช้เป็นชื่อในหลังบ้าน) |
| preview | ✓ | ✓ | |
| cover | ✓ | ✓ | ✓ (แนวตั้ง) |
| body | ✓ | ✓ | |
| gallery, hashtags, author | ✓ | ✓ | |
| video_url, cover_video, interviewee name/title | | ✓ | |
| TikTok URL, like_count | | | ✓ |

---

## 9. การย้ายเข้า CMS หรือระบบใหญ่

| Model นี้ | Strapi 5 | Directus | Contentful / ระบบอื่น |
|---|---|---|---|
| `post` + `format` | Collection `post` + enum + components ตาม format | Collection + conditional fields | Content type `post` |
| L-text `{"th","en"}` | i18n plugin (1 entry ต่อ locale ใช้ documentId เดียวกัน) | Translations | Localized fields |
| `body` blocks | Dynamic zone หรือ Blocks field | JSON / Block editor | Rich text (map ทีละ block) |
| `category` tree | Collection + self relation | M2O self | Reference |
| `post_tag` (→ Knowledge chips) | Relation many-to-many ไปที่ `category` + filter เฉพาะ chip ของ Knowledge | M2M + filter | Reference list |
| `slug_redirect` | Plugin redirects หรือ lifecycle hook `beforeUpdate` | Flow | Redirect ที่ CDN / BFF |
| `featured_slot/item` | Single type `home-page` ที่มี relation ต่อช่อง | Singleton | Entry "Home" |
| `media.storage_key` | Upload provider S3 ที่ใช้ bucket เดิม | Storage adapter | Asset (re-upload) |
| `v_*` views | Custom controller หรือ BFF | Custom endpoint | BFF |

หลักที่ทำให้ย้ายง่าย: **หน้าบ้านต้องคุยกับ BFF หรือ adapter ที่คืนข้อมูลตามรูปแบบของ `queries.sql`** ไม่คุยกับ API ของ CMS ตรงๆ ตอนย้ายจะได้เปลี่ยนแค่ adapter

---

## 10. สิ่งที่เคาะแล้ว

| วันที่ | เรื่อง | ข้อสรุป | ผลกับ model |
|---|---|---|---|
| 23 ก.ย. | 1 โพสต์อยู่ได้หลายหมวดไหม | **ไม่ได้ อยู่ได้หมวดเดียว** | คง `post.category_id` ไว้เหมือนเดิม |
| 23 ก.ย. | Webtoon อยู่ตรงไหน | **แสดงในหน้า Discover แต่ผู้ใช้เรียกว่าเป็นหมวด Knowledge** | เพิ่ม `webtoon_series.category_id` ชี้ไปที่ `knowledge` การ์ดตอนใหม่จึงขึ้นป้าย "Knowledge" และตอนต่างๆ ไม่ไปปนใน listing ของ Knowledge |
| 23 ก.ย. | ภาษาอังกฤษในหลังบ้าน | **รองรับไว้ก่อน** | ทุก field ที่เป็นข้อความเก็บ `{"th","en"}` โดย `en` ไม่บังคับ ฟอร์มควรมีแท็บ TH / EN |
| 24 ก.ย. | ป้าย "Odyssey activity" | **คือ News & Update** | ไม่ต้องแก้ schema ป้ายมาจากชื่อ section (`card_label`) แต่ mockup ควรปรับให้ตรงกัน (ดูข้อ 1 ในหัวข้อ 11) |
| 24 ก.ย. | Chip ของ Knowledge กับ hashtag | **เป็นชุดเดียวกัน** | ลบตาราง `tag` ออก `post_tag` ชี้ไปที่ chip ของ Knowledge แทน เพิ่ม `category.is_tag_source` และ view `v_post_tag` **(breaking: v0.1 → v0.2)** |
| 24 ก.ย. | ภาษา EN ฝั่งหน้าบ้าน | **ถ้าไม่มี EN ให้แสดงภาษาไทยแทน** | query ทำแบบนี้อยู่แล้ว (`coalesce(... locale, ... 'th')`) |
| 24 ก.ย. | ปุ่ม "Employee" | **ยังไม่ทำ** | อยู่นอก scope MVP ถ้าทำภายหลังให้เพิ่ม `post.visibility` (public/employee) ซึ่งเป็นการเพิ่ม column อย่างเดียว ไม่กระทบของเดิม |
| 24 ก.ย. | Slug redirect | **ใช้วิธีตามหัวข้อ 6.1** | เพิ่มตาราง `slug_redirect`, trigger `post_slug_history` และ query Q9 |
| 30 ก.ย. | Webtoon ตอนที่ 0 | **มี EP.0 (ตอนแนะนำตัวละคร)** | `webtoon_episode.episode_number` เปลี่ยนเป็น `>= 0` |
| 1 ต.ค. | Login หลังบ้าน | **รหัสผ่านรายคน admin เป็นคนแจก ไม่มีระบบลืมรหัส (admin รีเซ็ตให้) รับเฉพาะ @thailife.com** | เพิ่มตาราง `admin_credential` (additive) เลิกใช้รหัสกลาง `ADMIN_PASSWORD` |
| 1 ต.ค. | Role publisher | **Editor เขียนร่างได้อย่างเดียว Publisher เป็นคนเผยแพร่/เอาลง/จัด slot** | `admin_role` เพิ่มค่า `publisher` (additive) กฎอยู่ที่ `apps/admin/src/server/permissions.ts` |

**Migration v0.1 → v0.2** (ถ้ามีฐานข้อมูล v0.1 ที่ใส่ข้อมูลจริงไปแล้ว)
1. สร้าง chip ใน Knowledge ให้ครบทุก tag เดิม
2. ตั้ง `is_tag_source` ให้ section Knowledge
3. map `post_tag.tag_id` → `category_id` ด้วย slug
4. drop ตาราง `tag`

ถ้ายังไม่มีข้อมูลจริง ให้รัน `schema.sql` ใหม่ได้เลย

## 11. คำถามที่ยังเปิดอยู่

1. **Mockup ยังเขียนป้ายไม่ตรงกัน:** หน้า detail ของ AI Adventurist เขียนว่า "Odyssey activity" แต่ breadcrumb เขียนว่า "News & Update" และการ์ดของโพสต์เดียวกันบน Home ขึ้นป้าย "Innovation Projects" ตอนนี้ระบบจะแสดง "News & Update" ทุกจุด ถ้าอยากให้คำที่แสดงเป็น "Odyssey activity" ให้เปลี่ยน `name` ของ section นั้นในหลังบ้านได้เลย ไม่ต้องแก้ schema
2. **กด hashtag แล้วไปหน้าไหน:** ตอนนี้ออกแบบให้ไปหน้า Tag (Q8) ซึ่งรวมโพสต์จากทุก section อีกทางคือไปหน้า Knowledge แล้วกรอง chip นั้นไว้ แต่วิธีนี้จะไม่เห็นโพสต์ข่าวที่ติด hashtag เดียวกัน
