import { pageMember } from "@/lib/auth";
import { categories, profiles } from "@/lib/data";
import { ProjectForm } from "@/components/project-form";
export default async function NewProject() { const [member, cats, members] = await Promise.all([pageMember(), categories(), profiles()]); return <ProjectForm member={member} categories={cats} members={members}/>; }
