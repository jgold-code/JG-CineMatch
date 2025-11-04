"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getPosterUrl } from "@/lib/tmdb"
import { Heart, Plus, Star } from "lucide-react"
import { signOut } from "next-auth/react"

interface MediaItem {
  id: number
  title?: string
  name?: string
  poster_path: string | null
  vote_average: number
  mediaType: "movie" | "tv"
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [movies, setMovies] = useState<MediaItem[]>([])
  const [tvShows, setTvShows] = useState<MediaItem[]>([])
  const [recommendedMovies, setRecommendedMovies] = useState<MediaItem[]>([])
  const [recommendedTV, setRecommendedTV] = useState<MediaItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"movies" | "tv">("movies")

  useEffect(() => {
    if (status === "authenticated" && session?.user?.id) {
      // Check onboarding status
      checkOnboarding()
      loadDashboardData()
    }
  }, [status, session])

  async function checkOnboarding() {
    if (!session?.user?.id) return
    
    try {
      const response = await fetch("/api/user/preferences")
      if (response.ok) {
        const prefs = await response.json()
        if (!prefs?.onboardingCompleted) {
          router.push("/onboarding")
        }
      }
    } catch (error) {
      console.error("Failed to check onboarding:", error)
    }
  }

  async function loadDashboardData() {
    if (!session?.user?.id) return

    setIsLoading(true)
    try {
      // Load popular items via API
      const [moviesRes, tvRes] = await Promise.all([
        fetch("/api/tmdb/popular?type=movie&page=1").then(r => r.json()),
        fetch("/api/tmdb/popular?type=tv&page=1").then(r => r.json()),
      ])

      const moviesData: MediaItem[] = moviesRes.results?.map((m: any) => ({
        ...m,
        title: m.title,
        mediaType: "movie" as const,
      })) || []
      const tvData: MediaItem[] = tvRes.results?.map((t: any) => ({
        ...t,
        name: t.name,
        mediaType: "tv" as const,
      })) || []

      setMovies(moviesData)
      setTvShows(tvData)

      // Load personalized recommendations via API
      try {
        const [movieRecsRes, tvRecsRes] = await Promise.all([
          fetch(`/api/recommendations?type=movie&limit=10`).then(r => r.json()),
          fetch(`/api/recommendations?type=tv&limit=10`).then(r => r.json()),
        ])

        const movieRecs = Array.isArray(movieRecsRes) ? movieRecsRes : []
        const tvRecs = Array.isArray(tvRecsRes) ? tvRecsRes : []

        setRecommendedMovies(movieRecs.map((r: any) => ({ ...r.item, mediaType: "movie" as const })))
        setRecommendedTV(tvRecs.map((r: any) => ({ ...r.item, mediaType: "tv" as const })))
      } catch (error) {
        console.error("Failed to load recommendations:", error)
        // Fallback to popular if recommendations fail
        setRecommendedMovies(moviesData.slice(0, 10))
        setRecommendedTV(tvData.slice(0, 10))
      }
    } catch (error) {
      console.error("Failed to load dashboard data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLike = async (tmdbId: number, mediaType: "movie" | "tv") => {
    if (!session?.user?.id) return

    try {
      await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tmdbId,
          mediaType,
          liked: true,
        }),
      })
      // Reload recommendations
      loadDashboardData()
    } catch (error) {
      console.error("Failed to like item:", error)
    }
  }

  const handleAddToWatchlist = async (tmdbId: number, mediaType: "movie" | "tv") => {
    if (!session?.user?.id) return

    try {
      await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tmdbId,
          mediaType,
        }),
      })
    } catch (error) {
      console.error("Failed to add to watchlist:", error)
    }
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  const MediaCard = ({ item }: { item: MediaItem }) => (
    <Card className="group hover:shadow-lg transition-shadow">
      <Link href={`/${item.mediaType}/${item.id}`}>
        <div className="relative aspect-[2/3] overflow-hidden rounded-t-lg">
          <Image
            src={getPosterUrl(item.poster_path)}
            alt={item.title || item.name || "Media"}
            fill
            className="object-cover group-hover:scale-105 transition-transform"
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          />
        </div>
      </Link>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-sm line-clamp-2 flex-1">
            {item.title || item.name}
          </h3>
          <div className="flex items-center gap-1 ml-2">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            <span className="text-xs">{item.vote_average.toFixed(1)}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => handleLike(item.id, item.mediaType)}
            className="flex-1"
          >
            <Heart className="h-4 w-4 mr-1" />
            Like
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => handleAddToWatchlist(item.id, item.mediaType)}
            className="flex-1"
          >
            <Plus className="h-4 w-4 mr-1" />
            Watchlist
          </Button>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="text-2xl font-bold">
            CineMatch
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/watchlist">
              <Button variant="ghost">Watchlist</Button>
            </Link>
            <Button variant="outline" onClick={() => signOut()}>
              Sign Out
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "movies" | "tv")}>
          <TabsList className="mb-6">
            <TabsTrigger value="movies">Movies</TabsTrigger>
            <TabsTrigger value="tv">TV Shows</TabsTrigger>
          </TabsList>

          <TabsContent value="movies" className="space-y-8">
            {recommendedMovies.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Recommended for You</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {recommendedMovies.map((item) => (
                    <MediaCard key={`rec-${item.id}`} item={item} />
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-2xl font-bold mb-4">Popular Movies</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {movies.map((item) => (
                  <MediaCard key={`movie-${item.id}`} item={item} />
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="tv" className="space-y-8">
            {recommendedTV.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Recommended for You</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {recommendedTV.map((item) => (
                    <MediaCard key={`rec-${item.id}`} item={item} />
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-2xl font-bold mb-4">Popular TV Shows</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {tvShows.map((item) => (
                  <MediaCard key={`tv-${item.id}`} item={item} />
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

