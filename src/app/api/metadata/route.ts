import { NextResponse } from "next/server";
import { requireMember } from "@/lib/auth";
import { backend, token } from "@/lib/supabase";
import { checkOrigin, failure, jsonBody } from "@/lib/http";
import { safeFetch, extractMetadata } from "@/lib/safe-fetch";
import { httpUrl, detectPlatform } from "@/lib/validation";
export const runtime = "nodejs";
export const maxDuration = 30;
export async function POST(request: Request) {
    try {
        checkOrigin(request);
        await requireMember();
        await backend("/rest/v1/rpc/consume_member_limit", { method: "POST", body: JSON.stringify({ action_name: "metadata" }) }, await token());
        const { url } = await jsonBody(request, 5000);
        const input = httpUrl.parse(url);
        const result = await safeFetch(input);
        if (!/text\/html|application\/xhtml\+xml/i.test(result.type))
            throw new Error("This link has no HTML metadata. Enter the details manually.");
        return NextResponse.json({ ...extractMetadata(result.body.toString("utf8"), result.url), platform: detectPlatform(input) });
    }
    catch (error) {
        if (error instanceof Error && !("status" in error))
            return NextResponse.json({ error: error.message }, { status: 422 });
        return failure(error);
    }
}
