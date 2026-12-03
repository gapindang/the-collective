"use client";
import { useState, useEffect } from "react";
import { UploadCloud } from "lucide-react";
export function ThumbnailUploader({ projectId, value, onChange }: {
    projectId: string;
    value: string;
    onChange: (url: string) => void;
}) {
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState("");
    const [zoom, setZoom] = useState(1);
    const [x, setX] = useState(50);
    const [y, setY] = useState(50);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [dragging, setDragging] = useState(false);
    useEffect(() => {
        if (!file)
            return;
        const url = URL.createObjectURL(file);
        setTimeout(() => setPreview(url), 0);
        return () => URL.revokeObjectURL(url);
    }, [file]);
    function choose(next?: File) {
        setError("");
        if (!next)
            return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(next.type) || next.size > 5 * 1024 * 1024) {
            setError("Choose a JPEG, PNG, or WebP file, 5 MB or smaller.");
            return;
        }
        setFile(next);
        setZoom(1);
        setX(50);
        setY(50);
    }
    async function upload() {
        if (!file)
            return;
        setBusy(true);
        setError("");
        try {
            const bitmap = await createImageBitmap(file);
            if (bitmap.width * bitmap.height > 24000000) {
                bitmap.close();
                throw new Error("Choose an image with fewer than 24 million pixels.");
            }
            const ratio = 16 / 9;
            let sw = bitmap.width, sh = sw / ratio;
            if (sh > bitmap.height) {
                sh = bitmap.height;
                sw = sh * ratio;
            }
            sw /= zoom;
            sh /= zoom;
            const canvas = document.createElement("canvas");
            canvas.width = Math.min(1600, Math.round(sw));
            canvas.height = Math.round(canvas.width / ratio);
            const context = canvas.getContext("2d");
            if (!context)
                throw new Error("Image processing is unavailable in this browser.");
            context.drawImage(bitmap, (bitmap.width - sw) * x / 100, (bitmap.height - sh) * y / 100, sw, sh, 0, 0, canvas.width, canvas.height);
            bitmap.close();
            const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("Image processing failed.")), "image/webp", .86));
            const form = new FormData();
            form.set("file", blob, "cover.webp");
            form.set("project_id", projectId);
            const r = await fetch("/api/uploads", { method: "POST", body: form });
            const data = await r.json();
            if (!r.ok)
                throw new Error(data.error);
            onChange(data.url);
            setFile(null);
            setPreview("");
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Upload failed. Try again.");
        }
        finally {
            setBusy(false);
        }
    }
    return <div><label className={`drop-zone ${dragging ? "dragging" : ""}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}><UploadCloud size={25}/><span>Drop a good image here.</span><small>or click to choose · JPG, PNG, WebP · Up to 5 MB</small><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose project image" onChange={e => choose(e.target.files?.[0])} disabled={busy}/></label>{file && preview && <><div className="upload-preview"><img src={preview} alt="Crop preview" style={{ objectPosition: `${x}% ${y}%`, transform: `scale(${zoom})`, transformOrigin: `${x}% ${y}%` }}/></div><div className="crop-controls"><label>Zoom<input type="range" min="1" max="3" step=".05" value={zoom} onChange={e => setZoom(Number(e.target.value))}/></label><label>Horizontal position<input type="range" min="0" max="100" value={x} onChange={e => setX(Number(e.target.value))}/></label><label>Vertical position<input type="range" min="0" max="100" value={y} onChange={e => setY(Number(e.target.value))}/></label></div><button type="button" className="button button-light" onClick={upload} disabled={busy}>{busy ? "Optimizing & uploading…" : "Use this 16:9 crop"}</button></>}{value && !file && <div className="upload-preview"><img src={value} alt="Selected project thumbnail" referrerPolicy="no-referrer"/></div>}{error && <div className="form-error" role="alert">{error}</div>}</div>;
}
