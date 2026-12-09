import { dataAdapter } from "../adapters";
import { isWithin } from "@/lib/pricing";
import { getZoneLabel } from "@/lib/delivery";
import type { Order } from "@/types";

export type Range = "7d" | "30d" | "90d" | "all";
const days = { "7d": 7, "30d": 30, "90d": 90, all: 0 } as const;

const phoneKey = (p: string) => p.replace(/^\+?88/, "");
const bump = (m: Map<string, number>, k: string, by = 1) => m.set(k, (m.get(k) ?? 0) + by);
const toPoints = (m: Map<string, number>) => [...m.entries()].map(([name, value]) => ({ name, value }));

/** Dashboard numbers, all computed from the (demo) orders in the chosen period. */
export const analyticsService = {
  async getSummary(range: Range = "all") {
    const [allOrders, products, customers, categories, coupons, campaigns] = await Promise.all([
      dataAdapter.orders.list(), dataAdapter.products.list(), dataAdapter.customers.list(),
      dataAdapter.categories.list(), dataAdapter.coupons.list(), dataAdapter.campaigns.list(),
    ]);

    const cutoff = days[range] ? Date.now() - days[range] * 86400000 : 0;
    const orders: Order[] = allOrders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
    const counted = orders.filter((o) => o.status !== "cancelled" && o.status !== "returned");
    const count = (...st: string[]) => orders.filter((o) => st.includes(o.status)).length;
    const revenue = counted.reduce((s, o) => s + o.total, 0);

    // Revenue and orders per day (area chart) and per month.
    const perDay = new Map<string, { revenue: number; orders: number }>();
    orders.forEach((o) => {
      const d = o.createdAt.slice(0, 10);
      const cur = perDay.get(d) ?? { revenue: 0, orders: 0 };
      perDay.set(d, { orders: cur.orders + 1, revenue: cur.revenue + (counted.includes(o) ? o.total : 0) });
    });
    const monthly = new Map<string, number>();
    counted.forEach((o) => bump(monthly, o.createdAt.slice(0, 7), o.total));

    // Products: units and revenue.
    const productStats = new Map<string, { name: string; units: number; revenue: number }>();
    counted.forEach((o) => o.items.forEach((i) => {
      const cur = productStats.get(i.productId) ?? { name: i.name, units: 0, revenue: 0 };
      productStats.set(i.productId, { name: i.name, units: cur.units + i.quantity, revenue: cur.revenue + i.unitPrice * i.quantity });
    }));
    const topProducts = [...productStats.values()].sort((a, b) => b.revenue - a.revenue);

    const categorySales = new Map<string, number>();
    counted.forEach((o) => o.items.forEach((i) => {
      const cat = categories.find((c) => c.id === products.find((p) => p.id === i.productId)?.categoryId)?.name ?? "Other";
      bump(categorySales, cat, i.unitPrice * i.quantity);
    }));

    // Where orders go, and when they come in.
    const zones = new Map<string, number>(), divisions = new Map<string, number>(), districts = new Map<string, number>(), hours = new Map<string, number>(), statuses = new Map<string, number>();
    orders.forEach((o) => {
      bump(zones, getZoneLabel(o.zone)); bump(divisions, o.address.divisionName); bump(districts, o.address.districtName);
      bump(hours, String(new Date(o.createdAt).getHours()).padStart(2, "0") + ":00"); bump(statuses, o.status);
    });

    // Customers: new vs returning (by phone number).
    const perCustomer = new Map<string, number>();
    orders.forEach((o) => bump(perCustomer, phoneKey(o.customer.phone)));
    const buyers = perCustomer.size;
    const returning = [...perCustomer.values()].filter((n) => n > 1).length;

    const unitsSold = counted.reduce((s, o) => s + o.items.reduce((a, i) => a + i.quantity, 0), 0);
    const couponDiscount = counted.reduce((s, o) => s + o.couponDiscount, 0);
    const deliveryCollected = counted.reduce((s, o) => s + o.deliveryFee - o.freeDeliveryDiscount, 0);

    const busiestHour = [...hours.entries()].sort((a, b) => b[1] - a[1])[0];
    const bestDay = [...perDay.entries()].sort((a, b) => b[1].revenue - a[1].revenue)[0];

    return {
      totals: {
        orders: orders.length, revenue, products: products.length, customers: customers.length, buyers,
        pending: count("order_placed", "order_confirmed", "processing", "ready_for_shipment"),
        newOrders: count("order_placed"), completed: count("delivered"), cancelled: count("cancelled"), returned: count("returned"),
        averageOrderValue: counted.length ? Math.round(revenue / counted.length) : 0,
        cancellationRate: orders.length ? Math.round((count("cancelled") / orders.length) * 100) : 0,
        unitsSold, itemsPerOrder: counted.length ? Math.round((unitsSold / counted.length) * 10) / 10 : 0,
        repeatRate: buyers ? Math.round((returning / buyers) * 100) : 0, couponDiscount, deliveryCollected,
        deliveredRate: orders.length ? Math.round((count("delivered") / orders.length) * 100) : 0,
      },
      insights: {
        busiestHour: busiestHour ? `${busiestHour[0]} (${busiestHour[1]} orders)` : "-",
        bestDay: bestDay ? `${bestDay[0]} (৳${bestDay[1].revenue.toLocaleString("en-US")})` : "-",
        topProduct: topProducts[0]?.name ?? "-", topDistrict: [...districts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "-",
      },
      revenueByDay: [...perDay.entries()].sort().map(([name, v]) => ({ name: name.slice(5), revenue: v.revenue, orders: v.orders })),
      monthly: toPoints(monthly).sort((a, b) => a.name.localeCompare(b.name)),
      topProducts, bestSellers: [...products].sort((a, b) => b.sold - a.sold).slice(0, 5),
      recentOrders: [...allOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
      categorySales: toPoints(categorySales).sort((a, b) => b.value - a.value),
      zoneBreakdown: toPoints(zones), divisionBreakdown: toPoints(divisions).sort((a, b) => b.value - a.value),
      districtBreakdown: toPoints(districts).sort((a, b) => b.value - a.value).slice(0, 8),
      hourly: toPoints(hours).sort((a, b) => a.name.localeCompare(b.name)),
      statusCounts: toPoints(statuses), customerMix: [{ name: "Returning", value: returning }, { name: "New", value: buyers - returning }],
      lowStock: products.filter((p) => p.stock < 10).sort((a, b) => a.stock - b.stock),
      couponPerformance: coupons.map((c) => {
        const used = counted.filter((o) => o.couponCode === c.code);
        return { code: c.code, used: c.usedCount, limit: c.usageLimit, ordersInPeriod: used.length, discountGiven: used.reduce((s, o) => s + o.couponDiscount, 0) };
      }),
      campaignPerformance: campaigns.map((c) => ({
        title: c.title, live: c.active && isWithin(c.startDate, c.endDate),
        orders: orders.filter((o) => o.items.some((i) => c.productIds.includes(i.productId))).length,
        savings: counted.filter((o) => o.freeDeliveryDiscount > 0).reduce((s, o) => s + o.freeDeliveryDiscount, 0),
      })),
    };
  },
};
