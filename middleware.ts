import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSupabaseSession(request);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/inbox/:path*",
    "/insights/:path*",
    "/locations/:path*",
    "/onboarding/:path*",
    "/settings/:path*",
    "/team/:path*",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/verify",
  ],
};
