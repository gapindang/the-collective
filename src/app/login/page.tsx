import { AuthForm } from "@/components/auth-form";
import { HalftonePattern, SpeechBubble } from "@/components/ui";
import { currentMember } from "@/lib/auth";
import { redirect } from "next/navigation";
export const metadata = { title: "Team login", robots: { index: false, follow: false } };
export default async function Login({ searchParams }: {
    searchParams: Promise<{
        error?: string;
    }>;
}) {
    if (await currentMember())
        redirect("/dashboard");
    const params = await searchParams;
    return <div className="container auth-layout"><div className="auth-art"><HalftonePattern /><span className="eyebrow">YOUR NEXT GOOD IDEA STARTS HERE.</span><h1>LET’S MAKE<br /><span className="outline-type">SOMETHING.</span></h1><SpeechBubble>Welcome to<br />the inside panel.</SpeechBubble></div><AuthForm expired={params.error === "expired"}/></div>;
}
