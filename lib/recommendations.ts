import { prisma } from "@/lib/prisma"
import { TMDBMovie, TMDBTVShow } from "@/lib/tmdb"

export interface RecommendationScore {
  item: TMDBMovie | TMDBTVShow
  score: number
  reasons: string[]
}

export async function getPersonalizedRecommendations(
  userId: string,
  type: "movie" | "tv",
  limit: number = 20
): Promise<RecommendationScore[]> {
  // Get user preferences
  const preferences = await prisma.userPreference.findUnique({
    where: { userId },
  })

  // Get user ratings
  const ratings = await prisma.rating.findMany({
    where: { userId },
  })

  // Get liked items
  const likedItems = ratings.filter(r => r.liked || r.rating >= 4)

  if (likedItems.length === 0 && !preferences) {
    // No preferences or ratings, return empty
    return []
  }

  // Import TMDB functions dynamically to avoid server/client issues
  const { getPopularMovies, getPopularTVShows, getMovieDetails, getTVDetails } = await import("@/lib/tmdb")
  
  // Get popular items of the requested type
  const popularResponse = type === "movie" 
    ? await getPopularMovies(1)
    : await getPopularTVShows(1)
  
  const popularItems = popularResponse.results.slice(0, 50)

  // Score each item based on similarity
  const scoredItems: RecommendationScore[] = []

  for (const item of popularItems) {
    let score = 0
    const reasons: string[] = []

    // Skip items user has already rated
    const alreadyRated = ratings.some(
      r => r.tmdbId === item.id && r.mediaType === type
    )
    if (alreadyRated) continue

    // Genre matching
    if (preferences?.favoriteGenres && item.genre_ids) {
      const matchingGenres = item.genre_ids.filter(gid =>
        preferences.favoriteGenres.includes(gid.toString())
      )
      if (matchingGenres.length > 0) {
        score += matchingGenres.length * 10
        reasons.push(`Matches ${matchingGenres.length} of your favorite genres`)
      }
    }

    // Popularity boost
    score += Math.floor(item.popularity / 10)
    if (item.vote_average >= 7.5) {
      score += 15
      reasons.push("Highly rated")
    }

    // Actor matching (would require fetching details, simplified here)
    // In production, you'd cache actor data or fetch in batch

    scoredItems.push({
      item,
      score,
      reasons,
    })
  }

  // Sort by score and return top items
  return scoredItems
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export async function getSimilarItems(
  tmdbId: number,
  mediaType: "movie" | "tv",
  limit: number = 10
): Promise<(TMDBMovie | TMDBTVShow)[]> {
  const { getRecommendations } = await import("@/lib/tmdb")
  const response = await getRecommendations(mediaType, tmdbId)
  return response.results.slice(0, limit)
}

