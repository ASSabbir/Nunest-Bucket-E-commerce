import { getDb, schema } from "./db";
import { newId } from "./security/crypto";
import { log } from "./log";

export interface AuditInput {
  actorType: "admin" | "customer" | "system"; actorId?: string | null; action: string;
  entity?: string; entityId?: string; ip?: string; meta?: Record<string, unknown>;
}

/** Append-only record of who did what. Never throws (a logging problem must not break a sale). */
export async function audit(a: AuditInput): Promise<void> {
  try {
    const db = await getDb();
    await db.insert(schema.auditLogs).values({ id: newId("aud"), ...a, actorId: a.actorId ?? null, entity: a.entity ?? null, entityId: a.entityId ?? null, ip: a.ip ?? null, meta: a.meta ?? null });
  } catch (e) {
    log.error("audit_failed", { action: a.action, err: (e as Error).message });
  }
}

export const isUniqueViolation = (e: unknown) => {
  const x = e as { code?: string; cause?: { code?: string }; message?: string };
  return x?.code === "23505" || x?.cause?.code === "23505" || /duplicate key|unique constraint/i.test(x?.message ?? "");
};
export const isForeignKeyViolation = (e: unknown) => {
  const x = e as { code?: string; cause?: { code?: string }; message?: string };
  return x?.code === "23503" || x?.cause?.code === "23503" || /foreign key constraint/i.test(x?.message ?? "");
};
