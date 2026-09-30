import Link from "next/link";
import { requireUser } from "@/server/auth";
import { listUsers } from "@/server/users";
import { allowedDomains } from "@/server/security";
import { UserManager } from "@/components/UserManager";

export const dynamic = "force-dynamic";

/**
 * Settings: your own account for everyone; Users for admins.
 *
 * Users is an admin page: its actions check the role themselves, and so does
 * this page, because hiding a tab is not a permission check. The login policy
 * (domain, lockout, session length) lives in server/security.ts.
 */
const ROLE_LABEL = {
  admin: "Admin",
  publisher: "Publisher",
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
  const tab = isAdmin && asked === "users" ? asked : "account";

  const tabs = [
    { key: "account", label: "บัญชีของฉัน" },
    ...(isAdmin ? [{ key: "users", label: "ผู้ใช้งาน" }] : []),
  ];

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
          domains={allowedDomains()}
        />
      )}
    </>
  );
}
