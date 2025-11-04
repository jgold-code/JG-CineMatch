"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { getPosterUrl } from "@/lib/tmdb"
import { Star, X } from "lucide-react"

interface WatchlistItem {
  id: string
  tmdbId: number
  mediaType: "movie" | "tv"
  createdAt: string
}

interface MediaDetails {
  id: number
  title?: string
  name?: string
  poster_path: string | null
  vote_average: number
}

export default function WatchlistPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [items, setItems] = useState<WatchlistItem[]>([])
  const [mediaDetails, setMediaDetails] = useState<Record<number, MediaDetails>>({})
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
      return
    }

    if (status === "authenticated") {
      loadWatchlist()
    }
  }, [status, router])

  async function loadWatchlist() {
    setIsLoading(true)
    try {
      const response = await fetch("/api/watchlist/list")
      if (response.ok) {
        const data = await response.json()
        setItems(data)

        // Load details for all items via API
        const detailsPromises = data.map(async (item: WatchlistItem) => {
          try {
            const detailsResponse = await fetch(`/api/tmdb/details?type=${item.mediaType}&id=${item.tmdbId}`)
            if (!detailsResponse.ok) return null
            const details = await detailsResponse.json()
            return { tmdbId: item.tmdbId, details }
          } catch (error) {
            console.error(`Failed to load details for ${item.tmdbId}:`, error)
            return null
          }
        })

        const detailsResults = await Promise.all(detailsPromises)
        const detailsMap: Record<number, MediaDetails> = {}
        detailsResults.forEach((result) => {
          if (result) {
            detailsMap[result.tmdbId] = result.details
          }
        })
        setMediaDetails(detailsMap)
      }
    } catch (error) {
      console.error("Failed to load watchlist:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemove = async (tmdbId: number, mediaType: "movie" | "tv") => {
    try {
      await fetch("/api/watchlist", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tmdbId, mediaType }),
      })
      setItems(items.filter(item => !(item.tmdbId === tmdbId && item.mediaType === mediaType)))
      const newDetails = { ...mediaDetails }
      delete newDetails[tmdbId]
      setMediaDetails(newDetails)
    } catch (error) {
      console.error("Failed to remove from watchlist:", error)
    }
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="text-2xl font-bold">
            CineMatch
          </Link>
          <Link href="/dashboard">
            <Button variant="ghost">Back to Dashboard</Button>
          </Link>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">My Watchlist</h1>

        {items.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">Your watchlist is empty</p>
            <Link href="/dashboard">
              <Button>Browse Movies & TV Shows</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {items.map((item) => {
              const details = mediaDetails[item.tmdbId]
              if (!details) return null

              return (
                <Card key={item.id} className="group hover:shadow-lg transition-shadow">
                  <Link href={`/${item.mediaType}/${item.tmdbId}`}>
                    <div className="relative aspect-[2/3] overflow-hidden rounded-t-lg">
                      <Image
                        src={getPosterUrl(details.poster_path)}
                        alt={details.title || details.name || "Media"}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform"
                        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                      />
                    </div>
                  </Link>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-sm line-clamp-2 flex-1">
                        {details.title || details.name}
                      </h3>
                      <div className="flex items-center gap-1 ml-2">
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        <span className="text-xs">{details.vote_average.toFixed(1)}</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemove(item.tmdbId, item.mediaType)}
                      className="w-full"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Remove
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

