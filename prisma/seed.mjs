import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function parseEmails(value) {
  return (value ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function main() {
  const emails = parseEmails(process.env.ADMIN_EMAILS);
  if (emails.length === 0) {
    console.log(
      "No ADMIN_EMAILS provided; skipping allowlist seed (expected comma-separated emails).",
    );
    return;
  }

  for (const email of emails) {
    await prisma.adminAllowlistEmail.upsert({
      where: { email },
      update: {},
      create: { email },
    });
  }

  console.log(`Seeded ${emails.length} admin allowlist email(s).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

