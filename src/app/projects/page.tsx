import type { Metadata } from "next";
import { projects, categories, profiles } from "@/lib/data";
import { ProjectGrid } from "@/components/project-grid";
import { SpeechBubble } from "@/components/ui";
export const metadata: Metadata = { title: "The work", alternates: { canonical: "/projects" } };
export default async function Projects({ searchParams }: {
    searchParams: Promise<{
        creator?: string;
    }>;
}) { const [work, cats, members, params] = await Promise.all([projects(), categories(), profiles(), searchParams]); return <div className="container page-content"><header className="page-heading"><span className="eyebrow">THE COLLECTIVE / OUR SHARED CANVAS</span><h1>THE <span className="outline-type">WORK.</span><span className="heading-asterisk">✳</span></h1><p>Different disciplines. Shared curiosity. A collection of things we’ve made.</p><SpeechBubble>Made with a little<br />collective magic.</SpeechBubble></header><ProjectGrid projects={work} categories={cats} members={members} initialCreator={params.creator}/></div>; }
