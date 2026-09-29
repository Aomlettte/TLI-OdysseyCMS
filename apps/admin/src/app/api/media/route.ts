import { NextResponse } from "next/server";
import { currentUser } from "@/server/auth";
import { uploadMedia } from "@/server/media";

/**
 * Upload endpoint.
 *
 * A route handler rather than a server action because the payload is a real
 * file: this streams the multipart body straight in, and the browser's own
 * upload progress works.
 */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "ต้องเข้าสู่ระบบ" }, { status: 401 });
  if (user.role === "viewer") return NextResponse.json({ error: "role viewer อัปโหลดไม่ได้" }, { status: 403 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "ไม่พบไฟล์" }, { status: 400 });

  const result = await uploadMedia(file, user.id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  // `duplicate` is information, not a refusal: the file was stored either way.
  return NextResponse.json({ item: result.item, duplicate: result.duplicate });
}
