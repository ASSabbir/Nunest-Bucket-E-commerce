// Bangladesh is UTC+6 with no daylight saving. Coupon/campaign dates are Dhaka calendar days.
export const dhakaDay = (d = new Date()) => new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 10); // YYYY-MM-DD

/** True when `now` is inside [start 00:00, end 23:59:59] Dhaka time (end date inclusive). */
export const isWithin = (start: string, end: string, now = new Date()) =>
  now >= new Date(`${start}T00:00:00+06:00`) && now <= new Date(`${end}T23:59:59+06:00`);
