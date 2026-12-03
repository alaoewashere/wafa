import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          values.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: request.nextUrl.protocol === "https:",
            }),
          );
        },
      },
    },
  );
  const {
    data: { user },
  } = await client.auth.getUser();
  const path = request.nextUrl.pathname;
  if (
    (path.startsWith("/dashboard") ||
      path.startsWith("/onboarding") ||
      /^\/s\/[a-f0-9]{64}$/.test(path)) &&
    (!user?.email_confirmed_at || user.is_anonymous)
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    if (path.startsWith("/s/")) url.searchParams.set("next", path);
    const denied = NextResponse.redirect(url);
    denied.headers.set("Cache-Control", "private, no-store");
    return denied;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|brand|favicon.ico).*)"],
};
