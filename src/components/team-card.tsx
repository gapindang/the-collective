import Link from "next/link";
import type { Profile } from "@/lib/types";
import { Avatar } from "./ui";
export function TeamMemberCard({ member, count, index }: {
    member: Profile;
    count: number;
    index: number;
}) { return <article className="team-card"><div className={`team-portrait portrait-${index % 4}`}><span className="portrait-orbit"/><Avatar name={member.full_name} image={member.avatar_url}/><span className="portrait-caption">MEET THE MAKER</span></div><div className="team-content"><span className="eyebrow">{member.specialization || "Creative team"}</span><h3>{member.full_name}</h3><p>{member.bio || "Part of the collective. Making things together."}</p><div className="team-socials">{Object.entries(member.social_links).map(([label, url]) => <a href={url} key={label} rel="noopener noreferrer" target="_blank">{label} ↗</a>)}</div><Link href={`/projects?creator=${member.id}`} className="text-button">View projects <span className="count">{count}</span></Link></div></article>; }
