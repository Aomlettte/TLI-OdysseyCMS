# Odyssey Web: Data Model

Data model สำหรับหลังบ้านของเว็บ Odyssey เวอร์ชัน MVP ไม่ผูกกับ CMS ตัวไหน ใช้สร้าง back office, API และหน้าบ้าน และใช้เป็นต้นทางตอนย้ายไป Strapi หรือระบบใหญ่ภายหลัง

## ไฟล์

| ไฟล์ | สำหรับ | เนื้อหา |
|---|---|---|
| `DATA_MODEL.md` | **อ่านไฟล์นี้ก่อน** | หลักการ, ERD, mapping จาก diagram, กฎ, หน้าไหนใช้อะไร, หน้าจอหลังบ้าน, คำถามที่ยังต้องเคาะ |
| `schema.sql` | dev / DBA | PostgreSQL 16 DDL: ตาราง, enum, constraint, trigger, view **(source of truth)** |
| `body-blocks.schema.json` | dev frontend / API | JSON Schema ของเนื้อหาบทความ (`post.body`) |
| `seed.sql` | ทุกคน | ข้อมูลตัวอย่างจาก mockup (AI Adventurist, Knowledge 6 โพสต์, Story, Vlog, Webtoon 4 ตอน, Testimonial ฯลฯ) |
| `queries.sql` | dev | query ของทุกหน้า (Home, Discover, listing + chip, detail, related, tag, slug redirect) และหลังบ้าน ใช้เป็น contract ของ API |
| `tests.sql` | dev / CI | ทดสอบกฎ 27 ข้อ (publish rules, category tree, hashtag, slug redirect, slot, visibility) |
| `AGENTS.md` | AI agent | กฎที่ AI ต้องทำตามเมื่อแก้ model นี้หรือเขียนโค้ดบนมัน |

## ทดลองรัน

```bash
createdb odyssey
psql -d odyssey -v ON_ERROR_STOP=1 -f schema.sql
psql -d odyssey -v ON_ERROR_STOP=1 -f seed.sql
psql -d odyssey -f queries.sql        # ดูผลของแต่ละหน้า
psql -d odyssey -f tests.sql          # ทุกข้อต้อง PASS (ถ้ามีข้อไหนไม่ผ่าน script จะ error ออกมา)
```

หรือใช้ Docker:

```bash
docker run -d --name odyssey-db -e POSTGRES_PASSWORD=dev -p 5432:5432 postgres:16
export PGHOST=localhost PGUSER=postgres PGPASSWORD=dev
# แล้วรันคำสั่งชุดด้านบน
```

ทดสอบแล้วบน PostgreSQL 16.13 โดยไม่ต้องใช้ extension เพิ่ม

## ขั้นตอนถัดไปที่แนะนำ

1. เคาะคำถามที่ยังเปิดอยู่ในหัวข้อ 11 ของ `DATA_MODEL.md` แล้วปรับ schema
2. ทำ API หรือ BFF ที่คืนข้อมูลตาม `queries.sql` แล้วให้หน้าบ้านคุยกับชั้นนี้เท่านั้น
3. ทำหลังบ้านตามหัวข้อ 8 ของ `DATA_MODEL.md` จะเขียนเองบน schema นี้ หรือแปลงเป็น Strapi ตามหัวข้อ 9 ก็ได้
