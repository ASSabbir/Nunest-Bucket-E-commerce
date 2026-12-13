/** An error that is safe to show to the caller. Anything else becomes a generic 500. */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public headers: Record<string, string> = {},
    public details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, details?: unknown) => new HttpError(400, "bad_request", message, {}, details);
export const unauthorized = (message = "Please sign in.") => new HttpError(401, "unauthorized", message);
export const forbidden = (message = "You don't have permission to do that.") => new HttpError(403, "forbidden", message);
export const notFound = (message = "Not found.") => new HttpError(404, "not_found", message);
export const conflict = (message: string) => new HttpError(409, "conflict", message);
export const tooMany = (retryAfterSec: number, message = "Too many requests. Please try again later.") =>
  new HttpError(429, "rate_limited", message, { "Retry-After": String(Math.max(1, Math.ceil(retryAfterSec))) });
export const unavailable = (message = "Service temporarily unavailable.") => new HttpError(503, "unavailable", message);
