"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { getPosterUrl, getBackdropUrl, TMDBDetails, TMDBTVDetails } from "@/lib/tmdb"
import { Heart, Plus, Star, Play, ArrowLeft } from "lucide-react"

export default function MediaDetailsPage({ params }: { params: { type: string; id: string } }) {
  const { data: session } = useSession()
  const router = useRouter()
  const [details, setDetails] = useState<TMDBDetails | TMDBTVDetails | null>(null)
  const [similar, setSimilar] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLiked, setIsLiked] = useState(false)
  const [isInWatchlist, setIsInWatchlist] = useState(false)
  const [userRating, setUserRating] = useState<number | null>(null)

  const mediaType = params.type as "movie" | "tv"
  const id = parseInt(params.id)

  useEffect(() => {
    if (isNaN(id)) {
      router.push("/dashboard")
      return
    }

    loadDetails()
    if (session?.user?.id) {
      checkUserInteractions()
    }
  }, [id, mediaType, session])

  async function loadDetails() {
    setIsLoading(true)
    try {
      const detailsResponse = await fetch(`/api/tmdb/details?type=${mediaType}&id=${id}`)
      if (!detailsResponse.ok) throw new Error("Failed to fetch details")
      
      const detailsData = await detailsResponse.json()
      setDetails(detailsData)

      // Load similar items via API
      const similarResponse = await fetch(`/api/tmdb/similar?type=${mediaType}&id=${id}&limit=10`)
      if (similarResponse.ok) {
        const similarData = await similarResponse.json()
        setSimilar(similarData)
      }
    } catch (error) {
      console.error("Failed to load details:", error)
      router.push("/dashboard")
    } finally {
      setIsLoading(false)
    }
  }

  async function checkUserInteractions() {
    if (!session?.user?.id) return

    try {
      const [ratingRes, watchlistRes] = await Promise.all([
        fetch(`/api/ratings?tmdbId=${id}&mediaType=${mediaType}`),
        fetch(`/api/watchlist?tmdbId=${id}&mediaType=${mediaType}`),
      ])

      if (ratingRes.ok) {
        const ratingData = await ratingRes.json()
        setIsLiked(ratingData.liked || false)
        setUserRating(ratingData.rating || null)
      }

      if (watchlistRes.ok) {
        const watchlistData = await watchlistRes.json()
        setIsInWatchlist(watchlistData.exists || false)
      }
    } catch (error) {
      console.error("Failed to check interactions:", error)
    }
  }

  const handleLike = async () => {
    if (!session?.user?.id) {
      router.push("/auth/signin")
      return
    }

    try {
      await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tmdbId: id,
          mediaType,
          liked: !isLiked,
        }),
      })
      setIsLiked(!isLiked)
    } catch (error) {
      console.error("Failed to toggle like:", error)
    }
  }

  const handleAddToWatchlist = async () => {
    if (!session?.user?.id) {
      router.push("/auth/signin")
      return
    }

    try {
      if (isInWatchlist) {
        await fetch("/api/watchlist", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tmdbId: id,
            mediaType,
          }),
        })
        setIsInWatchlist(false)
      } else {
        await fetch("/api/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tmdbId: id,
            mediaType,
          }),
        })
        setIsInWatchlist(true)
      }
    } catch (error) {
      console.error("Failed to toggle watchlist:", error)
    }
  }

  const handleRate = async (rating: number) => {
    if (!session?.user?.id) {
      router.push("/auth/signin")
      return
    }

    try {
      await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tmdbId: id,
          mediaType,
          rating,
        }),
      })
      setUserRating(rating)
    } catch (error) {
      console.error("Failed to rate:", error)
    }
  }

  const getTrailer = () => {
    if (!details?.videos?.results) return null
    const trailer = details.videos.results.find(
      v => v.type === "Trailer" && v.site === "YouTube"
    )
    return trailer
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!details) {
    return null
  }

  const trailer = getTrailer()
  const title = mediaType === "movie" ? (details as TMDBDetails).title : (details as TMDBTVDetails).name
  const releaseDate = mediaType === "movie" ? (details as TMDBDetails).release_date : (details as TMDBTVDetails).first_air_date

  return (
    <div className="min-h-screen bg-background">
      {/* Backdrop */}
      <div className="relative h-[60vh] w-full overflow-hidden">
        {details.backdrop_path && (
          <Image
            src={getBackdropUrl(details.backdrop_path)}
            alt={title}
            fill
            className="object-cover"
            priority
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <Button variant="ghost" onClick={() => router.back()} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Poster */}
          <div className="md:col-span-1">
            <div className="relative aspect-[2/3] rounded-lg overflow-hidden">
              <Image
                src={getPosterUrl(details.poster_path)}
                alt={title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
            </div>
          </div>

          {/* Details */}
          <div className="md:col-span-2 space-y-6">
            <div>
              <h1 className="text-4xl font-bold mb-2">{title}</h1>
              <div className="flex items-center gap-4 text-muted-foreground mb-4">
                <div className="flex items-center gap-1">
                  <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                  <span>{details.vote_average.toFixed(1)}</span>
                </div>
                <span>{new Date(releaseDate).getFullYear()}</span>
                {mediaType === "movie" && (details as TMDBDetails).runtime && (
                  <span>{(details as TMDBDetails).runtime} min</span>
                )}
                {mediaType === "tv" && (details as TMDBTVDetails).number_of_seasons && (
                  <span>{(details as TMDBTVDetails).number_of_seasons} seasons</span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {details.genres.map((genre) => (
                  <span
                    key={genre.id}
                    className="px-3 py-1 rounded-full bg-secondary text-sm"
                  >
                    {genre.name}
                  </span>
                ))}
              </div>

              <p className="text-lg mb-6">{details.overview}</p>

              {/* Actions */}
              <div className="flex flex-wrap gap-4 mb-6">
                <Button
                  variant={isLiked ? "default" : "outline"}
                  onClick={handleLike}
                >
                  <Heart className={`h-4 w-4 mr-2 ${isLiked ? "fill-current" : ""}`} />
                  {isLiked ? "Liked" : "Like"}
                </Button>
                <Button
                  variant={isInWatchlist ? "default" : "outline"}
                  onClick={handleAddToWatchlist}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {isInWatchlist ? "In Watchlist" : "Add to Watchlist"}
                </Button>
                {trailer && (
                  <Button
                    variant="outline"
                    onClick={() => window.open(`https://www.youtube.com/watch?v=${trailer.key}`, "_blank")}
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Watch Trailer
                  </Button>
                )}
              </div>

              {/* Rating */}
              <div className="space-y-2">
                <p className="text-sm font-medium">Your Rating:</p>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <Button
                      key={rating}
                      variant={userRating === rating ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleRate(rating)}
                    >
                      <Star className={`h-4 w-4 ${userRating === rating ? "fill-current" : ""}`} />
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cast */}
            {details.credits?.cast && details.credits.cast.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Cast</h2>
                <div className="flex gap-4 overflow-x-auto pb-4">
                  {details.credits.cast.slice(0, 10).map((actor) => (
                    <div key={actor.id} className="flex-shrink-0 text-center">
                      {actor.profile_path && (
                        <div className="relative w-24 h-24 rounded-full overflow-hidden mb-2">
                          <Image
                            src={getPosterUrl(actor.profile_path)}
                            alt={actor.name}
                            fill
                            className="object-cover"
                            sizes="96px"
                          />
                        </div>
                      )}
                      <p className="text-xs font-medium">{actor.name}</p>
                      <p className="text-xs text-muted-foreground">{actor.character}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Similar Items */}
        {similar.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-bold mb-4">Similar {mediaType === "movie" ? "Movies" : "TV Shows"}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {similar.map((item) => (
                <Link key={item.id} href={`/${mediaType}/${item.id}`}>
                  <Card className="group hover:shadow-lg transition-shadow">
                    <div className="relative aspect-[2/3] overflow-hidden rounded-t-lg">
                      <Image
                        src={getPosterUrl(item.poster_path)}
                        alt={item.title || item.name || "Media"}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform"
                        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                      />
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-sm line-clamp-2">
                        {item.title || item.name}
                      </h3>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

