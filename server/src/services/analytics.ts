import { sql } from "drizzle-orm";
import { getDb, rowsOf } from "@/lib/db";

/** Dashboard numbers computed by the database (cancelled and returned orders do not count as revenue). */
export async function analyticsSummary(days: number) {
  const db = await getDb();
  const since = days > 0 ? new Date(Date.now() - days * 86400_000) : new Date(0);
  const sinceIso = since.toISOString();
  const counted = sql`status NOT IN ('cancelled','returned') AND created_at >= ${sinceIso}::timestamptz`;

  const [totals] = rowsOf<{ orders: number; revenue: number; avg: number }>(await db.execute(sql`
    SELECT count(*)::int AS orders, COALESCE(sum(total),0)::int AS revenue, COALESCE(round(avg(total)),0)::int AS avg FROM orders WHERE ${counted}`));
  const byStatus = rowsOf<{ status: string; n: number }>(await db.execute(sql`
    SELECT status, count(*)::int AS n FROM orders WHERE created_at >= ${sinceIso}::timestamptz GROUP BY status ORDER BY n DESC`));
  const daily = rowsOf<{ day: string; orders: number; revenue: number }>(await db.execute(sql`
    SELECT to_char((created_at AT TIME ZONE 'Asia/Dhaka')::date, 'YYYY-MM-DD') AS day, count(*)::int AS orders, COALESCE(sum(total),0)::int AS revenue
    FROM orders WHERE ${counted} GROUP BY 1 ORDER BY 1`));
  const topProducts = rowsOf<{ productId: string; name: string; quantity: number; revenue: number }>(await db.execute(sql`
    SELECT i->>'productId' AS "productId", max(i->>'name') AS name, sum((i->>'quantity')::int)::int AS quantity,
           sum((i->>'quantity')::int * (i->>'unitPrice')::int)::int AS revenue
    FROM orders o, jsonb_array_elements(o.items) i WHERE ${sql.raw("o.status NOT IN ('cancelled','returned')")} AND o.created_at >= ${sinceIso}::timestamptz
    GROUP BY 1 ORDER BY quantity DESC LIMIT 10`));
  const byDistrict = rowsOf<{ district: string; orders: number; revenue: number }>(await db.execute(sql`
    SELECT address->>'districtName' AS district, count(*)::int AS orders, COALESCE(sum(total),0)::int AS revenue
    FROM orders WHERE ${counted} GROUP BY 1 ORDER BY orders DESC LIMIT 15`));
  const lowStock = rowsOf<{ id: string; name: string; stock: number }>(await db.execute(sql`
    SELECT id, name, stock FROM products WHERE status = 'active' AND stock <= 5 ORDER BY stock ASC LIMIT 20`));

  return { periodDays: days, ...totals, byStatus, daily, topProducts, byDistrict, lowStock };
}
