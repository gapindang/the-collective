"use client";
export default function ErrorPage({ reset }: {
    reset: () => void;
}) { return <div className="container error-page"><span className="eyebrow">AN UNEXPECTED PLOT TWIST</span><h1>UH-OH.</h1><p>We couldn’t load this page. Check your connection and try again. If you’ve just connected Supabase, make sure the migrations have been applied.</p><button className="button" onClick={reset}>Try again</button></div>; }
