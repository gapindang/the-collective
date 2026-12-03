import Link from "next/link";
export default function NotFound() { return <div className="container error-page"><span className="eyebrow">THIS PANEL IS MISSING / 404</span><h1>OFF THE PAGE.</h1><p>This project may be private, archived, or still an idea. Let’s find you something else.</p><Link className="button" href="/projects">Back to the work</Link></div>; }
