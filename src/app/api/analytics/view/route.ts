import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

async function getOrCreateSessionId() {
  const jar = await cookies();
  const existing = jar.get("at_sid")?.value;
  if (existing) return existing;

  const created = crypto.randomUUID();
  jar.set("at_sid", created, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return created;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const toolId =
    body && typeof body === "object" && "toolId" in body
      ? (body as { toolId?: unknown }).toolId
      : undefined;

  if (typeof toolId !== "string" || toolId.length < 6) {
    return NextResponse.json({ error: "toolId is required" }, { status: 400 });
  }

  const sessionId = await getOrCreateSessionId();
  const since = new Date(Date.now() - 30 * 60 * 1000);

  const recent = await prisma.toolViewEvent.findFirst({
    where: { toolId, sessionId, createdAt: { gte: since } },
    select: { id: true },
    orderBy: { createdAt: "desc" },
  });

  if (!recent) {
    await prisma.toolViewEvent.create({
      data: { toolId, sessionId },
    });
  }

  return new NextResponse(null, { status: 204 });
}

