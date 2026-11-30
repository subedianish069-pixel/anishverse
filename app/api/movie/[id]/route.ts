
import { NextResponse } from "next/server";

const token = process.env.TMDB_ACCESS_TOKEN;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!token) {
      return NextResponse.json(
        { error: "TMDB token is missing." },
        { status: 500 }
      );
    }

    const response = await fetch(
      `https://api.themoviedb.org/3/movie/${id}?language=en-US`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Movie not found." },
        { status: response.status }
      );
    }

    const movie = await response.json();

    return NextResponse.json(movie);

  } catch {
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}
