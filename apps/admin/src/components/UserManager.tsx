"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { AdminRole } from "@/server/auth";
import type { UserRow } from "@/server/users";
import {
  createUserAction,
  resetPasswordAction,
  updateUserAction,
} from "@/server/actions";
import { notify } from "@/lib/toast";
import { ConfirmButton } from "./ConfirmButton";
import { Dropdown } from "./Dropdown";

/**
 * Settings › Users: everyone who may log in, with their role and state.
 *
 * Adding someone or resetting a password shows the generated password once,
 * in a dialog with a copy button — it is never stored in the clear, so it
 * cannot be shown again. Your own row cannot change its role or be switched
 * off (another admin does that), and the server refuses to leave no admin.
 */
const ROLES: { value: AdminRole; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "publisher", label: "Publisher" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];
/** Under the role picker: what the chosen role may do. */
const ROLE_HELP: Record<AdminRole, string> = {
  admin: "ทำได้ทุกอย่าง รวมถึงจัดการผู้ใช้และ Taxonomy",
  publisher: "แก้ เผยแพร่ เอาลง และจัด Curated slots ได้",
  editor: "เขียนและแก้ได้เฉพาะร่าง ต้องให้ Publisher เผยแพร่",
  viewer: "ดูได้อย่างเดียว แก้ไขไม่ได้",
};
const ROLE_SHORT: Record<AdminRole, string> = {
  admin: "Admin",
  publisher: "Publisher",
  editor: "Editor",
  viewer: "Viewer",
};

const lastLogin = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("th-TH", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Bangkok",
      }).format(new Date(iso))
    : "ยังไม่เคยเข้า";

type Reveal = {
  name: string;
  email: string;
  password: string;
  created: boolean;
};

