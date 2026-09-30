import { logOut } from "@/server/auth";
import { requireUser } from "@/server/auth";
import { redirect } from "next/navigation";
import { NavLink } from "@/components/NavLink";
import { Toaster } from "@/components/Toaster";
import { RoleProvider } from "@/components/RoleContext";
import { SidebarShell } from "@/components/SidebarShell";

const SECTIONS: Record<string, string> = {
  "/posts": "Content",
  "/media": "Media",
  "/slots": "Curated slots",
  "/webtoon": "Webtoon",
  "/testimonials": "Testimonials",
  "/taxonomy": "Taxonomy",
  "/settings": "Settings",
};

/** Every page below this layout is behind a real session check, not just the cookie gate. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  async function signOut() {
    "use server";
    await logOut();
    redirect("/login");
  }

  return (
    <div className="shell">
      <SidebarShell section={SECTIONS}>
        <div className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark.svg" alt="" width={41} height={32} className="brand-mark" />
          <span className="brand-word" role="img" aria-label="odyssey" />
          <span className="brand-tag">Back Office</span>
        </div>

        <nav aria-label="เมนูหลัก">
          {Object.entries(SECTIONS)
            .filter(([href]) => href !== "/taxonomy" || user.role === "admin")
            .map(([href, label]) => (
              <NavLink key={href} href={href}>
                {label}
              </NavLink>
            ))}
        </nav>

        <div className="who">
          <span className="who-avatar" aria-hidden>
            {user.displayName.slice(0, 1).toUpperCase()}
          </span>
          <span className="who-text">
            <strong>{user.displayName}</strong>
            <span>{user.role}</span>
          </span>
        </div>
        <form action={signOut}>
          <button type="submit" className="ghost-invert">ออกจากระบบ</button>
        </form>
      </SidebarShell>
      <main className="main">
        <RoleProvider role={user.role}>{children}</RoleProvider>
      </main>
      <Toaster />
    </div>
  );
}
