import { redirect } from "next/navigation";
import { currentUser, logIn } from "@/server/auth";
import { Alert } from "@/components/Alert";
import { LoginHero } from "@/components/LoginHero";

export const dynamic = "force-dynamic";

async function submit(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const error = await logIn(email, password);
  // Redirect out of the action on success; on failure bounce back with the
  // reason in the query string (server actions cannot return through a <form>
  // without a client component, and this form does not need one).
  redirect(error ? `/login?error=${encodeURIComponent(error)}` : "/posts");
}

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  if (await currentUser()) redirect("/posts");
  const { error } = await searchParams;

  return (
    <main className="login">
      {/* The site's hero artwork (Figma 227:16474) on the hero's blue ground. */}
      <section className="login-art" aria-hidden>
        <LoginHero />
        <div className="login-art-copy">
          <p className="login-headline">FEEL THE SHIFT</p>
          <p className="login-headline">LIVE THE CHANGE</p>
        </div>
      </section>

      <section className="login-panel">
        <form action={submit} className="login-form">
          <div className="brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark.svg" alt="" width={46} height={36} className="brand-mark" />
            <span className="brand-word dark" role="img" aria-label="odyssey" />
          </div>
          <div>
            <h1>Back Office</h1>
            <p className="muted" style={{ margin: 0 }}>เข้าสู่ระบบเพื่อจัดการเนื้อหาของ Odyssey</p>
          </div>
          {error && (
            <Alert type="error" title="เข้าสู่ระบบไม่สำเร็จ" closable={false}>
              {error}
            </Alert>
          )}
          <div>
            <label htmlFor="email">อีเมล</label>
            <input id="email" name="email" type="email" required autoComplete="username" />
          </div>
          <div>
            <label htmlFor="password">รหัสผ่าน</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          <button className="primary" type="submit">เข้าสู่ระบบ</button>
        </form>
      </section>
    </main>
  );
}
