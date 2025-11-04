import { getServerAuthSession } from "@/lib/auth-helpers"
import { NextRequest, NextResponse } from "next/server"
import { getPersonalizedRecommendations } from "@/lib/recommendations"

export async function GET(request: NextRequest) {
  const session = await getServerAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const searchParams = request.nextUrl.searchParams
  const type = (searchParams.get("type") || "movie") as "movie" | "tv"
  const limit = parseInt(searchParams.get("limit") || "20")

  try {
    const recommendations = await getPersonalizedRecommendations(
      session.user.id,
      type,
      limit
    )

    return NextResponse.json(recommendations)
  } catch (error) {
    console.error("Failed to fetch recommendations:", error)
    return NextResponse.json(
      { error: "Failed to fetch recommendations" },
      { status: 500 }
    )
  }
}

