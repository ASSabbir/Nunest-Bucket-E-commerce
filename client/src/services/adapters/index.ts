import { apiAdapter } from "./api.adapter";
import { mockAdapter } from "./mock.adapter";
import type { DataAdapter } from "./types";

// The ONE place that decides where data comes from.
const dataMode = process.env.NEXT_PUBLIC_DATA_MODE ?? "mock";
export const dataAdapter: DataAdapter = dataMode === "api" ? apiAdapter : mockAdapter;
