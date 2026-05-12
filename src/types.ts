/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Genre hem type hem runtime değer olarak kullanılıyor (Genre.SCIFI gibi)
export const Genre = {
  SCIFI: "Sci-Fi",
  CYBERPUNK: "Cyberpunk",
  ACTION: "Action",
  HORROR: "Horror",
  MYSTERY: "Mystery",
  ADVENTURE: "Adventure",
  COMEDY: "Comedy",
  DRAMA: "Drama",
  ROMANCE: "Romance",
  THRILLER: "Thriller",
  WAR: "War",
  WESTERN: "Western",
  CRIME: "Crime",
  FANTASY: "Fantasy",
  ANIMATION: "Animation",
} as const;
export type Genre = typeof Genre[keyof typeof Genre];

export interface Movie {
  movie_id: number;
  title: string;
  year: number;
  genres: string; // Örn: "Comedy|Drama|Romance"
  vote_average: number;
  imdb_id: string;
  tmdb_id: string;
}

export type View = "home" | "analysis" | "recommend" | "details" | "login" | "register" | "tinder" | "profile";

// Statik Sayfa Bilgileri (Aynı kalıyor)
export interface ProjectInfo {
  title: string;
  description: string;
  dataset: string;
  algorithm: string;
  goal: string;
  system: string;
}

export interface DatasetStats {
  users: number;
  movies: number;
  ratings: number;
  uniqueTags: number;
}

// API'den dönen Yanıt (Response) Yapısı (FastAPI formatımıza göre eklendi)
export interface ApiResponse {
  status: string;
  data?: Movie[];
  recommendations?: Movie[];
  target_movie_id?: number;
  filters?: {
    min_year: number | null;
    genre: string | null;
  };
  process_time_ms?: number;
  message?: string;
}

export interface RecommendationResult extends Movie {
  reason?: string;
  ratingCount?: number;
}