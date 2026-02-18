"use server";

import { Prisma, type Prisma as PrismaTypes } from "@prisma/client";
import { PricingType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { ToolDraftSchema, researchToolDraft } from "@/lib/ai/anthropic";

function normalizeList(values: string[]) {
  return Array.from(
    new Set(
      values
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
}

async function ensureUniqueSlug(base: string) {
  const slug = base.toLowerCase();
  const existing = await prisma.tool.findUnique({ where: { slug } });
  if (!existing) return slug;
  for (let i = 2; i <= 20; i += 1) {
    const attempt = `${slug}-${i}`;
    const found = await prisma.tool.findUnique({ where: { slug: attempt } });
    if (!found) return attempt;
  }
  return `${slug}-${Date.now()}`;
}

export async function generateAiDraft(formData: FormData) {
  const toolName = String(formData.get("toolName") ?? "").trim();
  const toolUrl = String(formData.get("toolUrl") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!toolName || !toolUrl) {
    redirect("/admin/ai-add?error=missing_fields");
  }

  const res = await researchToolDraft({ toolName, toolUrl, notes });
  if (!res.ok) {
    redirect("/admin/ai-add?error=ai_failed");
  }

  const prompt = [toolName, toolUrl, notes].filter(Boolean).join("\n");
  const draft = await prisma.toolDraft.create({
    data: {
      source: "AI",
      prompt,
      draftJson: res.draft as unknown as PrismaTypes.InputJsonValue,
      status: "DRAFT",
    },
    select: { id: true },
  });

  revalidatePath("/admin/ai-add");
  redirect(`/admin/ai-add?draftId=${draft.id}`);
}

export async function approveDraft(draftId: string) {
  const draft = await prisma.toolDraft.findUnique({
    where: { id: draftId },
    select: { id: true, status: true, draftJson: true },
  });
  if (!draft) redirect("/admin/ai-add?error=draft_not_found");

  const parsed = ToolDraftSchema.safeParse(draft.draftJson);
  if (!parsed.success) redirect("/admin/ai-add?error=draft_invalid");

  const data = parsed.data;
  const slug = await ensureUniqueSlug(data.slug ?? data.name);
  const freePlanDetails =
    data.freePlanDetails == null
      ? Prisma.DbNull
      : (data.freePlanDetails as unknown as PrismaTypes.InputJsonValue);

  const tool = await prisma.tool.create({
    data: {
      slug,
      name: data.name,
      shortDescription: data.shortDescription,
      fullDescription: data.fullDescription,
      pros: data.pros,
      cons: data.cons,
      pricingType: data.pricingType as PricingType,
      pricingNotes: data.pricingNotes || null,
      freePlanDetails,
      usageGuide: data.usageGuide,
      useCases: normalizeList(data.useCases),
      tags: normalizeList(data.tags),
      zebrappsRating: data.zebrappsRating,
      outboundUrl: data.outboundUrl,
      published: false, // Important rule: AI-created tools start hidden
    },
    select: { id: true },
  });

  await prisma.toolDraft.update({
    where: { id: draft.id },
    data: { status: "APPROVED", toolId: tool.id },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/ai-add");
  redirect(`/admin/tools/${tool.id}/edit`);
}

export async function rejectDraft(draftId: string) {
  await prisma.toolDraft.update({
    where: { id: draftId },
    data: { status: "REJECTED" },
  });
  revalidatePath("/admin/ai-add");
  redirect("/admin/ai-add");
}

