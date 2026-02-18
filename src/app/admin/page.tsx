import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deleteTool, togglePublish } from "@/app/admin/tools/actions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
function getString(sp: SearchParams, key: string) {
  const val = sp[key];
  return Array.isArray(val) ? val[0] : val;
}

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const q = (getString(sp, "q") ?? "").trim();
  const pricing = (getString(sp, "pricing") ?? "all") as
    | "all"
    | "FREE"
    | "PAID"
    | "FREEMIUM";
  const status = (getString(sp, "status") ?? "all") as
    | "all"
    | "published"
    | "hidden";

  const tools = await prisma.tool.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(pricing !== "all" ? { pricingType: pricing } : {}),
      ...(status === "published"
        ? { published: true }
        : status === "hidden"
          ? { published: false }
          : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    take: 200,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Tools</h1>
          <p className="text-sm text-muted-foreground">
            Search, filter, publish/hide, edit, and delete.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="secondary">
            <Link href="/admin/tools/new">Add tool manually</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/ai-add">Add tool automatically (AI research)</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <form className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1">
              <div className="text-sm font-medium">Search</div>
              <Input name="q" defaultValue={q} placeholder="Search by name or slug…" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-medium">Status</div>
              <select
                name="status"
                defaultValue={status}
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="all">All</option>
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>
            <div className="space-y-1">
              <div className="text-sm font-medium">Pricing</div>
              <select
                name="pricing"
                defaultValue={pricing}
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="all">All</option>
                <option value="FREE">Free</option>
                <option value="PAID">Paid</option>
                <option value="FREEMIUM">Freemium</option>
              </select>
            </div>
            <Button type="submit">Apply</Button>
          </form>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tool</TableHead>
                <TableHead>Pricing</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-64 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tools.length ? (
                tools.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="space-y-0.5">
                        <div className="font-medium">{t.name}</div>
                        <div className="text-xs text-muted-foreground">
                          /tools/{t.slug}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{t.pricingType}</Badge>
                    </TableCell>
                    <TableCell>
                      {t.published ? (
                        <Badge>Published</Badge>
                      ) : (
                        <Badge variant="secondary">Hidden</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/admin/tools/${t.id}/edit`}>Edit</Link>
                        </Button>
                        <form action={togglePublish.bind(null, t.id)}>
                          <Button size="sm" variant="secondary" type="submit">
                            {t.published ? "Hide" : "Publish"}
                          </Button>
                        </form>
                        <form action={deleteTool.bind(null, t.id)}>
                          <Button size="sm" variant="destructive" type="submit">
                            Delete
                          </Button>
                        </form>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-sm text-muted-foreground">
                    No tools found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

