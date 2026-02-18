import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import Image from "next/image";

import { getPublicTools } from "@/lib/tools/public";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function getString(sp: SearchParams, key: string) {
  const val = sp[key];
  return Array.isArray(val) ? val[0] : val;
}

function buildQuery(
  sp: SearchParams,
  overrides: Record<string, string | undefined>,
) {
  const next = new URLSearchParams();
  const keys = ["q", "pricing", "sort", "page"];
  for (const k of keys) {
    const v = overrides[k] ?? getString(sp, k);
    if (v) next.set(k, v);
  }
  return next.toString();
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const q = getString(sp, "q") ?? "";
  const pricing = (getString(sp, "pricing") ?? "all") as
    | "all"
    | "free"
    | "paid"
    | "freemium";
  const sort = (getString(sp, "sort") ?? "recommended") as
    | "recommended"
    | "newest"
    | "views7d"
    | "views30d";
  const page = Number(getString(sp, "page") ?? "1") || 1;

  const result = await getPublicTools({ q, pricing, sort, page, pageSize: 24 });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Discover AI tools</h1>
        <p className="text-muted-foreground">
          Search by name, tags, or text. Filter by pricing and sort by rating or
          popularity.
        </p>
      </div>

      <form className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1">
          <div className="text-sm font-medium">Search</div>
          <Input
            name="q"
            placeholder="Search tools by name, tags, or text…"
            defaultValue={q}
          />
        </div>

        <div className="space-y-1">
          <div className="text-sm font-medium">Pricing</div>
          <select
            name="pricing"
            defaultValue={pricing}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="all">All</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
            <option value="freemium">Freemium</option>
          </select>
        </div>

        <div className="space-y-1">
          <div className="text-sm font-medium">Sort</div>
          <select
            name="sort"
            defaultValue={sort}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="recommended">Recommended (Zebrapps rating)</option>
            <option value="newest">Newest</option>
            <option value="views7d">Most viewed (7d)</option>
            <option value="views30d">Most viewed (30d)</option>
          </select>
        </div>

        <input type="hidden" name="page" value="1" />
        <Button type="submit">Apply</Button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {result.items.map((tool) => (
          <Card key={tool.id} className="overflow-hidden">
            <CardHeader className="space-y-1">
              <div className="relative h-36 w-full overflow-hidden rounded-md bg-muted">
                {tool.imageUrl ? (
                  <Image
                    src={tool.imageUrl}
                    alt={tool.name}
                    fill
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="text-base font-semibold">{tool.name}</div>
                <div className="text-xs text-muted-foreground">
                  Rating: {tool.zebrappsRating}/5
                </div>
              </div>
              <div className="line-clamp-2 text-sm text-muted-foreground">
                {tool.shortDescription}
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {tool.tags.slice(0, 5).map((t) => (
                <Badge key={t} variant="secondary">
                  {t}
                </Badge>
              ))}
            </CardContent>
            <CardFooter>
              <Button className="w-full" variant="outline" asChild>
                <Link href={`/tools/${tool.slug}`}>View details</Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between gap-4 border-t pt-4">
        <div className="text-sm text-muted-foreground">
          {result.total === 0
            ? "No tools found."
            : `Showing ${(result.page - 1) * result.pageSize + 1}–${Math.min(
                result.page * result.pageSize,
                result.total,
              )} of ${result.total}`}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            asChild
            disabled={result.page <= 1}
          >
            <Link
              href={`/?${buildQuery(sp, {
                page: String(Math.max(1, result.page - 1)),
              })}`}
              aria-disabled={result.page <= 1}
              tabIndex={result.page <= 1 ? -1 : 0}
            >
              Previous
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            asChild
            disabled={result.page >= result.totalPages}
          >
            <Link
              href={`/?${buildQuery(sp, {
                page: String(Math.min(result.totalPages, result.page + 1)),
              })}`}
              aria-disabled={result.page >= result.totalPages}
              tabIndex={result.page >= result.totalPages ? -1 : 0}
            >
              Next
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

