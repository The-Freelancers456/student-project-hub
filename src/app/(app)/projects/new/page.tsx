import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { requireSession } from "@/features/auth/server/session";
import { ProjectForm } from "@/features/projects/components/project-form";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireSession();
  return (
    <>
      <PageHeader title="New project" description="You will be its owner." />
      <Card>
        <ProjectForm />
      </Card>
    </>
  );
}
