import { pageMember } from "@/lib/auth";
import { profiles, categories, settings } from "@/lib/data";
import { AdminPanel } from "@/components/admin-panel";
export default async function Admin() { const member = await pageMember(true); const [members, cats, site] = await Promise.all([profiles(), categories(), settings()]); return <><div className="dashboard-heading"><div><span className="eyebrow">A LITTLE ORGANIZATION / A LOT OF POSSIBILITIES</span><h1>Behind the scenes.</h1></div></div><AdminPanel members={members} categories={cats} settings={site} currentId={member.id}/></>; }
