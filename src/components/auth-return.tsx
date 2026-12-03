"use client";

import { useEffect } from "react";
import { passwordSetupTarget } from "@/lib/auth-return";

export function AuthReturnRedirect() {
  useEffect(() => {
    const target = passwordSetupTarget(window.location.pathname, window.location.hash);
    if (target) window.location.replace(target);
  }, []);
  return null;
}
