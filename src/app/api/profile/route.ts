import { NextResponse } from "next/server";
import { requireMember } from "@/lib/auth";
import { backend, token } from "@/lib/supabase";
import { checkOrigin, jsonBody, failure } from "@/lib/http";
import { profileSchema } from "@/lib/validation";
export async function PATCH(request: Request) {
    try {
        checkOrigin(request);
        const member = await requireMember();
        const body = profileSchema.parse(await jsonBody(request));
        await backend(`/rest/v1/profiles?id=eq.${member.id}`, { method: "PATCH", body: JSON.stringify(body) }, await token());
        return NextResponse.json({ ok: true });
    }
    catch (e) {
        return failure(e);
    }
}
