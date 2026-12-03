import { notFound } from "next/navigation";
import { pageMember } from "@/lib/auth";
import { categories, profiles, projects } from "@/lib/data";
import { ProjectForm } from "@/components/project-form";
export default async function EditProject({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const [member, cats, members, all, { id }] = await Promise.all([pageMember(), categories(), profiles(), projects(true), params]);
    const project = all.find(p => p.id === id);
    if (!project || (member.role !== "admin" && project.created_by !== member.id))
        notFound();
    return <ProjectForm project={project} member={member} categories={cats} members={members}/>;
}
