/** Route Supabase's built-in invite/recovery fragments to the password form. */
export function passwordSetupTarget(pathname: string, hash: string): string | null {
  if (pathname === "/reset-password") return null;
  const parameters = new URLSearchParams(hash.replace(/^#/, ""));
  if (!["invite", "recovery"].includes(parameters.get("type") || "")) return null;
  if (!parameters.get("access_token") || !parameters.get("refresh_token")) return null;
  return `/reset-password#${parameters.toString()}`;
}
