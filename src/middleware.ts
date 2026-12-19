// Optional password for the owner's dashboard. Set DASHBOARD_PASSWORD to turn
// it on. The chat itself (widget, chat window and its two APIs) and the demo
// website stay open, because website visitors use them.
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC = ["/embed", "/api/chat", "/api/lead", "/widget.js", "/demo-site"];

export function middleware(req: NextRequest) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password || PUBLIC.some((p) => req.nextUrl.pathname.startsWith(p))) return NextResponse.next();
  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    const decoded = atob(header.slice(6));
    if (decoded.slice(decoded.indexOf(":") + 1) === password) return NextResponse.next();
  }
  return new NextResponse("Sign in required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Dashboard"' } });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
