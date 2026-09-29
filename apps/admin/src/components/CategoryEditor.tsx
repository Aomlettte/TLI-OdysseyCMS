"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reorderCategoriesAction, saveCategoryAction } from "@/server/actions";
import type { CategoryNode } from "@/server/taxonomy";
import { Alert } from "./Alert";
import { notify } from "@/lib/toast";

/**
 * Sections and their chips.
 *
 * Exactly two levels: a section is a listing page, a chip is a filter on it.
 * The chips of the section flagged `is_tag_source` are also the hashtag
 * vocabulary, so adding one there adds a hashtag — the row says so, because
 * from the form alone there is no way to tell.
 */
export function CategoryEditor({ tree }: { tree: CategoryNode[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<{ node: CategoryNode | null; parentId: string | null } | null>(null);
  const [pending, start] = useTransition();

  function reorder(siblings: CategoryNode[], index: number, by: number) {
    const target = index + by;
    if (target < 0 || target >= siblings.length) return;
    const next = [...siblings];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    start(async () => {
      await reorderCategoriesAction(next.map((node) => node.id));
      notify({ type: "success", title: "เรียงลำดับหมวดแล้ว" });
      router.refresh();
    });
  }

  return (
    <div className="panel">
      <header className="slot-head">
        <div>
          <strong>Section &amp; Chip</strong>
          <div className="muted" style={{ fontSize: 12 }}>
            หมวด = หน้า listing · หมวดย่อย = ปุ่มกรองบนหน้านั้น ซ้อนได้แค่ 2 ชั้น
          </div>
        </div>
        <button type="button" style={{ marginLeft: "auto" }} onClick={() => setEditing({ node: null, parentId: null })}>
          + เพิ่มหมวด
        </button>
      </header>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {tree.map((section, index) => (
          <div key={section.id}>
            <div className="cat-row">
              <span className="badge">หมวด</span>
              <span className="slot-title">{section.nameTh}</span>
              <span className="muted">
                {section.slug}
                {section.isTagSource ? " · เป็นชุด hashtag" : ""}
                {section.isActive ? "" : " · ปิดอยู่"}
                {section.postCount > 0 ? ` · ${section.postCount} โพสต์` : ""}
              </span>
              <span className="slot-actions">
                <button type="button" disabled={index === 0 || pending} onClick={() => reorder(tree, index, -1)}>↑</button>
                <button type="button" disabled={index === tree.length - 1 || pending} onClick={() => reorder(tree, index, 1)}>↓</button>
                <button type="button" onClick={() => setEditing({ node: section, parentId: null })}>แก้ไข</button>
                <button type="button" onClick={() => setEditing({ node: null, parentId: section.id })}>+ หมวดย่อย</button>
              </span>
            </div>

            {section.children.length > 0 && (
              <ol className="slot-list cat-children">
                {section.children.map((chip, chipIndex) => (
                  <li key={chip.id}>
                    <span className="badge">{section.isTagSource ? "#hashtag" : "หมวดย่อย"}</span>
                    <span className="slot-title">{chip.nameTh}</span>
                    <span className="muted">
                      {chip.slug}
                      {chip.isActive ? "" : " · ปิดอยู่"}
                      {chip.postCount > 0 ? ` · ${chip.postCount} โพสต์` : ""}
                    </span>
                    <span className="slot-actions">
                      <button type="button" disabled={chipIndex === 0 || pending} onClick={() => reorder(section.children, chipIndex, -1)}>↑</button>
                      <button type="button" disabled={chipIndex === section.children.length - 1 || pending} onClick={() => reorder(section.children, chipIndex, 1)}>↓</button>
                      <button type="button" onClick={() => setEditing({ node: chip, parentId: section.id })}>แก้ไข</button>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>

      {editing && (
        <CategoryForm
          node={editing.node}
          parentId={editing.parentId}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function CategoryForm({
  node,
  parentId,
  onClose,
}: {
  node: CategoryNode | null;
  parentId: string | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [slug, setSlug] = useState(node?.slug ?? "");
  const [nameTh, setNameTh] = useState(node?.nameTh ?? "");
  const [nameEn, setNameEn] = useState(node?.nameEn ?? "");
  const [descriptionTh, setDescriptionTh] = useState(node?.descriptionTh ?? "");
  const [isActive, setIsActive] = useState(node?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setError(null);
    start(async () => {
      const result = await saveCategoryAction({
        ...(node ? { id: node.id } : {}),
        parentId,
        slug,
        nameTh,
        nameEn,
        descriptionTh,
        isActive,
        sortOrder: node?.sortOrder ?? 999,
      });
      if (result.ok) {
        onClose();
        notify({ type: "success", title: "บันทึกหมวดแล้ว" });
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()} style={{ width: "min(560px, 92vw)" }}>
        <header>
          <strong>{node ? "แก้ไข" : parentId ? "เพิ่มหมวดย่อย" : "เพิ่มหมวด"}</strong>
          <button type="button" style={{ marginLeft: "auto" }} onClick={onClose}>ปิด</button>
        </header>
        <div style={{ padding: 16, overflow: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label>ชื่อ (ไทย)</label>
            <input value={nameTh} onChange={(event) => setNameTh(event.target.value)} />
          </div>
          <div>
            <label>ชื่อ (อังกฤษ)</label>
            <input value={nameEn} onChange={(event) => setNameEn(event.target.value)} />
          </div>
          <div>
            <label>slug (ใช้ใน URL)</label>
            <input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="news-update" />
          </div>
          {!parentId && (
            <div>
              <label>คำอธิบายใต้หัวข้อหน้า listing</label>
              <textarea value={descriptionTh} onChange={(event) => setDescriptionTh(event.target.value)} />
            </div>
          )}
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={isActive}
              style={{ width: "auto" }}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            เปิดใช้งาน (ปิดแล้วจะไม่ขึ้นในตัวเลือกและบนหน้าเว็บ)
          </label>

          {error && (
            <Alert type="error" title="บันทึกไม่สำเร็จ">
              {error}
            </Alert>
          )}

          <button type="button" className="primary" onClick={save} disabled={pending}>
            บันทึก
          </button>
        </div>
      </div>
    </div>
  );
}
