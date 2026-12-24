import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function isValidSpotifyTrackUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.hostname !== "open.spotify.com") return false;
    const parts = u.pathname.split("/").filter(Boolean);
    return parts[0] === "track" && !!parts[1];
  } catch {
    return false;
  }
}

export async function GET() {
  const submissions = await prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ submissions });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const spotifyUrl = String(body?.spotifyUrl ?? "").trim();
  const name = String(body?.name ?? "").trim().slice(0, 120) || null;
  const note = String(body?.note ?? "").trim().slice(0, 500) || null;

  if (!isValidSpotifyTrackUrl(spotifyUrl)) {
    return NextResponse.json(
      { error: "We need a Spotify track link — the demo policy is strict on that." },
      { status: 400 }
    );
  }

  const dupe = await prisma.submission.findFirst({
    where: { spotifyUrl, status: "NEW" },
  });
  if (dupe) {
    return NextResponse.json({ submission: dupe, duplicate: true });
  }

  const submission = await prisma.submission.create({
    data: { spotifyUrl, name, note },
  });
  return NextResponse.json({ submission }, { status: 201 });
}
