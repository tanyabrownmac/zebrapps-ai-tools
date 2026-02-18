import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateTool } from "@/app/admin/tools/actions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
function getString(sp: SearchParams, key: string) {
  const val = sp[key];
  return Array.isArray(val) ? val[0] : val;
}

function listToText(values: string[]) {
  return values.join("\n");
}

export default async function EditToolPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  const tool = await prisma.tool.findUnique({ where: { id } });
  if (!tool) return notFound();

  const error = getString(sp, "error");

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Edit tool</h1>
          <p className="text-sm text-muted-foreground">
            {tool.published ? (
              <span>
                Status: <Badge>Published</Badge>
              </span>
            ) : (
              <span>
                Status: <Badge variant="secondary">Hidden</Badge>
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline">
            <Link href="/admin">Back</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/tools/${tool.slug}`}>View public page</Link>
          </Button>
        </div>
      </div>

      {error === "not_publishable" ? (
        <Card className="border-destructive">
          <CardHeader>
            <div className="text-base font-semibold text-destructive">
              This tool can’t be published yet
            </div>
            <div className="text-sm text-muted-foreground">
              To publish, it must have at least 1 pro, 1 con, 1 tag, 1 use case, and
              a usage guide with at least 5 steps.
            </div>
          </CardHeader>
        </Card>
      ) : error === "invalid" ? (
        <Card className="border-destructive">
          <CardHeader>
            <div className="text-base font-semibold text-destructive">
              Invalid form submission
            </div>
            <div className="text-sm text-muted-foreground">
              Please fix the highlighted fields and try again.
            </div>
          </CardHeader>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div className="text-lg font-semibold">All fields</div>
        </CardHeader>
        <CardContent>
          <form
            action={updateTool.bind(null, tool.id)}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <div className="space-y-2">
              <Label htmlFor="name">Tool name</Label>
              <Input id="name" name="name" defaultValue={tool.name} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug</Label>
              <Input id="slug" name="slug" defaultValue={tool.slug} required />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="shortDescription">Short description</Label>
              <Textarea
                id="shortDescription"
                name="shortDescription"
                defaultValue={tool.shortDescription}
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="fullDescription">Full description</Label>
              <Textarea
                id="fullDescription"
                name="fullDescription"
                defaultValue={tool.fullDescription}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pricingType">Pricing type</Label>
              <select
                id="pricingType"
                name="pricingType"
                defaultValue={tool.pricingType}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="FREE">Free</option>
                <option value="PAID">Paid</option>
                <option value="FREEMIUM">Freemium</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="zebrappsRating">Zebrapps rating (1–5)</Label>
              <Input
                id="zebrappsRating"
                name="zebrappsRating"
                type="number"
                min={1}
                max={5}
                step={1}
                defaultValue={tool.zebrappsRating}
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="outboundUrl">Outbound URL</Label>
              <Input
                id="outboundUrl"
                name="outboundUrl"
                defaultValue={tool.outboundUrl}
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="pricingNotes">Pricing notes</Label>
              <Textarea
                id="pricingNotes"
                name="pricingNotes"
                defaultValue={tool.pricingNotes ?? ""}
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="pros">Pros (comma or newline separated)</Label>
              <Textarea id="pros" name="pros" defaultValue={listToText(tool.pros)} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="cons">Cons (comma or newline separated)</Label>
              <Textarea id="cons" name="cons" defaultValue={listToText(tool.cons)} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="tags">Tags (comma or newline separated)</Label>
              <Textarea id="tags" name="tags" defaultValue={listToText(tool.tags)} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="useCases">Use cases (comma or newline separated)</Label>
              <Textarea
                id="useCases"
                name="useCases"
                defaultValue={listToText(tool.useCases)}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="freePlanDetails">Free plan details (JSON)</Label>
              <Textarea
                id="freePlanDetails"
                name="freePlanDetails"
                defaultValue={
                  tool.freePlanDetails ? JSON.stringify(tool.freePlanDetails, null, 2) : ""
                }
                placeholder='e.g. {"limits":"10 requests/day"}'
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="usageGuide">Usage guide (JSON array of steps)</Label>
              <Textarea
                id="usageGuide"
                name="usageGuide"
                className="min-h-64 font-mono text-xs"
                defaultValue={JSON.stringify(tool.usageGuide ?? [], null, 2)}
                placeholder='[{"title":"Step 1","explanation":"...","exampleInput":"...","exampleOutput":"..."}]'
              />
              <div className="text-xs text-muted-foreground">
                Publishing requires at least 5 steps.
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="image">Replace image (optional)</Label>
              <Input id="image" name="image" type="file" accept="image/*" />
              {tool.imageUrl ? (
                <div className="text-xs text-muted-foreground">
                  Current image URL:{" "}
                  <a className="underline" href={tool.imageUrl} target="_blank" rel="noreferrer">
                    {tool.imageUrl}
                  </a>
                </div>
              ) : null}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="published">Published?</Label>
              <select
                id="published"
                name="published"
                defaultValue={tool.published ? "true" : "false"}
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="false">Hidden</option>
                <option value="true">Published</option>
              </select>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <Button type="submit">Save</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

