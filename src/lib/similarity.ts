export type SimilarityDoc = {
  id: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  tags: string[];
  useCases: string[];
};

function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/g)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

function buildTf(tokens: string[]) {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>) {
  let dot = 0;
  let a2 = 0;
  let b2 = 0;

  for (const [, v] of a) a2 += v * v;
  for (const [, v] of b) b2 += v * v;

  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  for (const [k, v] of small) {
    const w = large.get(k);
    if (w) dot += v * w;
  }

  const denom = Math.sqrt(a2) * Math.sqrt(b2);
  if (!denom) return 0;
  return dot / denom;
}

function jaccard(a: string[], b: string[]) {
  const A = new Set(a.map((s) => s.toLowerCase()));
  const B = new Set(b.map((s) => s.toLowerCase()));
  if (A.size === 0 && B.size === 0) return 0;
  let intersection = 0;
  for (const x of A) if (B.has(x)) intersection += 1;
  const union = A.size + B.size - intersection;
  if (!union) return 0;
  return intersection / union;
}

export function similarityScore(a: SimilarityDoc, b: SimilarityDoc) {
  const aText = [
    a.name,
    a.shortDescription,
    a.fullDescription,
    a.tags.join(" "),
    a.useCases.join(" "),
  ].join(" ");
  const bText = [
    b.name,
    b.shortDescription,
    b.fullDescription,
    b.tags.join(" "),
    b.useCases.join(" "),
  ].join(" ");

  const aTf = buildTf(tokenize(aText));
  const bTf = buildTf(tokenize(bText));
  const cosine = cosineSimilarity(aTf, bTf);
  const tagJac = jaccard(a.tags, b.tags);

  return 0.7 * cosine + 0.3 * tagJac;
}

