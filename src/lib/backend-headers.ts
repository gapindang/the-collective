/** Publishable keys identify the app; only JWTs belong in Authorization. */
export function backendHeaders(key: string, accessToken?: string, extra?: HeadersInit) {
    const headers = new Headers(extra);
    headers.set("apikey", key);
    headers.set("Content-Type", "application/json");
    const bearer = accessToken || (key.startsWith("eyJ") ? key : undefined);
    if (bearer)
        headers.set("Authorization", `Bearer ${bearer}`);
    else
        headers.delete("Authorization");
    return headers;
}
