"use client";
import { useEffect } from "react";
export function ViewCounter({ id }: {
    id: string;
}) {
    useEffect(() => {
        const key = `view:${id}`;
        try {
            if (sessionStorage.getItem(key))
                return;
            sessionStorage.setItem(key, "1");
        }
        catch { }
        void fetch(`/api/projects/${id}/view`, { method: "POST" }).catch(() => { });
    }, [id]);
    return null;
}
