"use client";
// Recharts is heavy, so these charts are only ever loaded (dynamically) inside admin pages.
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { statusLabels } from "@/lib/status";
import type { OrderStatus } from "@/types";

const COLORS = ["#171717", "#B99A72", "#2563EB", "#16834A", "#F59E0B", "#8B5CF6", "#06B6D4", "#DC4444", "#737373"];
type Point = { name: string; value: number };
const money = (v: unknown) => `৳${Number(v).toLocaleString("en-US")}`;
const grid = <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E5E0" />;

const Frame = ({ children, height = 256 }: { children: React.ReactElement; height?: number }) => (
  <div style={{ height }} className="w-full"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
);

export function MonthlySalesChart({ data }: { data: Point[] }) {
  return <Frame><BarChart data={data}>{grid}<XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} width={52} /><Tooltip formatter={money} /><Bar dataKey="value" fill="#171717" radius={[6, 6, 0, 0]} /></BarChart></Frame>;
}

export function DailyOrdersChart({ data }: { data: Point[] }) {
  return <Frame><LineChart data={data}>{grid}<XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} width={32} allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="value" stroke="#B99A72" strokeWidth={3} dot={{ r: 3 }} /></LineChart></Frame>;
}

/** Revenue (area) per day. */
export function RevenueAreaChart({ data }: { data: { name: string; revenue: number; orders: number }[] }) {
  return (
    <Frame height={288}>
      <AreaChart data={data}>
        <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#B99A72" stopOpacity={0.5} /><stop offset="95%" stopColor="#B99A72" stopOpacity={0} /></linearGradient></defs>
        {grid}<XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} width={52} /><Tooltip formatter={(v, n) => (n === "revenue" ? money(v) : v)} />
        <Area type="monotone" dataKey="revenue" stroke="#171717" strokeWidth={2.5} fill="url(#rev)" />
      </AreaChart>
    </Frame>
  );
}

/** Donut chart. Labels order statuses nicely when `statuses` is set. */
export function PieBreakdown({ data, statuses }: { data: Point[]; statuses?: boolean }) {
  const named = statuses ? data.map((d) => ({ ...d, name: statusLabels[d.name as OrderStatus] ?? d.name })) : data;
  return (
    <Frame><PieChart><Pie data={named} dataKey="value" nameKey="name" innerRadius={52} outerRadius={88} paddingAngle={2}>{named.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></Frame>
  );
}
export const StatusChart = ({ data }: { data: Point[] }) => <PieBreakdown data={data} statuses />;

/** Horizontal bars. Use `currency` for money values. */
export function HBarChart({ data, currency, color = "#B99A72" }: { data: Point[]; currency?: boolean; color?: string }) {
  return (
    <Frame height={Math.max(220, data.length * 38)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E8E5E0" /><XAxis type="number" fontSize={12} />
        <YAxis type="category" dataKey="name" fontSize={12} width={110} /><Tooltip formatter={currency ? money : undefined} /><Bar dataKey="value" fill={color} radius={[0, 6, 6, 0]} />
      </BarChart>
    </Frame>
  );
}
export const CategoryChart = ({ data }: { data: Point[] }) => <HBarChart data={data} currency />;

export function ColumnChart({ data }: { data: Point[] }) {
  return <Frame><BarChart data={data}>{grid}<XAxis dataKey="name" fontSize={11} /><YAxis fontSize={12} width={28} allowDecimals={false} /><Tooltip /><Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} /></BarChart></Frame>;
}
