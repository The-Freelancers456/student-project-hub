import { LayoutDashboard, MonitorSmartphone, ShieldCheck, UserRound } from "lucide-react";

export const navSections = [
  {
    title: "Workspace",
    links: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Account",
    links: [
      { href: "/settings/profile", label: "Profile", icon: UserRound },
      { href: "/settings/security", label: "Security", icon: ShieldCheck },
      { href: "/settings/sessions", label: "Sessions", icon: MonitorSmartphone },
    ],
  },
];
