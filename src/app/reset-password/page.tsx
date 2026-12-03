import { AuthForm } from "@/components/auth-form";
export const metadata = { title: "Set your password", robots: { index: false, follow: false } };
export default function Reset() { return <div className="container auth-layout"><div className="auth-art"><span className="eyebrow">BACK TO THE DRAWING BOARD.</span><h1>FRESH<br /><span className="outline-type">START.</span></h1></div><AuthForm reset/></div>; }
