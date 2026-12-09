import { NextResponse, type NextRequest } from "next/server";

// Demo route guard: sends visitors without the demo admin cookie to the login page.
// In production, replace this with a real server-side session check.
export function middleware(req: NextRequest) {
  const loggedIn = req.cookies.get("nb_admin")?.value === "1";
  const isLogin = req.nextUrl.pathname === "/admin/login";
  if (isLogin && loggedIn) return NextResponse.redirect(new URL("/admin", req.url));
  if (!isLogin && !loggedIn) return NextResponse.redirect(new URL("/admin/login", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
