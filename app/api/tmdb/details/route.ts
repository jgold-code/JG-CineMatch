import { NextRequest, NextResponse } from "next/server"
import { getMovieDetails, getTVDetails } from "@/lib/tmdb"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const type = searchParams.get("type")
  const id = searchParams.get("id")

  if (!type || !id) {
    return NextResponse.json(
      { error: "Missing type or id parameter" },
      { status: 400 }
    )
  }

  try {
    const details = type === "movie"
      ? await getMovieDetails(parseInt(id))
      : await getTVDetails(parseInt(id))

    return NextResponse.json(details)
  } catch (error) {
    console.error("Failed to fetch details:", error)
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    )
  }
}

