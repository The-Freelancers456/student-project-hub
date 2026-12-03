import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { removeDemoData, seedDemoData } from "./demo-data";

const [email, flag] = process.argv.slice(2);

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Demo data is for development only.");
  if (!email) throw new Error("Usage: npm run db:demo -- <your account email> [--remove]");

  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
  });
  try {
    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) throw new Error(`No account for ${email}. Sign up first.`);
    if (flag === "--remove") await removeDemoData(db, user.id);
    else await seedDemoData(db, user.id);
    console.log(flag === "--remove" ? "Demo data removed." : "Demo data added.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
