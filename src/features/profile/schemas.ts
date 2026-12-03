import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max, `Use at most ${max} characters`);

const profileUrl = (host: string) =>
  z
    .string()
    .trim()
    .max(200)
    .refine((value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return (
          url.protocol === "https:" && (url.hostname === host || url.hostname === `www.${host}`)
        );
      } catch {
        return false;
      }
    }, `Enter a full https://${host} link`);

const optionalInteger = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .refine((value) => {
      if (!value) return true;
      const number = Number(value);
      return Number.isInteger(number) && number >= min && number <= max;
    }, message);

/** Form values are strings; `toProfileData` converts them for storage. */
export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  rollNumber: optionalText(40),
  batchYear: optionalInteger(1990, 2100, "Enter a year between 1990 and 2100"),
  semester: optionalInteger(1, 12, "Enter a semester between 1 and 12"),
  phone: z
    .string()
    .trim()
    .regex(/^$|^\+?[\d\s-]{7,20}$/, "Enter a valid phone number"),
  bio: optionalText(500),
  skills: optionalText(500),
  githubUrl: profileUrl("github.com"),
  linkedinUrl: profileUrl("linkedin.com"),
});

export type ProfileInput = z.infer<typeof profileSchema>;

const MAX_SKILLS = 30;

export function toProfileData(input: ProfileInput) {
  const text = (value: string) => value || null;
  const number = (value: string) => (value ? Number(value) : null);
  const skills = [
    ...new Map(
      input.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean)
        .map((skill) => [skill.toLowerCase(), skill]),
    ).values(),
  ].slice(0, MAX_SKILLS);

  return {
    name: input.name,
    profile: {
      rollNumber: text(input.rollNumber),
      batchYear: number(input.batchYear),
      semester: number(input.semester),
      phone: text(input.phone),
      bio: text(input.bio),
      skills,
      githubUrl: text(input.githubUrl),
      linkedinUrl: text(input.linkedinUrl),
    },
  };
}

export type ProfileData = ReturnType<typeof toProfileData>;
