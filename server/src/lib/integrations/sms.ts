import { env } from "../env";
import { log, maskPhone } from "../log";

/** Sends one text message. Throws on failure (callers decide what to tell the user). */
export async function sendSms(phone: string, message: string): Promise<void> {
  const e = env();
    if (e.SMS_PROVIDER === "none") throw new Error("SMS is not enabled on this server");
  if (e.SMS_PROVIDER === "console") {
    // Development only (env() refuses this provider in production).
    log.info("sms_console", { to: maskPhone(phone), message });
    return;
  }
  // BulkSMSBD. Check the endpoint and success code against your provider dashboard before launch.
  const base = process.env.BULKSMSBD_URL || "https://bulksmsbd.net/api/smsapi";
  const url = new URL(base);
  url.search = new URLSearchParams({ api_key: e.BULKSMSBD_API_KEY!, type: "text", number: `88${phone}`, senderid: e.BULKSMSBD_SENDER_ID!, message }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000), redirect: "error" });
  const body = (await res.json().catch(() => ({}))) as { response_code?: number };
  if (!res.ok || (body.response_code !== undefined && body.response_code !== 202)) {
    log.error("sms_failed", { to: maskPhone(phone), status: res.status, code: body.response_code });
    throw new Error("SMS provider rejected the message");
  }
}
