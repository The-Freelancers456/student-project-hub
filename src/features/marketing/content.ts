import {
  Bot,
  CalendarDays,
  FileText,
  FolderOpen,
  ListChecks,
  MessagesSquare,
  MessageCircleQuestion,
  Presentation,
  ShieldCheck,
  UserRound,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export const REPOSITORY_URL = "https://github.com/The-Freelancers456/student-project-hub";

export const navLinks = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#contact", label: "Contact" },
];

export interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  available: boolean;
}

export const features: Feature[] = [
  {
    icon: ShieldCheck,
    title: "Secure accounts",
    description: "Email or social sign-in, two-factor authentication and session control.",
    available: true,
  },
  {
    icon: UserRound,
    title: "Student profile",
    description: "Keep your roll number, batch, skills and links in one place.",
    available: true,
  },
  {
    icon: Users,
    title: "Projects and teams",
    description: "Members, guides, departments, technology stack and milestones.",
    available: false,
  },
  {
    icon: ListChecks,
    title: "Tasks",
    description: "Kanban, list, calendar and timeline views with checklists and comments.",
    available: false,
  },
  {
    icon: FolderOpen,
    title: "Files",
    description: "Folders, previews, version history and a recycle bin.",
    available: false,
  },
  {
    icon: MessagesSquare,
    title: "Collaboration",
    description: "Team chat, activity feed and notifications.",
    available: false,
  },
  {
    icon: CalendarDays,
    title: "Calendar",
    description: "Meetings, deadlines, reminders and Google Calendar sync.",
    available: false,
  },
  {
    icon: FileText,
    title: "Reports",
    description: "Build report chapters and export them to DOCX or PDF.",
    available: false,
  },
  {
    icon: Presentation,
    title: "Presentations",
    description: "Turn project details into an editable PPTX deck.",
    available: false,
  },
  {
    icon: Workflow,
    title: "Diagrams",
    description: "Architecture, sequence, class and ER diagrams.",
    available: false,
  },
  {
    icon: Bot,
    title: "AI assistant",
    description: "Drafting help that you review before it enters your work.",
    available: false,
  },
  {
    icon: MessageCircleQuestion,
    title: "Viva practice",
    description: "Questions by difficulty, flashcards and mock rounds.",
    available: false,
  },
];

export const steps = [
  {
    title: "Create your account",
    description: "Sign up, verify your email and complete your profile. Available today.",
  },
  {
    title: "Set up the project",
    description: "Add your team and guide, then break the work into milestones and tasks.",
  },
  {
    title: "Build and track",
    description: "Move tasks forward, keep files together and record decisions as you go.",
  },
  {
    title: "Prepare the submission",
    description: "Assemble the report and slides, then practise for the viva.",
  },
];

export const plans = [
  {
    name: "Student teams",
    price: "Free",
    description: "Run it for yourself or your project group.",
    points: [
      "Open source under the MIT licence",
      "All released features",
      "Your data stays with you",
    ],
  },
  {
    name: "Colleges",
    price: "Free",
    description: "Host one deployment for your departments.",
    points: ["No per-seat fee", "Deploy with Docker", "Adapt the code to your process"],
  },
];

export const faqs = [
  {
    question: "Is it ready to use?",
    answer:
      "Not for managing a whole project yet. Accounts, security settings and profiles work today. The other features are being built in phases listed in the public roadmap.",
  },
  {
    question: "What does it cost?",
    answer:
      "The software is free and open source under the MIT licence. If you host it, your hosting, database and email providers may charge you.",
  },
  {
    question: "Can our college host it?",
    answer:
      "Yes. The repository includes a Docker Compose setup and the steps to run it with your own database and email server.",
  },
  {
    question: "Will AI write my report?",
    answer:
      "The planned assistant suggests drafts for you to review and edit. It is designed not to invent references or test results. Follow your institution's rules on AI use.",
  },
  {
    question: "Which sign-in options are there?",
    answer:
      "Email and password, plus Google and GitHub where the person running the deployment has set them up.",
  },
];

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
}

/** Add only real quotes, with permission. The section is hidden while empty. */
export const testimonials: Testimonial[] = [];
