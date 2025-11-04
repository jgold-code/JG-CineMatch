"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { getGenres, TMDBGenre } from "@/lib/tmdb"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"

const onboardingSchema = z.object({
  favoriteGenres: z.array(z.string()).min(1, "Select at least one genre"),
  streamingPlatforms: z.array(z.string()).min(1, "Select at least one platform"),
})

type OnboardingForm = z.infer<typeof onboardingSchema>

const STREAMING_PLATFORMS = [
  "Netflix",
  "Amazon Prime Video",
  "Disney+",
  "HBO Max",
  "Hulu",
  "Apple TV+",
  "Paramount+",
  "Peacock",
]

export default function OnboardingPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [genres, setGenres] = useState<TMDBGenre[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit, setValue, watch } = useForm<OnboardingForm>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      favoriteGenres: [],
      streamingPlatforms: [],
    },
  })

  const selectedGenres = watch("favoriteGenres")
  const selectedPlatforms = watch("streamingPlatforms")

  useEffect(() => {
    if (!session) {
      router.push("/auth/signin")
      return
    }

    async function loadGenres() {
      try {
        const response = await fetch("/api/tmdb/genres")
        const data = await response.json()
        setGenres(data.genres || [])
      } catch (error) {
        console.error("Failed to load genres:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadGenres()
  }, [session, router])

  const handleGenreToggle = (genreId: string) => {
    const current = selectedGenres || []
    if (current.includes(genreId)) {
      setValue("favoriteGenres", current.filter(id => id !== genreId))
    } else {
      setValue("favoriteGenres", [...current, genreId])
    }
  }

  const handlePlatformToggle = (platform: string) => {
    const current = selectedPlatforms || []
    if (current.includes(platform)) {
      setValue("streamingPlatforms", current.filter(p => p !== platform))
    } else {
      setValue("streamingPlatforms", [...current, platform])
    }
  }

  const onSubmit = async (data: OnboardingForm) => {
    if (!session?.user?.id) return

    setIsSubmitting(true)
    try {
      const response = await fetch("/api/user/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          favoriteGenres: data.favoriteGenres,
          streamingPlatforms: data.streamingPlatforms,
          onboardingCompleted: true,
        }),
      })

      if (response.ok) {
        router.push("/dashboard")
      } else {
        console.error("Failed to save preferences")
      }
    } catch (error) {
      console.error("Error saving preferences:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 py-8">
      <div className="container mx-auto max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Welcome to CineMatch!</CardTitle>
            <CardDescription>
              Help us personalize your recommendations by telling us your preferences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
              <div className="space-y-4">
                <Label>Select your favorite genres (at least one)</Label>
                <div className="flex flex-wrap gap-2">
                  {genres.map((genre) => (
                    <Button
                      key={genre.id}
                      type="button"
                      variant={selectedGenres?.includes(genre.id.toString()) ? "default" : "outline"}
                      onClick={() => handleGenreToggle(genre.id.toString())}
                    >
                      {genre.name}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <Label>Select your streaming platforms (at least one)</Label>
                <div className="flex flex-wrap gap-2">
                  {STREAMING_PLATFORMS.map((platform) => (
                    <Button
                      key={platform}
                      type="button"
                      variant={selectedPlatforms?.includes(platform) ? "default" : "outline"}
                      onClick={() => handlePlatformToggle(platform)}
                    >
                      {platform}
                    </Button>
                  ))}
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Continue to Dashboard"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

