import { logOut } from "@/server/auth";
import { requireUser } from "@/server/auth";
import { redirect } from "next/navigation";
import { NavLink } from "@/components/NavLink";
import { Toaster } from "@/components/Toaster";
import { RoleProvider } from "@/components/RoleContext";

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
      <aside className="sidebar">
        <div className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark.svg" alt="" width={41} height={32} className="brand-mark" />
          <span className="brand-word" role="img" aria-label="odyssey" />
          <span className="brand-tag">Back Office</span>
        </div>

        <nav aria-label="เมนูหลัก">
          <NavLink href="/posts">Content</NavLink>
          <NavLink href="/media">Media</NavLink>
          <NavLink href="/slots">Curated slots</NavLink>
          <NavLink href="/webtoon">Webtoon</NavLink>
          <NavLink href="/testimonials">Testimonials</NavLink>
          {user.role === "admin" && <NavLink href="/taxonomy">Taxonomy</NavLink>}
          <NavLink href="/settings">Settings</NavLink>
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
      </aside>
      <main className="main">
        <RoleProvider role={user.role}>{children}</RoleProvider>
      </main>
      <Toaster />
    </div>
  );
}
