import { NextRequest, NextResponse } from "next/server"
import { getSimilarItems } from "@/lib/recommendations"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const type = searchParams.get("type") as "movie" | "tv"
  const id = searchParams.get("id")
  const limit = parseInt(searchParams.get("limit") || "10")

  if (!type || !id) {
    return NextResponse.json(
      { error: "Missing type or id parameter" },
      { status: 400 }
    )
  }

  try {
    const similar = await getSimilarItems(parseInt(id), type, limit)
    return NextResponse.json(similar)
  } catch (error) {
    console.error("Failed to fetch similar items:", error)
    return NextResponse.json(
      { error: "Failed to fetch similar items" },
      { status: 500 }
    )
  }
}

