import { ImageResponse } from "next/og";
import { brand } from "@/lib/brand";
export const alt = "The Collective — One team. Many ideas.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() { return new ImageResponse(<div style={{ width: "100%", height: "100%", background: "#f8f7f2", color: "#111", display: "flex", flexDirection: "column", padding: 65, border: "12px solid #111", justifyContent: "space-between" }}><div style={{ fontSize: 26, letterSpacing: 5 }}>{`${brand.name} / A SHARED CANVAS`}</div><div style={{ fontSize: 120, fontWeight: 900, lineHeight: 1, letterSpacing: -7, display: "flex", flexDirection: "column" }}><span>ONE TEAM.</span><span>MANY IDEAS.</span></div><div style={{ fontSize: 24 }}>Design. Code. Good things, made together.</div></div>, size); }
