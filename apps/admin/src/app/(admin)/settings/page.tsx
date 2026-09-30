import Link from "next/link";
import { requireUser } from "@/server/auth";
import { listUsers } from "@/server/users";
import {
  LOCK_AFTER_ATTEMPTS,
  LOCK_MINUTES,
  SESSION_HOURS,
  allowedDomains,
} from "@/server/security";
import { UserManager } from "@/components/UserManager";

export const dynamic = "force-dynamic";

/**
 * Settings: your own account for everyone; Users and Security for admins.
 *
 * Security is shown, not edited, for now — the values live in code and in
 * ADMIN_EMAIL_DOMAIN. Making them editable here needs a settings table.
 * Users is an admin page: its actions check the role themselves, and so does
 * this page, because hiding a tab is not a permission check.
 */
const ROLE_LABEL = {
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
} as const;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const { tab: asked } = await searchParams;
  const tab =
    isAdmin && (asked === "users" || asked === "security") ? asked : "account";

  const tabs = [
    { key: "account", label: "บัญชีของฉัน" },
    ...(isAdmin
      ? [
          { key: "users", label: "ผู้ใช้งาน" },
          { key: "security", label: "ความปลอดภัย" },
        ]
      : []),
  ];
  const domains = allowedDomains();

  return (
    <>
      <header>
        <h2>Settings</h2>
      </header>
      <nav className="tab-scroll" aria-label="Settings">
        {tabs.map((item) => (
          <Link
            key={item.key}
            href={
              item.key === "account" ? "/settings" : `/settings?tab=${item.key}`
            }
            className="tab-scroll-item"
            aria-current={tab === item.key ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {tab === "account" && (
        <section className="settings-section">
          <dl className="settings-list">
            <dt>ชื่อที่แสดง</dt>
            <dd>{user.displayName}</dd>
            <dt>อีเมล</dt>
            <dd>{user.email}</dd>
            <dt>สิทธิ์</dt>
            <dd>{ROLE_LABEL[user.role]}</dd>
            <dt>ลืมรหัสผ่าน</dt>
            <dd className="muted">
              ติดต่อ admin ให้รีเซ็ตรหัสในหน้า Settings › ผู้ใช้งาน
            </dd>
          </dl>
        </section>
      )}

      {tab === "users" && (
        <UserManager
          users={await listUsers()}
          meId={user.id}
          domains={domains}
        />
      )}

      {tab === "security" && (
        <section className="settings-section">
          <dl className="settings-list">
            <dt>อีเมลที่เข้าได้</dt>
            <dd>
              {domains
                ? domains.map((d) => `@${d}`).join(", ")
                : "ทุกโดเมน (ยังไม่ได้ตั้ง ADMIN_EMAIL_DOMAIN)"}
            </dd>
            <dt>ใส่รหัสผิดติดกัน</dt>
            <dd>
              {LOCK_AFTER_ATTEMPTS} ครั้ง → ล็อกบัญชี {LOCK_MINUTES} นาที (admin
              รีเซ็ตรหัสเพื่อปลดล็อกได้ทันที)
            </dd>
            <dt>อยู่ในระบบได้</dt>
            <dd>{SESSION_HOURS} ชั่วโมง แล้วต้องเข้าสู่ระบบใหม่</dd>
            <dt>การเก็บรหัส</dt>
            <dd>เก็บเป็นแฮช scrypt ไม่มีใครดูรหัสเดิมได้ รวมถึง admin</dd>
          </dl>
          <p className="muted">
            ค่าในหน้านี้ยังแก้จากหน้าเว็บไม่ได้
            ต้องให้ผู้ดูแลระบบเปลี่ยนที่เซิร์ฟเวอร์
          </p>
        </section>
      )}
    </>
  );
}
