import { redirect } from "next/navigation";

import { getSession } from "@/features/auth/server/session";
import { HOME_PATH, SIGN_IN_PATH } from "@/lib/constants";

export default async function RootPage() {
  redirect((await getSession()) ? HOME_PATH : SIGN_IN_PATH);
}