export function UserManager({
  users,
  meId,
  domains,
}: {
  users: UserRow[];
  meId: string;
  domains: string[] | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [reveal, setReveal] = useState<Reveal | null>(null);

  const run = (
    work: () => Promise<{ ok: boolean; error?: string }>,
    success?: string,
  ) =>
    start(async () => {
      const result = await work();
      if (!result.ok) {
        notify({ type: "error", title: "ทำไม่สำเร็จ", body: result.error });
        return;
      }
      if (success) notify({ type: "success", title: success });
      router.refresh();
    });

  return (
    <section className="settings-section">
      <header className="settings-section-head">
        <div>
          <h2>ผู้ใช้งาน</h2>
          <p className="muted">
            {domains
              ? `รับเฉพาะอีเมล ${domains.map((d) => `@${d}`).join(", ")} · `
              : ""}
            ลืมรหัส → กดรีเซ็ตรหัส แล้วส่งรหัสใหม่ให้เจ้าของบัญชี
          </p>
        </div>
        <button
          type="button"
          className="primary"
          onClick={() => setAdding(true)}
        >
          <span
            className="btn-icon"
            style={{ ["--glyph" as string]: "url(/brand/ic/user-plus.svg)" }}
            aria-hidden
          />
          เพิ่มผู้ใช้
        </button>
      </header>

      <table className="ds-table">
        <thead>
          <tr>
            <th>ชื่อ</th>
            <th>สิทธิ์</th>
            <th>สถานะ</th>
            <th>เข้าล่าสุด</th>
            <th aria-label="จัดการ" />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const me = user.id === meId;
            return (
              <tr
                key={user.id}
                className={user.isActive ? undefined : "is-off"}
              >
                <td>
                  <strong className="user-name">
                    {user.displayName}
                    {me && <span className="user-me">คุณ</span>}
                  </strong>
                  <span className="muted user-email">{user.email}</span>
                </td>
                <td style={{ minWidth: 150 }}>
                  {me ? (
                    ROLE_SHORT[user.role]
                  ) : (
                    <Dropdown
                      label={`สิทธิ์ของ ${user.displayName}`}
                      options={ROLES}
                      value={user.role}
                      disabled={pending || !user.isActive}
                      onChange={(role) =>
                        run(
                          () =>
                            updateUserAction(user.id, {
                              role: role as AdminRole,
                            }),
                          `เปลี่ยนสิทธิ์ ${user.displayName} แล้ว`,
                        )
                      }
                    />
                  )}
                </td>
                <td>
                  <UserState user={user} />
                </td>
                <td className="nowrap muted">{lastLogin(user.lastLoginAt)}</td>
                <td>
                  <div className="user-actions">
                    <ConfirmButton
                      className="text"
                      title={`รีเซ็ตรหัสของ ${user.displayName}?`}
                      message="รหัสเดิมจะใช้ไม่ได้ทันที และปลดล็อกบัญชีถ้าถูกล็อกอยู่ รหัสใหม่จะแสดงครั้งเดียว"
                      confirmLabel="รีเซ็ตรหัส"
                      disabled={pending || !user.isActive}
                      onConfirm={() =>
                        start(async () => {
                          const result = await resetPasswordAction(user.id);
                          if (!result.ok)
                            return notify({
                              type: "error",
                              title: "รีเซ็ตไม่สำเร็จ",
                              body: result.error,
                            });
                          setReveal({
                            name: user.displayName,
                            email: user.email,
                            password: result.password,
                            created: false,
                          });
                          router.refresh();
                        })
                      }
                    >
                      รีเซ็ตรหัส
                    </ConfirmButton>
                    {!me &&
                      (user.isActive ? (
                        <ConfirmButton
                          title={`ปิดบัญชี ${user.displayName}?`}
                          message="เข้าหลังบ้านไม่ได้ทันที (รวมถึงคนที่ล็อกอินค้างอยู่) ประวัติการแก้ไขยังอยู่ เปิดกลับได้ภายหลัง"
                          confirmLabel="ปิดบัญชี"
                          disabled={pending}
                          onConfirm={() =>
                            run(
                              () =>
                                updateUserAction(user.id, { isActive: false }),
                              `ปิดบัญชี ${user.displayName} แล้ว`,
                            )
                          }
                        >
                          ปิดบัญชี
                        </ConfirmButton>
                      ) : (
                        <button
                          type="button"
                          className="text"
                          disabled={pending}
                          onClick={() =>
                            run(
                              () =>
                                updateUserAction(user.id, { isActive: true }),
                              `เปิดบัญชี ${user.displayName} แล้ว`,
                            )
                          }
                        >
                          เปิดใช้งาน
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {adding && (
        <AddUserDialog
          domains={domains}
          onClose={() => setAdding(false)}
          onCreated={(created) => {
            setAdding(false);
            setReveal({ ...created, created: true });
            router.refresh();
          }}
        />
      )}
      {reveal && (
        <PasswordDialog reveal={reveal} onClose={() => setReveal(null)} />
      )}
    </section>
  );
}

function UserState({ user }: { user: UserRow }) {
  const [state, label] = !user.isActive
    ? ["off", "ปิดอยู่"]
    : user.locked
      ? ["locked", "ถูกล็อก"]
      : !user.hasPassword
        ? ["nopass", "ยังไม่มีรหัส"]
        : ["on", "ใช้งานอยู่"];
  return (
    <span className="user-state" data-state={state}>
      {label}
    </span>
  );
}

function AddUserDialog({
  domains,
  onClose,
  onCreated,
}: {
  domains: string[] | null;
  onClose: () => void;
  onCreated: (user: { name: string; email: string; password: string }) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<AdminRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      className="small-modal"
      aria-labelledby="add-user-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close();
      }}
    >
      <form
        className="modal-form"
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          start(async () => {
            const result = await createUserAction({
              email,
              displayName: name,
              role,
            });
            if (!result.ok) return setError(result.error);
            onCreated({
              name: name.trim(),
              email: email.trim().toLowerCase(),
              password: result.password,
            });
          });
        }}
      >
        <header className="small-modal-head">
          <h2 id="add-user-title">เพิ่มผู้ใช้</h2>
          <button
            type="button"
            className="alert-close"
            aria-label="ปิด"
            onClick={() => dialog.current?.close()}
          >
            <span aria-hidden />
          </button>
        </header>
        <div className="form-field">
          <label htmlFor="add-user-email">อีเมล</label>
          <input
            id="add-user-email"
            type="email"
            required
            autoFocus
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={domains ? `ชื่อ@${domains[0]}` : "name@company.com"}
            aria-describedby="add-user-email-help"
          />
          <p id="add-user-email-help" className="field-helper">
            {domains
              ? `ใช้ได้เฉพาะอีเมล ${domains.map((d) => `@${d}`).join(", ")}`
              : "ใช้เข้าสู่ระบบหลังบ้าน"}
          </p>
        </div>
        <div className="form-field">
          <label htmlFor="add-user-name">ชื่อที่แสดง</label>
          <input
            id="add-user-name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="เช่น สมชาย ใจดี"
            aria-describedby="add-user-name-help"
          />
          <p id="add-user-name-help" className="field-helper">
            แสดงในหลังบ้านและประวัติการแก้ไข
          </p>
        </div>
        <div className="form-field">
          <label htmlFor="add-user-role">สิทธิ์</label>
          <Dropdown
            id="add-user-role"
            options={ROLES}
            value={role}
            onChange={(value) => setRole(value as AdminRole)}
          />
          <p className="field-helper" aria-live="polite">
            {ROLE_HELP[role]}
          </p>
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="small-modal-actions">
          <button type="button" onClick={() => dialog.current?.close()}>
            ยกเลิก
          </button>
          <button type="submit" className="primary" disabled={pending}>
            {pending ? "กำลังเพิ่ม…" : "เพิ่มและสร้างรหัส"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/** The generated password, once, with a copy button. */
function PasswordDialog({
  reveal,
  onClose,
}: {
  reveal: Reveal;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => dialog.current?.showModal(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        `อีเมล: ${reveal.email}\nรหัสผ่าน: ${reveal.password}`,
      );
      setCopied(true);
    } catch {
      // The password is on screen to copy by hand.
    }
  };

  return (
    <dialog
      ref={dialog}
      className="small-modal"
      aria-labelledby="reveal-title"
      onClose={onClose}
    >
      <header className="small-modal-head">
        <h2 id="reveal-title">
          {reveal.created
            ? `เพิ่ม ${reveal.name} แล้ว`
            : `รหัสใหม่ของ ${reveal.name}`}
        </h2>
      </header>
      <p className="muted" style={{ margin: 0 }}>
        ส่งอีเมลและรหัสนี้ให้เจ้าของบัญชีผ่านช่องทางส่วนตัว{" "}
        <strong>รหัสจะแสดงครั้งนี้ครั้งเดียว</strong> ปิดหน้าต่างแล้วดูอีกไม่ได้
      </p>
      <dl className="reveal-box">
        <dt>อีเมล</dt>
        <dd>{reveal.email}</dd>
        <dt>รหัสผ่าน</dt>
        <dd className="reveal-password">{reveal.password}</dd>
      </dl>
      <div className="small-modal-actions">
        <button type="button" onClick={copy}>
          {copied ? "คัดลอกแล้ว" : "คัดลอกอีเมลและรหัส"}
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => dialog.current?.close()}
        >
          เสร็จแล้ว
        </button>
      </div>
    </dialog>
  );
}
