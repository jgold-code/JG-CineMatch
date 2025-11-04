import { NextRequest, NextResponse } from "next/server"
import { getPopularMovies, getPopularTVShows } from "@/lib/tmdb"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const type = searchParams.get("type") || "movie"
  const page = parseInt(searchParams.get("page") || "1")

  try {
    const data = type === "movie"
      ? await getPopularMovies(page)
      : await getPopularTVShows(page)

    return NextResponse.json(data)
  } catch (error) {
    console.error("Failed to fetch popular media:", error)
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    )
  }
}

