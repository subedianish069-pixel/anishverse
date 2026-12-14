import { NextResponse } from "next/server";

const token = process.env.TMDB_ACCESS_TOKEN;

const headers = {
  Authorization: `Bearer ${token}`,
  accept: "application/json",
};

type TmdbItem = {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  poster_path?: string | null;
  backdrop_path?: string | null;
  original_language?: string;
  genre_ids?: number[];
};

// Loads one TMDB list. If it fails, we return an empty list instead of crashing.
async function fetchResults(url: string) {
  try {
    const response = await fetch(url, { headers, cache: "no-store" });

    if (!response.ok) {
      return { ok: false, status: response.status, results: [] as TmdbItem[] };
    }

    const data = await response.json();
    return { ok: true, status: 200, results: (data.results || []) as TmdbItem[] };
  } catch {
    return { ok: false, status: 500, results: [] as TmdbItem[] };
  }
}

function isAnime(item: TmdbItem) {
  return item.original_language === "ja" && (item.genre_ids || []).includes(16);
}

function isKorean(item: TmdbItem) {
  return item.original_language === "ko";
}

// Mixes two lists: two titles from the main list, then one from the extra list.
// Duplicates are removed.
function mixLists(main: TmdbItem[], extra: TmdbItem[]) {
  const seen = new Set<number>();
  const mixed: TmdbItem[] = [];

  const add = (item: TmdbItem) => {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      mixed.push(item);
    }
  };

  let m = 0;
  let e = 0;

  while (m < main.length || e < extra.length) {
    for (let i = 0; i < 2 && m < main.length; i++) add(main[m++]);
    if (e < extra.length) add(extra[e++]);
  }

  return mixed;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const query = searchParams.get("query") || "";
  const type = searchParams.get("type") || "movie";

  const allowedTypes = ["movie", "tv", "anime", "kdrama"];

  if (!allowedTypes.includes(type)) {
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }

  if (!token) {
    return NextResponse.json(
      { error: "TMDB token is missing" },
      { status: 500 }
    );
  }

  let mainUrl = "";
  let hindiUrl = "";

  if (query.trim()) {
    if (type === "movie") {
      mainUrl = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query)}&language=en-US`;
    } else {
      mainUrl = `https://api.themoviedb.org/3/search/tv?query=${encodeURIComponent(query)}&language=en-US`;
    }
  } else {
    // Randomly select a TMDB page on each request.
    const randomPage = Math.floor(Math.random() * 10) + 1;
    const hindiPage = Math.floor(Math.random() * 5) + 1;

    if (type === "movie") {
      mainUrl = `https://api.themoviedb.org/3/movie/popular?language=en-US&page=${randomPage}`;
      hindiUrl = `https://api.themoviedb.org/3/discover/movie?with_original_language=hi&sort_by=popularity.desc&vote_count.gte=20&language=en-US&page=${hindiPage}`;
    } else if (type === "tv") {
      mainUrl = `https://api.themoviedb.org/3/tv/popular?language=en-US&page=${randomPage}`;
      hindiUrl = `https://api.themoviedb.org/3/discover/tv?with_original_language=hi&sort_by=popularity.desc&vote_count.gte=5&language=en-US&page=${hindiPage}`;
    } else if (type === "anime") {
      mainUrl = `https://api.themoviedb.org/3/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&language=en-US&page=${randomPage}`;
    } else {
      mainUrl = `https://api.themoviedb.org/3/discover/tv?with_original_language=ko&sort_by=popularity.desc&language=en-US&page=${randomPage}`;
    }
  }

  const [mainResult, hindiResult] = await Promise.all([
    fetchResults(mainUrl),
    hindiUrl
      ? fetchResults(hindiUrl)
      : Promise.resolve({ ok: true, status: 200, results: [] as TmdbItem[] }),
  ]);

  // The main list must work. The Hindi list is a bonus.
  if (!mainResult.ok) {
    return NextResponse.json(
      { error: "TMDB request failed" },
      { status: mainResult.status }
    );
  }

  let main = mainResult.results;
  let hindi = hindiResult.results.slice(0, 10);

  // Series tab: anime and K-dramas live in their own tabs
  if (type === "tv") {
    main = main.filter((item) => !isAnime(item) && !isKorean(item));
    hindi = hindi.filter((item) => !isAnime(item) && !isKorean(item));
  }

  if (type === "anime" && query.trim()) {
    main = main.filter((item) => isAnime(item));
  }

  if (type === "kdrama" && query.trim()) {
    main = main.filter((item) => isKorean(item));
  }

  const combined = hindi.length > 0 ? mixLists(main, hindi) : main;

  const results = combined.map((item) => ({
    id: item.id,
    title: type === "movie" ? item.title : item.name,
    overview: item.overview,
    release_date: type === "movie" ? item.release_date : item.first_air_date,
    rating: item.vote_average,
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    media_type: type === "movie" ? "movie" : "tv",
  }));

  return NextResponse.json({ results });
}