import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { requireSession } from "@/features/auth/server/session";
import { findProjectBySlug } from "./project-repository";

/**
 * For project pages. Every page calls it, because layouts are not re-run on each
 * navigation. Non-members get the same "not found" as a missing project.
 */
export const requireProject = cache(async (slug: string) => {
  const { user } = await requireSession();
  const project = await findProjectBySlug(slug, user.id);
  if (!project) notFound();
  const role = project.members.find((member) => member.userId === user.id)!.role;
  return { user, project, role };
});
