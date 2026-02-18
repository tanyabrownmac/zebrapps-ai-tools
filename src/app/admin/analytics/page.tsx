import Link from "next/link";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Row = { toolId: string; count: number };

async function topViews(since: Date): Promise<Row[]> {
  const rows = await prisma.toolViewEvent.groupBy({
    by: ["toolId"],
    where: { createdAt: { gte: since } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 20,
  });
  return rows.map((r) => ({ toolId: r.toolId, count: r._count.id }));
}

async function topClicks(since: Date): Promise<Row[]> {
  const rows = await prisma.outboundClickEvent.groupBy({
    by: ["toolId"],
    where: { createdAt: { gte: since } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 20,
  });
  return rows.map((r) => ({ toolId: r.toolId, count: r._count.id }));
}

async function lookupTools(rows: Row[]) {
  const ids = Array.from(new Set(rows.map((r) => r.toolId)));
  const tools = await prisma.tool.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, slug: true, published: true },
  });
  const map = new Map(tools.map((t) => [t.id, t]));
  return rows.map((r) => ({ ...r, tool: map.get(r.toolId) }));
}

function TopTable({
  title,
  rows,
}: {
  title: string;
  rows: Array<Row & { tool?: { name: string; slug: string; published: boolean } }>;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="text-lg font-semibold">{title}</div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tool</TableHead>
              <TableHead className="w-28 text-right">Count</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((r) => (
                <TableRow key={r.toolId}>
                  <TableCell>
                    {r.tool ? (
                      <div className="space-y-0.5">
                        <div className="font-medium">{r.tool.name}</div>
                        <div className="text-xs text-muted-foreground">
                          <Link className="hover:underline" href={`/tools/${r.tool.slug}`}>
                            /tools/{r.tool.slug}
                          </Link>{" "}
                          · {r.tool.published ? "Published" : "Hidden"}
                        </div>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">Unknown tool</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-medium">{r.count}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={2} className="text-sm text-muted-foreground">
                  No data yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default async function AdminAnalyticsPage() {
  const since7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [views7, views30, clicks7, clicks30] = await Promise.all([
    topViews(since7),
    topViews(since30),
    topClicks(since7),
    topClicks(since30),
  ]);

  const [views7WithTools, views30WithTools, clicks7WithTools, clicks30WithTools] =
    await Promise.all([
      lookupTools(views7),
      lookupTools(views30),
      lookupTools(clicks7),
      lookupTools(clicks30),
    ]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Tool page views and outbound link clicks (top 20).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TopTable title="Top tools by views (7d)" rows={views7WithTools} />
        <TopTable title="Top tools by views (30d)" rows={views30WithTools} />
        <TopTable title="Top tools by outbound clicks (7d)" rows={clicks7WithTools} />
        <TopTable title="Top tools by outbound clicks (30d)" rows={clicks30WithTools} />
      </div>
    </div>
  );
}

