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

type FetchResult = {
  ok: boolean;
  status: number;
  results: TmdbItem[];
};

// Genres we do NOT want in the Series tab:
// Talk (10767), Reality (10764), News (10763), Soap (10766),
// Kids (10762) and Animation (16).
const SKIP_SERIES_GENRES = "10767,10764,10763,10766,10762,16";

// Loads one TMDB list. If it fails, we return an empty list instead of crashing.
async function fetchResults(url: string): Promise<FetchResult> {
  try {
    const response = await fetch(url, { headers, cache: "no-store" });

    if (!response.ok) {
      return { ok: false, status: response.status, results: [] };
    }

    const data = await response.json();
    return { ok: true, status: 200, results: data.results || [] };
  } catch {
    return { ok: false, status: 500, results: [] };
  }
}

function isAnime(item: TmdbItem) {
  return item.original_language === "ja" && (item.genre_ids || []).includes(16);
}

function isKorean(item: TmdbItem) {
  return item.original_language === "ko";
}

// Two different random page numbers between 1 and max.
function twoPages(max: number) {
  const first = Math.floor(Math.random() * max) + 1;
  let second = Math.floor(Math.random() * max) + 1;
  if (second === first) second = (first % max) + 1;
  return [first, second];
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

  let mainUrls: string[] = [];
  let hindiUrl = "";

  if (query.trim()) {
    if (type === "movie") {
      mainUrls = [
        `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query)}&language=en-US`,
      ];
    } else {
      mainUrls = [
        `https://api.themoviedb.org/3/search/tv?query=${encodeURIComponent(query)}&language=en-US`,
      ];
    }
  } else {
    const [pageA, pageB] = twoPages(10);

    if (type === "movie") {
      const hindiPage = Math.floor(Math.random() * 5) + 1;

      mainUrls = [pageA, pageB].map(
        (page) =>
          `https://api.themoviedb.org/3/movie/popular?language=en-US&page=${page}`
      );
      hindiUrl = `https://api.themoviedb.org/3/discover/movie?with_original_language=hi&sort_by=popularity.desc&vote_count.gte=20&language=en-US&page=${hindiPage}`;
    } else if (type === "tv") {
      // Real series (Game of Thrones, Breaking Bad style):
      // scripted or miniseries, well rated, many votes, no talk or reality shows.
      const [seriesA, seriesB] = twoPages(12);
      const hindiPage = Math.floor(Math.random() * 2) + 1;

      mainUrls = [seriesA, seriesB].map(
        (page) =>
          `https://api.themoviedb.org/3/discover/tv?language=en-US&sort_by=popularity.desc&with_type=2%7C4&without_genres=${SKIP_SERIES_GENRES}&vote_count.gte=800&vote_average.gte=7&page=${page}`
      );
      hindiUrl = `https://api.themoviedb.org/3/discover/tv?language=en-US&sort_by=popularity.desc&with_original_language=hi&with_type=2%7C4&without_genres=${SKIP_SERIES_GENRES}&vote_count.gte=50&vote_average.gte=6.5&page=${hindiPage}`;
    } else if (type === "anime") {
      mainUrls = [pageA, pageB].map(
        (page) =>
          `https://api.themoviedb.org/3/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&language=en-US&page=${page}`
      );
    } else {
      mainUrls = [pageA, pageB].map(
        (page) =>
          `https://api.themoviedb.org/3/discover/tv?with_original_language=ko&sort_by=popularity.desc&language=en-US&page=${page}`
      );
    }
  }

  const [mainResults, hindiResult] = await Promise.all([
    Promise.all(mainUrls.map((url) => fetchResults(url))),
    hindiUrl
      ? fetchResults(hindiUrl)
      : Promise.resolve<FetchResult>({ ok: true, status: 200, results: [] }),
  ]);

  // At least one main list must work. The Hindi list is a bonus.
  if (mainResults.every((result) => !result.ok)) {
    return NextResponse.json(
      { error: "TMDB request failed" },
      { status: mainResults[0]?.status || 500 }
    );
  }

  let main = mainResults.flatMap((result) => result.results);
  let hindi = hindiResult.results.slice(0, 12);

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

  const combined = mixLists(main, hindi);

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