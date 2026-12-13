import { asc, desc, eq, type SQL } from "drizzle-orm";
import type { PgTable, PgColumn } from "drizzle-orm/pg-core";
import { z } from "zod";
import { audit, isForeignKeyViolation, isUniqueViolation } from "@/lib/audit";
import { getDb, type DB } from "@/lib/db";
import { conflict, notFound, badRequest } from "@/lib/errors";
import { route } from "@/lib/http/handler";
import type { Role } from "@/lib/domain/types";

/**
 * Generic admin CRUD for one catalogue collection. Matches the frontend contract:
 *   GET /admin/<name>        -> T[]
 *   PUT /admin/<name>/:id    -> T   (create or update; body.id must equal :id)
 *   DELETE /admin/<name>/:id -> 204-style { ok: true }
 * Every write is validated, role-checked, audited, and never trusts client-computed fields.
 */
export interface CrudConfig<Row extends Record<string, unknown>, In extends { id: string }, Out> {
  entity: string;                         // "product" (audit label)
  table: PgTable & { id: PgColumn };
  orderBy?: SQL[];
  input: z.ZodType<In>;
  toRow: (input: In, db: DB, existing: Row | undefined) => Promise<Omit<Row, "createdAt">> | Omit<Row, "createdAt">;
  serialize: (row: Row) => Out;
  writeRoles?: Role[];
}

const WRITE: Role[] = ["owner", "manager"];

export function crud<Row extends Record<string, unknown>, In extends { id: string }, Out>(cfg: CrudConfig<Row, In, Out>) {
  const writeRoles = cfg.writeRoles ?? WRITE;

  const list = route({ auth: "admin" }, async () => {
    const db = await getDb();
    const rows = await db.select().from(cfg.table).orderBy(...(cfg.orderBy ?? [])) as unknown as Row[];
    return rows.map(cfg.serialize);
  });

  const put = route({ auth: "admin", roles: writeRoles, body: cfg.input, limit: { name: `admin-write`, max: 300, windowSec: 60, by: "user" } }, async (c) => {
    const body = c.body as In;
    if (body.id !== c.params.id) throw badRequest("The id in the URL and in the body must match.");
    const db = await getDb();
    const [existing] = await db.select().from(cfg.table).where(eq(cfg.table.id, body.id)).limit(1) as unknown as (Row | undefined)[];
    const values = await cfg.toRow(body, db, existing);
    try {
      await db.insert(cfg.table).values(values as never).onConflictDoUpdate({ target: cfg.table.id, set: values as never });
    } catch (e) {
      if (isUniqueViolation(e)) throw conflict("Another item already uses that name, code or address. Choose a different one.");
      if (isForeignKeyViolation(e)) throw badRequest("A linked item (like the category) does not exist.");
      throw e;
    }
    await audit({ actorType: "admin", actorId: c.admin.id, action: `${cfg.entity}.${existing ? "update" : "create"}`, entity: cfg.entity, entityId: body.id, ip: c.ip });
    const [saved] = await db.select().from(cfg.table).where(eq(cfg.table.id, body.id)).limit(1) as unknown as Row[];
    return cfg.serialize(saved);
  });

  const del = route({ auth: "admin", roles: writeRoles, limit: { name: "admin-write", max: 300, windowSec: 60, by: "user" } }, async (c) => {
    const db = await getDb();
    try {
      const gone = await db.delete(cfg.table).where(eq(cfg.table.id, c.params.id)).returning({ id: cfg.table.id });
      if (!gone.length) throw notFound(`${cfg.entity} not found.`);
    } catch (e) {
      if (isForeignKeyViolation(e)) throw conflict("This item is still used by other records. Remove or reassign those first.");
      throw e;
    }
    await audit({ actorType: "admin", actorId: c.admin.id, action: `${cfg.entity}.delete`, entity: cfg.entity, entityId: c.params.id, ip: c.ip });
    return { ok: true };
  });

  return { list, put, del };
}

export { asc, desc };
