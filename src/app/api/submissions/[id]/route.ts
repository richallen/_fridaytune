import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const STATUSES = new Set(["NEW", "PRESSED", "DISMISSED"]);

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const status = String(body?.status ?? "").toUpperCase();
  if (!STATUSES.has(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const submission = await prisma.submission.update({
    where: { id },
    data: { status },
  });
  return NextResponse.json({ submission });
}
