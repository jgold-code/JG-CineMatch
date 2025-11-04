import { getServerSession } from "next-auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function middleware(request: NextRequest) {
  const session = await getServerSession(authOptions)
  const pathname = request.nextUrl.pathname

  // Public routes
  if (pathname === "/" || pathname.startsWith("/auth/")) {
    return NextResponse.next()
  }

  // Protected routes
  if (!session?.user?.id) {
    return NextResponse.redirect(new URL("/auth/signin", request.url))
  }

  // Check onboarding status
  if (pathname !== "/onboarding" && pathname !== "/auth/signin") {
    try {
      const preferences = await prisma.userPreference.findUnique({
        where: { userId: session.user.id },
      })

      if (!preferences?.onboardingCompleted) {
        return NextResponse.redirect(new URL("/onboarding", request.url))
      }
    } catch (error) {
      console.error("Middleware error:", error)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}

