import { pageMember } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";
export default async function Profile() { const member = await pageMember(); return <><div className="dashboard-heading"><div><span className="eyebrow">YOUR PART OF THE COLLECTIVE</span><h1>Meet you.</h1></div></div><ProfileForm profile={member}/></>; }
