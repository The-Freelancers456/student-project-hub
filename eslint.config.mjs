import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

const config = [
  {
    ignores: [
      ".next/**",
      "src/generated/**",
      "next-env.d.ts",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...nextVitals,
  ...nextTypescript,
  prettier,
  {
    // Only the data layer may talk to the database.
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/server/db.ts",
      "src/server/auth/**",
      "src/**/*repository.ts",
      "src/app/api/health/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/server/db", "@/generated/prisma/*"], message: "Use a repository." },
          ],
        },
      ],
    },
  },
];

export default config;
