import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createTool } from "@/app/admin/tools/actions";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
function getString(sp: SearchParams, key: string) {
  const val = sp[key];
  return Array.isArray(val) ? val[0] : val;
}

export default function NewToolPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const error = getString(searchParams, "error");
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Add tool (manual)</h1>
          <p className="text-sm text-muted-foreground">
            New tools are created as Hidden and must be explicitly published.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin">Back</Link>
        </Button>
      </div>

      {error === "invalid" ? (
        <Card className="border-destructive">
          <CardHeader>
            <div className="text-base font-semibold text-destructive">
              Invalid form submission
            </div>
            <div className="text-sm text-muted-foreground">
              Please check the required fields and try again.
            </div>
          </CardHeader>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div className="text-lg font-semibold">Minimum required fields</div>
        </CardHeader>
        <CardContent>
          <form action={createTool} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Tool name</Label>
              <Input id="name" name="name" placeholder="Claude" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug</Label>
              <Input id="slug" name="slug" placeholder="claude" required />
              <div className="text-xs text-muted-foreground">
                URL will be <span className="font-mono">/tools/&lt;slug&gt;</span>
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="shortDescription">Short description</Label>
              <Textarea
                id="shortDescription"
                name="shortDescription"
                placeholder="1–2 lines describing what the tool does."
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="fullDescription">Full description</Label>
              <Textarea
                id="fullDescription"
                name="fullDescription"
                placeholder="A fuller explanation of the tool, features, and limitations."
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pricingType">Pricing type</Label>
              <select
                id="pricingType"
                name="pricingType"
                defaultValue="FREEMIUM"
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
                defaultValue={3}
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="outboundUrl">Outbound URL</Label>
              <Input
                id="outboundUrl"
                name="outboundUrl"
                placeholder="https://tool.com"
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="pricingNotes">Pricing notes (optional)</Label>
              <Textarea
                id="pricingNotes"
                name="pricingNotes"
                placeholder="Any quick notes about pricing tiers or limits."
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="tags">Tags (comma or newline separated)</Label>
              <Textarea id="tags" name="tags" placeholder="writing, research, coding" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="useCases">Use cases (comma or newline separated)</Label>
              <Textarea
                id="useCases"
                name="useCases"
                placeholder="summarize documents, brainstorm ideas, generate code"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="image">Image (optional)</Label>
              <Input id="image" name="image" type="file" accept="image/*" />
              <div className="text-xs text-muted-foreground">
                Uploaded to Vercel Blob if configured.
              </div>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <Button type="submit">Create hidden tool</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

