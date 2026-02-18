import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { TrackView } from "@/components/analytics/track-view";
import { prisma } from "@/lib/prisma";
import { similarityScore } from "@/lib/similarity";

export const dynamic = "force-dynamic";

type UsageStep = {
  title: string;
  explanation: string;
  exampleInput?: string;
  exampleOutput?: string;
};

function parseUsageGuide(value: unknown): UsageStep[] {
  if (!Array.isArray(value)) return [];
  const steps: UsageStep[] = [];
  for (const s of value) {
    if (!s || typeof s !== "object") continue;
    const step = s as Record<string, unknown>;
    if (typeof step.title !== "string" || typeof step.explanation !== "string") continue;
    steps.push({
      title: step.title,
      explanation: step.explanation,
      exampleInput: typeof step.exampleInput === "string" ? step.exampleInput : undefined,
      exampleOutput:
        typeof step.exampleOutput === "string" ? step.exampleOutput : undefined,
    });
  }
  return steps;
}

export default async function ToolDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = await prisma.tool.findFirst({
    where: { slug, published: true },
  });

  if (!tool) return notFound();

  const usageGuide = parseUsageGuide(tool.usageGuide);

  const candidates = await prisma.tool.findMany({
    where: { published: true, NOT: { id: tool.id } },
    take: 60,
  });

  const scored = candidates
    .map((c) => ({
      tool: c,
      score: similarityScore(
        {
          id: tool.id,
          name: tool.name,
          shortDescription: tool.shortDescription,
          fullDescription: tool.fullDescription,
          tags: tool.tags,
          useCases: tool.useCases,
        },
        {
          id: c.id,
          name: c.name,
          shortDescription: c.shortDescription,
          fullDescription: c.fullDescription,
          tags: c.tags,
          useCases: c.useCases,
        },
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <TrackView toolId={tool.id} />

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">{tool.name}</h1>
            <div className="text-sm text-muted-foreground">
              Zebrapps rating: {tool.zebrappsRating}/5
            </div>
          </div>
          <p className="max-w-3xl text-muted-foreground">{tool.shortDescription}</p>
          <div className="flex flex-wrap gap-1.5">
            {tool.tags.map((t) => (
              <Badge key={t} variant="secondary">
                {t}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild>
            <Link href={`/outbound/${tool.slug}`}>Visit tool</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Back to search</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="space-y-2">
            {tool.imageUrl ? (
              <div className="relative h-56 w-full overflow-hidden rounded-md bg-muted">
                <Image
                  src={tool.imageUrl}
                  alt={tool.name}
                  fill
                  className="object-cover"
                />
              </div>
            ) : null}
            <div className="text-lg font-semibold">Description</div>
            <p className="text-sm text-muted-foreground">{tool.fullDescription}</p>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="space-y-1">
            <div className="text-lg font-semibold">Pricing</div>
            <div className="text-sm text-muted-foreground">
              {tool.pricingType}
              {tool.pricingNotes ? ` — ${tool.pricingNotes}` : ""}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {tool.freePlanDetails ? (
              <div className="space-y-1">
                <div className="font-medium">Free plan details</div>
                <pre className="max-h-56 overflow-auto rounded-md bg-muted p-3 text-xs">
                  {JSON.stringify(tool.freePlanDetails, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="text-muted-foreground">No free plan details listed.</div>
            )}
          </CardContent>
          <CardFooter />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="text-lg font-semibold">Pros</div>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {tool.pros.map((p, i) => (
                <li key={`${p}-${i}`}>{p}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="text-lg font-semibold">Cons</div>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {tool.cons.map((c, i) => (
                <li key={`${c}-${i}`}>{c}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="space-y-1">
          <div className="text-lg font-semibold">Step-by-step usage guide</div>
          <div className="text-sm text-muted-foreground">
            Example workflow and inputs/outputs (when relevant).
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {usageGuide.length ? (
            usageGuide.map((step, idx) => (
              <div key={`${step.title}-${idx}`} className="space-y-2">
                <div className="font-medium">
                  {idx + 1}. {step.title}
                </div>
                <div className="text-sm text-muted-foreground">{step.explanation}</div>
                {(step.exampleInput || step.exampleOutput) ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {step.exampleInput ? (
                      <div className="rounded-md bg-muted p-3">
                        <div className="text-xs font-medium text-muted-foreground">
                          Example input
                        </div>
                        <pre className="mt-2 whitespace-pre-wrap text-xs">
                          {step.exampleInput}
                        </pre>
                      </div>
                    ) : null}
                    {step.exampleOutput ? (
                      <div className="rounded-md bg-muted p-3">
                        <div className="text-xs font-medium text-muted-foreground">
                          Example output
                        </div>
                        <pre className="mt-2 whitespace-pre-wrap text-xs">
                          {step.exampleOutput}
                        </pre>
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {idx < usageGuide.length - 1 ? <Separator /> : null}
              </div>
            ))
          ) : (
            <div className="text-sm text-muted-foreground">
              No usage guide provided yet.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="text-lg font-semibold">Use cases</div>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {tool.useCases.map((u, i) => (
              <li key={`${u}-${i}`}>{u}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="text-lg font-semibold">Similar tools</div>
        {scored.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {scored.map(({ tool: t }) => (
              <Card key={t.id}>
                <CardHeader className="space-y-1">
                  <div className="text-base font-semibold">{t.name}</div>
                  <div className="line-clamp-2 text-sm text-muted-foreground">
                    {t.shortDescription}
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {t.tags.slice(0, 4).map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </CardContent>
                <CardFooter>
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/tools/${t.slug}`}>View details</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">
            No similar tools found yet.
          </div>
        )}
      </div>
    </div>
  );
}

