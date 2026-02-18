import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { prisma } from "@/lib/prisma";
import { approveDraft, generateAiDraft, rejectDraft } from "@/app/admin/ai-add/actions";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
function getString(sp: SearchParams, key: string) {
  const val = sp[key];
  return Array.isArray(val) ? val[0] : val;
}

export default async function AdminAiAddPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const error = getString(sp, "error");
  const draftId = getString(sp, "draftId");

  const drafts = await prisma.toolDraft.findMany({
    orderBy: [{ createdAt: "desc" }],
    take: 25,
  });

  const selected = draftId
    ? await prisma.toolDraft.findUnique({ where: { id: draftId } })
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">AI add (draft-first)</h1>
          <p className="text-sm text-muted-foreground">
            The AI generates a draft. You review and approve before creating a hidden tool.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin">Back</Link>
        </Button>
      </div>

      {error ? (
        <Card className="border-destructive">
          <CardHeader>
            <div className="text-base font-semibold text-destructive">Error</div>
            <div className="text-sm text-muted-foreground">
              {error === "missing_fields"
                ? "Tool name and URL are required."
                : error === "ai_failed"
                  ? "AI generation failed. Check your ANTHROPIC_API_KEY and try again."
                  : error}
            </div>
          </CardHeader>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div className="text-lg font-semibold">Generate draft</div>
        </CardHeader>
        <CardContent>
          <form action={generateAiDraft} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="toolName">Tool name</Label>
              <Input id="toolName" name="toolName" placeholder="Perplexity" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="toolUrl">Tool URL</Label>
              <Input id="toolUrl" name="toolUrl" placeholder="https://..." required />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                name="notes"
                placeholder="Any constraints, target audience, or things to emphasize."
              />
            </div>
            <div className="md:col-span-2 flex items-center justify-end">
              <Button type="submit">Generate draft</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="text-lg font-semibold">Recent drafts</div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Created</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drafts.length ? (
                  drafts.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="text-sm text-muted-foreground">
                        {d.createdAt.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm">{d.status}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/admin/ai-add?draftId=${d.id}`}>Review</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="text-sm text-muted-foreground">
                      No drafts yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="text-lg font-semibold">Draft review</div>
            <div className="text-sm text-muted-foreground">
              {selected ? `Draft ${selected.id}` : "Select a draft to review."}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {selected ? (
              <>
                <pre className="max-h-[520px] overflow-auto rounded-md bg-muted p-3 text-xs">
                  {JSON.stringify(selected.draftJson, null, 2)}
                </pre>
                <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                  {selected.status === "DRAFT" ? (
                    <>
                      <form action={approveDraft.bind(null, selected.id)}>
                        <Button type="submit">Approve → create hidden tool</Button>
                      </form>
                      <form action={rejectDraft.bind(null, selected.id)}>
                        <Button type="submit" variant="destructive">
                          Reject
                        </Button>
                      </form>
                    </>
                  ) : (
                    <div className="text-sm text-muted-foreground">
                      This draft is {selected.status}.
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">
                Nothing selected.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

