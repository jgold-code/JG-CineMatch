import { getServerSession } from "next-auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { authOptions } from "@/lib/auth"

export async function middleware(request: NextRequest) {
  const session = await getServerSession(authOptions)
  const pathname = request.nextUrl.pathname

  // Public routes
  if (pathname === "/" || pathname.startsWith("/auth/") || pathname.startsWith("/api/")) {
    return NextResponse.next()
  }

  // Protected routes - redirect to signin if not authenticated
  if (!session?.user?.id) {
    return NextResponse.redirect(new URL("/auth/signin", request.url))
  }

  // Note: Onboarding check is now handled client-side to avoid database calls in middleware
  // This improves performance on Vercel edge runtime

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|placeholder.svg).*)",
  ],
}

