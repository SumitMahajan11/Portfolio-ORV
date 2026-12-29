import type { Metadata } from "next";
import { ProjectsIndex } from "@/components/projects/projects-index";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Backend, distributed systems, and cloud-security projects with linked source code, tests, and benchmarks.",
  alternates: {
    canonical: "/projects",
  },
};

export default function ProjectsPage() {
  return <ProjectsIndex />;
}
