import { getServerAuthSession } from "@/lib/auth-helpers"
import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { favoriteGenres, streamingPlatforms, onboardingCompleted } = body

  const preferences = await prisma.userPreference.upsert({
    where: { userId: session.user.id },
    update: {
      favoriteGenres: favoriteGenres || undefined,
      streamingPlatforms: streamingPlatforms || undefined,
      onboardingCompleted: onboardingCompleted !== undefined ? onboardingCompleted : undefined,
    },
    create: {
      userId: session.user.id,
      favoriteGenres: favoriteGenres || [],
      streamingPlatforms: streamingPlatforms || [],
      onboardingCompleted: onboardingCompleted || false,
    },
  })

  return NextResponse.json(preferences)
}

