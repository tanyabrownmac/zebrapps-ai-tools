import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const tool = await prisma.tool.findFirst({
    where: { slug, published: true },
    select: { id: true, outboundUrl: true },
  });

  if (!tool) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  await prisma.outboundClickEvent.create({
    data: { toolId: tool.id },
  });

  return NextResponse.redirect(tool.outboundUrl);
}

