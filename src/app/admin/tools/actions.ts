"use server";

import { put } from "@vercel/blob";
import { Prisma, type Prisma as PrismaTypes, PricingType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

function parseList(value: string) {
  return value
    .split(/[\n,]+/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

function safeJsonParse(value: string): unknown {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

const pricingSchema = z.enum(["FREE", "PAID", "FREEMIUM"]);

const createSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, "Use a URL-friendly slug"),
  name: z.string().trim().min(2),
  shortDescription: z.string().trim().min(10),
  fullDescription: z.string().trim().min(20),
  pricingType: pricingSchema,
  outboundUrl: z.string().trim().url(),
  pricingNotes: z.string().trim().optional(),
  zebrappsRating: z.coerce.number().int().min(1).max(5).default(3),
  tags: z.string().optional(),
  useCases: z.string().optional(),
});

async function uploadImageOrNull({
  file,
  slug,
}: {
  file: File | null;
  slug: string;
}) {
  if (!file || file.size === 0) return null;
  const key = `tools/${slug}-${Date.now()}-${file.name}`.replace(/\s+/g, "-");
  const blob = await put(key, file, { access: "public" });
  return blob.url;
}

export async function createTool(formData: FormData) {
  const raw = createSchema.safeParse({
    slug: formData.get("slug"),
    name: formData.get("name"),
    shortDescription: formData.get("shortDescription"),
    fullDescription: formData.get("fullDescription"),
    pricingType: formData.get("pricingType"),
    outboundUrl: formData.get("outboundUrl"),
    pricingNotes: formData.get("pricingNotes") ?? undefined,
    zebrappsRating: formData.get("zebrappsRating") ?? 3,
    tags: formData.get("tags") ?? undefined,
    useCases: formData.get("useCases") ?? undefined,
  });

  if (!raw.success) {
    redirect("/admin/tools/new?error=invalid");
  }

  const imageFile = formData.get("image");
  const imageUrl =
    imageFile instanceof File
      ? await uploadImageOrNull({ file: imageFile, slug: raw.data.slug })
      : null;

  const tool = await prisma.tool.create({
    data: {
      slug: raw.data.slug.toLowerCase(),
      name: raw.data.name,
      shortDescription: raw.data.shortDescription,
      fullDescription: raw.data.fullDescription,
      pros: [],
      cons: [],
      pricingType: raw.data.pricingType as PricingType,
      pricingNotes: raw.data.pricingNotes || null,
      freePlanDetails: Prisma.DbNull,
      usageGuide: [],
      useCases: parseList(raw.data.useCases ?? "").map((s) => s.toLowerCase()),
      tags: parseList(raw.data.tags ?? "").map((s) => s.toLowerCase()),
      zebrappsRating: raw.data.zebrappsRating,
      outboundUrl: raw.data.outboundUrl,
      imageUrl,
      published: false, // Important rule: new tools start hidden
    },
    select: { id: true },
  });

  revalidatePath("/admin");
  redirect(`/admin/tools/${tool.id}/edit`);
}

const updateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, "Use a URL-friendly slug"),
  name: z.string().trim().min(2),
  shortDescription: z.string().trim().min(10),
  fullDescription: z.string().trim().min(20),
  pros: z.string().optional(),
  cons: z.string().optional(),
  pricingType: pricingSchema,
  pricingNotes: z.string().trim().optional(),
  freePlanDetails: z.string().optional(),
  usageGuide: z.string().optional(),
  useCases: z.string().optional(),
  tags: z.string().optional(),
  zebrappsRating: z.coerce.number().int().min(1).max(5),
  outboundUrl: z.string().trim().url(),
  published: z.enum(["true", "false"]).optional(),
});

