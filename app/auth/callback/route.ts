import { NextResponse, type NextRequest } from "next/server"
import { createServerSupabase } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  // Only allow same-site relative paths, so this can't become an open redirect.
  const next = searchParams.get("next") ?? "/"
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/"

  const supabase = await createServerSupabase()
  if (code && supabase) await supabase.auth.exchangeCodeForSession(code)

  return NextResponse.redirect(new URL(safeNext, origin))
}
