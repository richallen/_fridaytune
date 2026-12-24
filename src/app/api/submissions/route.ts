import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function isValidMusicUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const h = u.hostname.replace(/^www\./, "");
    if (h === "open.spotify.com") {
      const parts = u.pathname.split("/").filter(Boolean);
      return parts[0] === "track" && !!parts[1];
    }
    if (h === "music.apple.com") return u.pathname.split("/").filter(Boolean).length >= 2;
    if (h.endsWith(".bandcamp.com") || h === "bandcamp.com") return true;
    return false;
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

  if (!isValidMusicUrl(spotifyUrl)) {
    return NextResponse.json(
      { error: "We need a link we can actually play — Spotify, Apple Music or Bandcamp." },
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
