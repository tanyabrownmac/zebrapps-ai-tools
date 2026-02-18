import { PricingType, type Tool } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type PublicToolSort =
  | "recommended"
  | "newest"
  | "views7d"
  | "views30d";

export type PublicToolPricingFilter = "all" | "free" | "paid" | "freemium";

export type PublicToolsQuery = {
  q?: string;
  pricing?: PublicToolPricingFilter;
  sort?: PublicToolSort;
  page?: number;
  pageSize?: number;
};

function normalizeQuery(q: string) {
  return q.trim();
}

function tokenize(q: string) {
  return q
    .toLowerCase()
    .split(/\s+/g)
    .map((t) => t.trim())
    .filter(Boolean);
}

function pricingToEnum(
  pricing: PublicToolPricingFilter | undefined,
): PricingType | undefined {
  switch (pricing) {
    case "free":
      return PricingType.FREE;
    case "paid":
      return PricingType.PAID;
    case "freemium":
      return PricingType.FREEMIUM;
    case "all":
    case undefined:
      return undefined;
  }
}

export async function getPublicTools(input: PublicToolsQuery) {
  const qRaw = input.q ? normalizeQuery(input.q) : "";
  const tokens = qRaw ? tokenize(qRaw) : [];

  const pricingEnum = pricingToEnum(input.pricing);
  const sort: PublicToolSort = input.sort ?? "recommended";
  const pageSize = Math.min(Math.max(input.pageSize ?? 24, 6), 60);
  const page = Math.max(input.page ?? 1, 1);
  const skip = (page - 1) * pageSize;

  // #region agent log
  fetch("http://127.0.0.1:7242/ingest/85ae6879-2551-4af4-8730-d4145fa01924", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      location: "src/lib/tools/public.ts:getPublicTools",
      message: "Entering getPublicTools",
      data: {
        sort,
        pricing: input.pricing ?? "all",
        hasQuery: Boolean(qRaw),
      },
      runId: "initial",
      hypothesisId: "H2",
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  const where = {
    published: true,
    ...(pricingEnum ? { pricingType: pricingEnum } : {}),
    ...(qRaw
      ? {
          OR: [
            { name: { contains: qRaw, mode: "insensitive" as const } },
            {
              shortDescription: {
                contains: qRaw,
                mode: "insensitive" as const,
              },
            },
            {
              fullDescription: {
                contains: qRaw,
                mode: "insensitive" as const,
              },
            },
            ...(tokens.length
              ? [
                  { tags: { hasSome: tokens } },
                  { useCases: { hasSome: tokens } },
                ]
              : []),
          ],
        }
      : {}),
  } as const;

  // Non-views sorts can be done directly in SQL.
  if (sort === "recommended" || sort === "newest") {
    let items: Tool[] = [];
    let total = 0;
    try {
      [items, total] = await Promise.all([
        prisma.tool.findMany({
          where,
          orderBy:
            sort === "recommended"
              ? [{ zebrappsRating: "desc" }, { createdAt: "desc" }]
              : [{ createdAt: "desc" }],
          skip,
          take: pageSize,
        }),
        prisma.tool.count({ where }),
      ]);
    } catch (error) {
      // #region agent log
      fetch("http://127.0.0.1:7242/ingest/85ae6879-2551-4af4-8730-d4145fa01924", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "src/lib/tools/public.ts:getPublicTools",
          message: "Prisma error in recommended/newest branch",
          data: {
            sort,
            errorName: (error as Error)?.name,
            errorMessage: (error as Error)?.message?.slice(0, 200),
          },
          runId: "initial",
          hypothesisId: "H3",
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      throw error;
    }

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      sort,
    };
  }

  const cutoff =
    sort === "views7d"
      ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const candidateIds = await prisma.tool.findMany({
    where,
    select: { id: true },
  });
  const ids = candidateIds.map((t) => t.id);

  if (ids.length === 0) {
    return {
      items: [] as Tool[],
      total: 0,
      page,
      pageSize,
      totalPages: 1,
      sort,
    };
  }

  const counts = await prisma.toolViewEvent.groupBy({
    by: ["toolId"],
    where: {
      toolId: { in: ids },
      createdAt: { gte: cutoff },
    },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
  });

  const countMap = new Map<string, number>();
  for (const row of counts) countMap.set(row.toolId, row._count.id);

  const tools = await prisma.tool.findMany({
    where: { id: { in: ids } },
  });

  tools.sort((a, b) => {
    const av = countMap.get(a.id) ?? 0;
    const bv = countMap.get(b.id) ?? 0;
    if (bv !== av) return bv - av;
    if (b.zebrappsRating !== a.zebrappsRating) return b.zebrappsRating - a.zebrappsRating;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const total = tools.length;
  const paged = tools.slice(skip, skip + pageSize);

  return {
    items: paged,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    sort,
  };
}

