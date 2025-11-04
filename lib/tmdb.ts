const TMDB_API_KEY = process.env.TMDB_API_KEY
const TMDB_API_URL = process.env.TMDB_API_URL || "https://api.themoviedb.org/3"

export interface TMDBMovie {
  id: number
  title: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date: string
  vote_average: number
  vote_count: number
  genre_ids: number[]
  adult: boolean
  original_language: string
  popularity: number
}

export interface TMDBTVShow {
  id: number
  name: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  first_air_date: string
  vote_average: number
  vote_count: number
  genre_ids: number[]
  adult: boolean
  original_language: string
  popularity: number
}

export interface TMDBCast {
  id: number
  name: string
  character: string
  profile_path: string | null
  order: number
}

export interface TMDBVideo {
  id: string
  key: string
  name: string
  site: string
  type: string
}

export interface TMDBGenre {
  id: number
  name: string
}

export interface TMDBDetails extends TMDBMovie {
  genres: TMDBGenre[]
  runtime?: number
  videos?: {
    results: TMDBVideo[]
  }
  credits?: {
    cast: TMDBCast[]
  }
}

export interface TMDBTVDetails extends TMDBTVShow {
  genres: TMDBGenre[]
  number_of_seasons?: number
  number_of_episodes?: number
  videos?: {
    results: TMDBVideo[]
  }
  credits?: {
    cast: TMDBCast[]
  }
}

async function fetchTMDB<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${TMDB_API_URL}${endpoint}`)
  url.searchParams.append("api_key", TMDB_API_KEY || "")
  
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value)
    })
  }

  const response = await fetch(url.toString())
  
  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.statusText}`)
  }

  return response.json()
}

export async function getPopularMovies(page: number = 1): Promise<{ results: TMDBMovie[] }> {
  return fetchTMDB("/movie/popular", { page: page.toString() })
}

export async function getPopularTVShows(page: number = 1): Promise<{ results: TMDBTVShow[] }> {
  return fetchTMDB("/tv/popular", { page: page.toString() })
}

export async function getMovieDetails(id: number): Promise<TMDBDetails> {
  return fetchTMDB(`/movie/${id}`, {
    append_to_response: "videos,credits"
  })
}

export async function getTVDetails(id: number): Promise<TMDBTVDetails> {
  return fetchTMDB(`/tv/${id}`, {
    append_to_response: "videos,credits"
  })
}

export async function getGenres(): Promise<{ genres: TMDBGenre[] }> {
  const [movieGenres, tvGenres] = await Promise.all([
    fetchTMDB<{ genres: TMDBGenre[] }>("/genre/movie/list"),
    fetchTMDB<{ genres: TMDBGenre[] }>("/genre/tv/list"),
  ])
  
  // Merge and deduplicate genres
  const genreMap = new Map<number, TMDBGenre>()
  movieGenres.genres.forEach(genre => genreMap.set(genre.id, genre))
  tvGenres.genres.forEach(genre => genreMap.set(genre.id, genre))
  
  return { genres: Array.from(genreMap.values()) }
}

export async function searchMovies(query: string, page: number = 1): Promise<{ results: TMDBMovie[] }> {
  return fetchTMDB("/search/movie", { query, page: page.toString() })
}

export async function searchTV(query: string, page: number = 1): Promise<{ results: TMDBTVShow[] }> {
  return fetchTMDB("/search/tv", { query, page: page.toString() })
}

export async function getRecommendations(mediaType: "movie" | "tv", id: number): Promise<{ results: (TMDBMovie | TMDBTVShow)[] }> {
  return fetchTMDB(`/${mediaType}/${id}/recommendations`)
}

export function getImageUrl(path: string | null, size: "w300" | "w500" | "w780" | "original" = "w500"): string {
  if (!path) return "/placeholder.svg"
  return `https://image.tmdb.org/t/p/${size}${path}`
}

export function getPosterUrl(path: string | null): string {
  return getImageUrl(path, "w500")
}

export function getBackdropUrl(path: string | null): string {
  return getImageUrl(path, "w780")
}

