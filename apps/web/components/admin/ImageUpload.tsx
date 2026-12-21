// apps/web/components/admin/ImageUpload.tsx
// Pick photos from the device (or camera on phones) → resized in the browser →
// uploaded straight to Cloudflare R2 via presigned URLs. First image = cover.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type UploadedImage = { url: string };

type Item = {
  id: string;
  preview: string; // object URL or remote URL
  url?: string; // public R2 URL once uploaded
  progress: number; // 0..100
  status: "uploading" | "done" | "error";
  error?: string;
  file?: File; // kept for retry
};

type Props = {
  value: string[]; // uploaded public URLs, in order (first = cover)
  onChange: (urls: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
  maxFiles?: number;
};

const MAX_EDGE = 2000; // px, longest side
const JPEG_QUALITY = 0.85;

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Downscale big phone photos and convert to JPEG (works everywhere, incl. Facebook previews). */
async function compressImage(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file; // keep animations
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff"; // flatten transparency for JPEG
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    if (!blob) return file;
    // keep the original if it was already smaller (e.g. a small optimised PNG/WebP)
    return blob.size < file.size || file.type === "image/heic" ? blob : file;
  } catch {
    return file; // browser couldn't decode (server will validate type)
  }
}

function putWithProgress(url: string, blob: Blob, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", blob.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload failed (${xhr.status})`));
    xhr.onerror = () =>
      reject(new Error("Upload failed — check your connection or the R2 bucket CORS settings"));
    xhr.send(blob);
  });
}

export default function ImageUpload({ value, onChange, onBusyChange, maxFiles = 10 }: Props) {
  const [items, setItems] = useState<Item[]>(() =>
    value.map((url) => ({ id: uid(), preview: url, url, progress: 100, status: "done" as const })),
  );
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // report URLs (done items, in order) + busy state to the parent
  useEffect(() => {
    const urls = items.filter((i) => i.status === "done" && i.url).map((i) => i.url as string);
    if (urls.join("|") !== value.join("|")) onChange(urls);
    onBusyChange?.(items.some((i) => i.status === "uploading"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  // revoke object URLs on unmount
  const itemsRef = useRef(items);
  itemsRef.current = items;
  useEffect(
    () => () =>
      itemsRef.current.forEach(
        (i) => i.preview.startsWith("blob:") && URL.revokeObjectURL(i.preview),
      ),
    [],
  );

  const patch = (id: string, p: Partial<Item>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...p } : i)));

  const uploadItems = useCallback(async (batch: Item[]) => {
    try {
      const blobs = await Promise.all(batch.map((i) => compressImage(i.file as File)));

      const res = await fetch("/api/admin/uploads", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: blobs.map((b) => ({ contentType: b.type || "image/jpeg", size: b.size })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: { uploads: { uploadUrl: string; publicUrl: string }[] };
      };
      if (!res.ok || !data.ok || !data.data)
        throw new Error(data.error || "Could not start upload");

      await Promise.all(
        batch.map(async (item, idx) => {
          const target = data.data!.uploads[idx];
          try {
            await putWithProgress(target.uploadUrl, blobs[idx], (p) =>
              patch(item.id, { progress: p }),
            );
            patch(item.id, { status: "done", progress: 100, url: target.publicUrl });
          } catch (e) {
            patch(item.id, { status: "error", error: (e as Error).message });
          }
        }),
      );
    } catch (e) {
      const msg = (e as Error).message;
      batch.forEach((i) => patch(i.id, { status: "error", error: msg }));
    }
  }, []);

  function addFiles(list: FileList | File[] | null) {
    setError("");
    if (!list) return;
    const files = Array.from(list).filter(
      (f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name),
    );
    if (!files.length) {
      setError("Please choose image files (JPG, PNG, WebP).");
      return;
    }
    const room = maxFiles - items.length;
    if (room <= 0) {
      setError(`You can add up to ${maxFiles} photos.`);
      return;
    }
    const accepted = files.slice(0, room);
    if (files.length > room)
      setError(`Only the first ${room} photo(s) were added (max ${maxFiles}).`);

    const batch: Item[] = accepted.map((file) => ({
      id: uid(),
      preview: URL.createObjectURL(file),
      progress: 0,
      status: "uploading",
      file,
    }));
    setItems((prev) => [...prev, ...batch]);
    void uploadItems(batch);
  }

  function retry(item: Item) {
    if (!item.file) return;
    patch(item.id, { status: "uploading", progress: 0, error: undefined });
    void uploadItems([{ ...item, status: "uploading", progress: 0 }]);
  }

  function remove(id: string) {
    setItems((prev) => {
      const it = prev.find((i) => i.id === id);
      if (it?.preview.startsWith("blob:")) URL.revokeObjectURL(it.preview);
      return prev.filter((i) => i.id !== id);
    });
  }

  function move(idx: number, to: number) {
    setItems((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [it] = next.splice(idx, 1);
      next.splice(to, 0, it);
      return next;
    });
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
          dragOver ? "border-[#0E3B2E] bg-[#0E3B2E]/5" : "border-gray-300 bg-gray-50"
        }`}
      >
        <svg
          className="mx-auto h-10 w-10 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M4 16l4.6-4.6a2 2 0 012.8 0L16 16m-2-2l1.6-1.6a2 2 0 012.8 0L20 14M14 8h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <p className="mt-2 font-medium text-gray-800">Add product photos</p>
        <p className="text-sm text-gray-500">
          Drag &amp; drop, or choose from your device. Up to {maxFiles} photos.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="rounded-xl bg-[#0E3B2E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#175443]"
          >
            Choose photos
          </button>
          <button
            type="button"
            onClick={() => cameraInput.current?.click()}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 md:hidden"
          >
            Take photo
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}

      {items.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((it, idx) => (
            <li key={it.id} className="overflow-hidden rounded-2xl border bg-white">
              <div className="relative aspect-square bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={it.preview}
                  alt={`Photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-[#B5893C] px-2 py-0.5 text-xs font-bold text-[#1D1B16]">
                    Cover
                  </span>
                )}
                {it.status === "uploading" && (
                  <div className="absolute inset-x-0 bottom-0 bg-black/50 p-2">
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/30">
                      <div
                        className="h-full bg-white transition-all"
                        style={{ width: `${it.progress}%` }}
                      />
                    </div>
                    <p className="mt-1 text-center text-xs text-white">Uploading {it.progress}%</p>
                  </div>
                )}
                {it.status === "error" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-red-900/70 p-2 text-center">
                    <p className="text-xs text-white">{it.error || "Upload failed"}</p>
                    {it.file && (
                      <button
                        type="button"
                        onClick={() => retry(it)}
                        className="rounded-lg bg-white px-2 py-1 text-xs font-semibold"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 p-2">
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label="Move left"
                    disabled={idx === 0}
                    onClick={() => move(idx, idx - 1)}
                    className="rounded-lg border px-2 py-1 text-sm disabled:opacity-30"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    aria-label="Move right"
                    disabled={idx === items.length - 1}
                    onClick={() => move(idx, idx + 1)}
                    className="rounded-lg border px-2 py-1 text-sm disabled:opacity-30"
                  >
                    →
                  </button>
                </div>
                {idx !== 0 && it.status === "done" && (
                  <button
                    type="button"
                    onClick={() => move(idx, 0)}
                    className="text-xs font-semibold text-[#0E3B2E] hover:underline"
                  >
                    Make cover
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() => remove(it.id)}
                  className="rounded-lg px-2 py-1 text-sm text-red-700 hover:bg-red-50"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
