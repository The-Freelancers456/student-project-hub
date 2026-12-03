import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { requireSession } from "@/features/auth/server/session";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { findProfile } from "@/features/profile/server/profile-repository";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { user } = await requireSession();
  const profile = await findProfile(user.id);

  return (
    <>
      <PageHeader title="Profile" description="These details appear on your project reports." />
      <Card>
        <ProfileForm
          defaultValues={{
            name: user.name,
            rollNumber: profile?.rollNumber ?? "",
            batchYear: profile?.batchYear?.toString() ?? "",
            semester: profile?.semester?.toString() ?? "",
            phone: profile?.phone ?? "",
            bio: profile?.bio ?? "",
            skills: profile?.skills.join(", ") ?? "",
            githubUrl: profile?.githubUrl ?? "",
            linkedinUrl: profile?.linkedinUrl ?? "",
          }}
        />
      </Card>
    </>
  );
}
