import {
  FolderKanban,
  LayoutDashboard,
  MailOpen,
  MonitorSmartphone,
  ShieldCheck,
  UserRound,
} from "lucide-react";

export const navSections = [
  {
    title: "Workspace",
    links: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/projects", label: "Projects", icon: FolderKanban },
      { href: "/invitations", label: "Invitations", icon: MailOpen },
    ],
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
