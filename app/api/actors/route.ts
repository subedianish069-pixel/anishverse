
import { NextResponse } from "next/server";

const token = process.env.TMDB_ACCESS_TOKEN;

export async function GET(request: Request) {
  try {
    if (!token) {
      return NextResponse.json(
        { error: "TMDB token is missing" },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);

    const query = searchParams.get("query");
    const personId = searchParams.get("personId");

    let endpoint: string;

    if (personId) {
      endpoint = `https://api.themoviedb.org/3/person/${personId}/combined_credits?language=en-US`;
    } else if (query) {
      endpoint = `https://api.themoviedb.org/3/search/person?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`;
    } else {
      endpoint = "https://api.themoviedb.org/3/person/popular?language=en-US&page=1";
    }

    const response = await fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${token}`,
        accept: "application/json",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Unable to fetch actor information" },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
