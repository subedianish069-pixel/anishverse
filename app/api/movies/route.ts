
import { NextResponse } from "next/server";

const token = process.env.TMDB_ACCESS_TOKEN;

const headers = {
  Authorization: `Bearer ${token}`,
  accept: "application/json",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const query = searchParams.get("query") || "";
  const type = searchParams.get("type") || "movie";

  const allowedTypes = ["movie", "tv", "anime", "kdrama"];

  if (!allowedTypes.includes(type)) {
    return NextResponse.json(
      { error: "Invalid category" },
      { status: 400 }
    );
  }

  if (!token) {
    return NextResponse.json(
      { error: "TMDB token is missing" },
      { status: 500 }
    );
  }

  let url = "";

  if (query.trim()) {
    if (type === "movie") {
      url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query)}&language=en-US`;
    } else {
      url = `https://api.themoviedb.org/3/search/tv?query=${encodeURIComponent(query)}&language=en-US`;
    }
  } else {
    // Randomly select a TMDB page on each request.
    const randomPage = Math.floor(Math.random() * 10) + 1;

    if (type === "movie") {
      url = `https://api.themoviedb.org/3/movie/popular?language=en-US&page=${randomPage}`;
    } else if (type === "tv") {
      url = `https://api.themoviedb.org/3/tv/popular?language=en-US&page=${randomPage}`;
    } else if (type === "anime") {
      url = `https://api.themoviedb.org/3/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&language=en-US&page=${randomPage}`;
    } else {
      url = `https://api.themoviedb.org/3/discover/tv?with_original_language=ko&sort_by=popularity.desc&language=en-US&page=${randomPage}`;
    }
  }

  const response = await fetch(url, {
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    return NextResponse.json(
      { error: "TMDB request failed" },
      { status: response.status }
    );
  }

  const data = await response.json();

  let results = data.results || [];

  if (type === "anime" && query.trim()) {
    results = results.filter(
      (item: any) =>
        item.original_language === "ja" &&
        (item.genre_ids || []).includes(16)
    );
  }

  if (type === "kdrama" && query.trim()) {
    results = results.filter(
      (item: any) => item.original_language === "ko"
    );
  }

  results = results.map((item: any) => ({
    id: item.id,
    title: type === "movie" ? item.title : item.name,
    overview: item.overview,
    release_date:
      type === "movie" ? item.release_date : item.first_air_date,
    rating: item.vote_average,
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    media_type: type === "movie" ? "movie" : "tv",
  }));

  return NextResponse.json({ results });
}
