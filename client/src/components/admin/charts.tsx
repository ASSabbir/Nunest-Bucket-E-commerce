"use client";
import dynamic from "next/dynamic";

// The chart library is heavy, so it loads lazily (and only inside admin pages).
// Next.js requires the options object to be written inline in every dynamic() call.
const Loading = () => <div className="skeleton h-64 rounded-xl" />;

export const MonthlySalesChart = dynamic(() => import("./AdminCharts").then((m) => m.MonthlySalesChart), { ssr: false, loading: Loading });
export const DailyOrdersChart = dynamic(() => import("./AdminCharts").then((m) => m.DailyOrdersChart), { ssr: false, loading: Loading });
export const StatusChart = dynamic(() => import("./AdminCharts").then((m) => m.StatusChart), { ssr: false, loading: Loading });
export const CategoryChart = dynamic(() => import("./AdminCharts").then((m) => m.CategoryChart), { ssr: false, loading: Loading });
export const RevenueAreaChart = dynamic(() => import("./AdminCharts").then((m) => m.RevenueAreaChart), { ssr: false, loading: Loading });
export const PieBreakdown = dynamic(() => import("./AdminCharts").then((m) => m.PieBreakdown), { ssr: false, loading: Loading });
export const HBarChart = dynamic(() => import("./AdminCharts").then((m) => m.HBarChart), { ssr: false, loading: Loading });
export const ColumnChart = dynamic(() => import("./AdminCharts").then((m) => m.ColumnChart), { ssr: false, loading: Loading });
