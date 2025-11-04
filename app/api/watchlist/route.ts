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

  const watchlistItem = await prisma.watchlistItem.findUnique({
    where: {
      userId_tmdbId_mediaType: {
        userId: session.user.id,
        tmdbId,
        mediaType,
      },
    },
  })

  return NextResponse.json({ exists: !!watchlistItem })
}

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { tmdbId, mediaType } = body

  if (!tmdbId || !mediaType) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 })
  }

  const watchlistItem = await prisma.watchlistItem.create({
    data: {
      userId: session.user.id,
      tmdbId,
      mediaType,
    },
  })

  return NextResponse.json(watchlistItem)
}

export async function DELETE(request: NextRequest) {
  const session = await getServerAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { tmdbId, mediaType } = body

  if (!tmdbId || !mediaType) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 })
  }

  await prisma.watchlistItem.delete({
    where: {
      userId_tmdbId_mediaType: {
        userId: session.user.id,
        tmdbId,
        mediaType,
      },
    },
  })

  return NextResponse.json({ success: true })
}