export async function updateTool(toolId: string, formData: FormData) {
  const parsed = updateSchema.safeParse({
    slug: formData.get("slug"),
    name: formData.get("name"),
    shortDescription: formData.get("shortDescription"),
    fullDescription: formData.get("fullDescription"),
    pros: formData.get("pros") ?? undefined,
    cons: formData.get("cons") ?? undefined,
    pricingType: formData.get("pricingType"),
    pricingNotes: formData.get("pricingNotes") ?? undefined,
    freePlanDetails: formData.get("freePlanDetails") ?? undefined,
    usageGuide: formData.get("usageGuide") ?? undefined,
    useCases: formData.get("useCases") ?? undefined,
    tags: formData.get("tags") ?? undefined,
    zebrappsRating: formData.get("zebrappsRating"),
    outboundUrl: formData.get("outboundUrl"),
    published: formData.get("published") ?? undefined,
  });

  if (!parsed.success) {
    redirect(`/admin/tools/${toolId}/edit?error=invalid`);
  }

  const imageFile = formData.get("image");
  const imageUrl =
    imageFile instanceof File
      ? await uploadImageOrNull({ file: imageFile, slug: parsed.data.slug })
      : null;

  const freePlanDetailsRaw = safeJsonParse(parsed.data.freePlanDetails ?? "");
  const freePlanDetails =
    freePlanDetailsRaw == null
      ? Prisma.DbNull
      : (freePlanDetailsRaw as unknown as PrismaTypes.InputJsonValue);
  const usageGuide = safeJsonParse(parsed.data.usageGuide ?? "");

  await prisma.tool.update({
    where: { id: toolId },
    data: {
      slug: parsed.data.slug.toLowerCase(),
      name: parsed.data.name,
      shortDescription: parsed.data.shortDescription,
      fullDescription: parsed.data.fullDescription,
      pros: parseList(parsed.data.pros ?? ""),
      cons: parseList(parsed.data.cons ?? ""),
      pricingType: parsed.data.pricingType as PricingType,
      pricingNotes: parsed.data.pricingNotes || null,
      freePlanDetails,
      usageGuide: Array.isArray(usageGuide) ? usageGuide : [],
      useCases: parseList(parsed.data.useCases ?? "").map((s) => s.toLowerCase()),
      tags: parseList(parsed.data.tags ?? "").map((s) => s.toLowerCase()),
      zebrappsRating: parsed.data.zebrappsRating,
      outboundUrl: parsed.data.outboundUrl,
      ...(imageUrl ? { imageUrl } : {}),
      ...(typeof parsed.data.published === "string"
        ? { published: parsed.data.published === "true" }
        : {}),
    },
  });

  revalidatePath("/admin");
  revalidatePath(`/admin/tools/${toolId}/edit`);
  revalidatePath("/");
  redirect(`/admin/tools/${toolId}/edit`);
}

function isPublishable(tool: {
  name: string;
  shortDescription: string;
  fullDescription: string;
  pros: string[];
  cons: string[];
  tags: string[];
  useCases: string[];
  outboundUrl: string;
  zebrappsRating: number;
  usageGuide: unknown;
}) {
  const guide = Array.isArray(tool.usageGuide) ? tool.usageGuide : [];
  return (
    tool.name.trim().length > 0 &&
    tool.shortDescription.trim().length > 0 &&
    tool.fullDescription.trim().length > 0 &&
    tool.outboundUrl.trim().length > 0 &&
    tool.zebrappsRating >= 1 &&
    tool.zebrappsRating <= 5 &&
    tool.tags.length > 0 &&
    tool.useCases.length > 0 &&
    tool.pros.length > 0 &&
    tool.cons.length > 0 &&
    guide.length >= 5
  );
}

export async function togglePublish(toolId: string) {
  const tool = await prisma.tool.findUnique({
    where: { id: toolId },
    select: {
      id: true,
      published: true,
      name: true,
      shortDescription: true,
      fullDescription: true,
      pros: true,
      cons: true,
      tags: true,
      useCases: true,
      outboundUrl: true,
      zebrappsRating: true,
      usageGuide: true,
      slug: true,
    },
  });
  if (!tool) return;

  if (!tool.published) {
    // Enforce minimum publish requirements.
    if (!isPublishable(tool)) {
      redirect(`/admin/tools/${tool.id}/edit?error=not_publishable`);
    }
  }

  await prisma.tool.update({
    where: { id: toolId },
    data: { published: !tool.published },
  });

  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath(`/tools/${tool.slug}`);
  redirect("/admin");
}

export async function deleteTool(toolId: string) {
  const tool = await prisma.tool.findUnique({
    where: { id: toolId },
    select: { slug: true },
  });

  await prisma.tool.delete({ where: { id: toolId } });

  revalidatePath("/admin");
  revalidatePath("/");
  if (tool?.slug) revalidatePath(`/tools/${tool.slug}`);
  redirect("/admin");
}

