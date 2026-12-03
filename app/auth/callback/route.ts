import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
export async function GET(request: NextRequest) {
  const client = await db();
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next");
  if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error)
      return NextResponse.redirect(
        new URL(
          next && /^\/s\/[a-f0-9]{64}$/.test(next) ? next : "/dashboard",
          process.env.APP_URL,
        ),
      );
  }
  return NextResponse.redirect(
    new URL("/login?error=verification", process.env.APP_URL),
  );
}
