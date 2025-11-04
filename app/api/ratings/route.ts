import { getServerAuthSession } from "@/lib/auth-helpers"
import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const session = await getServerAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const searchParams = request.nextUrl.searchParams
  const tmdbId = parseInt(searchParams.get("tmdbId") || "0")
  const mediaType = searchParams.get("mediaType") || ""

  if (!tmdbId || !mediaType) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 })
  }

  const rating = await prisma.rating.findUnique({
    where: {
      userId_tmdbId_mediaType: {
        userId: session.user.id,
        tmdbId,
        mediaType,
      },
    },
  })

  return NextResponse.json({
    rating: rating?.rating || null,
    liked: rating?.liked || false,
  })
}

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { tmdbId, mediaType, rating, liked } = body

  if (!tmdbId || !mediaType) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 })
  }

  const ratingData = await prisma.rating.upsert({
    where: {
      userId_tmdbId_mediaType: {
        userId: session.user.id,
        tmdbId,
        mediaType,
      },
    },
    update: {
      rating: rating !== undefined ? rating : undefined,
      liked: liked !== undefined ? liked : undefined,
    },
    create: {
      userId: session.user.id,
      tmdbId,
      mediaType,
      rating: rating || 0,
      liked: liked || false,
    },
  })

  return NextResponse.json(ratingData)
}

