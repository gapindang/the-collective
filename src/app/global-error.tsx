"use client";
export default function GlobalError({ reset }: {
    reset: () => void;
}) { return <html lang="en"><body style={{ fontFamily: "Arial,sans-serif", background: "#f8f7f2", padding: "10vw", color: "#111" }}><h1>AN UNEXPECTED PLOT TWIST.</h1><p>We couldn’t reach the collective. Check the connection and Supabase setup, then try again.</p><button onClick={reset} style={{ padding: "14px 22px", background: "#111", color: "white", border: 0, cursor: "pointer" }}>Try again</button></body></html>; }
