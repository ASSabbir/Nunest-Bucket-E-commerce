/**
 * For server-rendered pages: if the backend is down or slow, return null instead of crashing the page.
 * The page then shows the shop without data (plus a friendly notice) and the browser tries again by itself.
 */
export async function safe<T>(job: Promise<T>): Promise<T | null> {
  try {
    return await job;
  } catch (e) {
    console.warn("[storefront] data unavailable:", (e as Error).message);
    return null;
  }
}