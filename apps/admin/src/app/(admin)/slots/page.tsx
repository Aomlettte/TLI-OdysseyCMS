import { SlotEditor } from "@/components/SlotEditor";
import { requireUser } from "@/server/auth";
import { listSlots } from "@/server/slots";

export const dynamic = "force-dynamic";

export default async function SlotsPage() {
  await requireUser();
  const slots = await listSlots();

  return (
    <>
      <header>
        <h2>Curated slots</h2>
        <span className="muted">{slots.length} ช่อง</span>
      </header>
      <p className="muted" style={{ marginTop: 0 }}>
        เลือกว่าเนื้อหาไหนขึ้นตรงไหน ช่องที่ปล่อยว่างจะแสดงโพสต์ล่าสุดของหมวดนั้นให้เอง
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {slots.map((slot) => (
          <SlotEditor key={slot.key} slot={slot} />
        ))}
      </div>
    </>
  );
}
