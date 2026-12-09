import axios from "axios";

// One configured Axios instance for the future REST API.
export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Central place to normalise errors (add auth headers or logging here later).
apiClient.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(new Error(err.response?.data?.message ?? err.message ?? "Request failed")),
);
