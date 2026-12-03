import type { Metadata } from "next";
import { profiles, projects } from "@/lib/data";
import { TeamMemberCard } from "@/components/team-card";
import { EmptyState } from "@/components/ui";
export const metadata: Metadata = { title: "The team", alternates: { canonical: "/team" } };
export default async function Team() { const [members, work] = await Promise.all([profiles(), projects()]); return <div className="container page-content"><header className="page-heading"><span className="eyebrow">MANY PERSPECTIVES / ONE COLLECTIVE</span><h1>MEET THE <span className="outline-type">MINDS.</span></h1><p>The people behind the pixels, the code, and the occasional wild idea.</p></header>{members.length ? <div className="team-grid">{members.map((m, i) => <TeamMemberCard member={m} key={m.id} index={i} count={work.filter(p => p.created_by === m.id || p.collaborators.some(c => c.user.id === m.id)).length}/>)}</div> : <EmptyState title="Meet the team, soon." text="Team profiles will appear here once members join."/>}</div>; }
