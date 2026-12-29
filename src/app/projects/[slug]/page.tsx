import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "@/content/projects";
import { ProjectPageShell } from "@/components/projects/project-page-shell";

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

function getVisibleProjects() {
  const isDev = process.env.NODE_ENV !== "production";
  return projects.filter(
    (p) =>
      isDev ||
      (p.published &&
        (p.status === "flagship" || Boolean(p.links.repo || p.links.demo)))
  );
}

export function generateStaticParams() {
  return getVisibleProjects().map((project) => ({
    slug: project.id,
  }));
}

export async function generateMetadata({
  params,
}: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getVisibleProjects().find((p) => p.id === slug);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  return {
    title: project.title,
    description: project.plainLine ?? project.oneLiner ?? undefined,
    alternates: {
      canonical: `/projects/${project.id}`,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  const project = getVisibleProjects().find((p) => p.id === slug);

  if (!project) {
    notFound();
  }

  return <ProjectPageShell project={project} />;
}
