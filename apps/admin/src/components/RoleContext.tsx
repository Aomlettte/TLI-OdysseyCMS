"use client";

import { createContext, useContext } from "react";
import type { AdminRole } from "@/server/auth";

/**
 * The signed-in role, for hiding buttons a role cannot use. Presentation only:
 * `server/permissions.ts` is what refuses the change.
 */
const RoleContext = createContext<AdminRole>("viewer");

export function RoleProvider({ role, children }: { role: AdminRole; children: React.ReactNode }) {
  return <RoleContext.Provider value={role}>{children}</RoleContext.Provider>;
}

/** Publish, take down, curate, and edit what is already live. */
export function useCanPublish(): boolean {
  const role = useContext(RoleContext);
  return role === "admin" || role === "publisher";
}

/** Shown where an editor meets something only a publisher may change. */
export const LIVE_LOCKED_NOTE = "เผยแพร่อยู่ · role editor แก้ไม่ได้ ให้ publisher หรือ admin แก้";
export const DRAFT_ONLY_NOTE = "role editor บันทึกเป็นร่างได้ publisher หรือ admin เป็นคนเผยแพร่";
