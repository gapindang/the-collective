import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { backendUrl } from "@/lib/supabase";
import { checkOrigin, failure, rateLimit } from "@/lib/http";
export async function POST(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        checkOrigin(request);
        const id = z.uuid().parse((await params).id);
        const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
        if (!key)
            return new NextResponse(null, { status: 204 });
        const fingerprint = createHash("sha256").update(`${request.headers.get("x-forwarded-for")?.split(",")[0] || "local"}:${request.headers.get("user-agent") || ""}:${new Date().toISOString().slice(0, 10)}`).digest("hex");
        rateLimit(`view:${fingerprint}`, 50);
        await fetch(`${backendUrl()}/rest/v1/rpc/record_project_view`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_id: id, p_visitor: fingerprint }), signal: AbortSignal.timeout(5000) });
        return new NextResponse(null, { status: 204 });
    }
    catch (e) {
        return failure(e);
    }
}
