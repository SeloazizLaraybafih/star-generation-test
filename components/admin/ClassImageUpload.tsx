"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

const BUCKET = "class-images";
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Uploads a class cover image straight to Supabase Storage from the browser,
 * then submits the resulting public URL in a hidden field. Writes to the
 * bucket are admin-only (enforced by a storage policy), so this is safe.
 */
export function ClassImageUpload({
  name = "image_url",
  defaultValue,
}: {
  name?: string;
  defaultValue?: string | null;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPick(file: File) {
    setError(null);

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image must be 2 MB or smaller.");
      return;
    }

    setBusy(true);
    const supabase = createClient();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { cacheControl: "3600", upsert: false });

    if (upErr) {
      setError(upErr.message);
      setBusy(false);
      return;
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    setUrl(data.publicUrl);
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name={name} value={url} />

      {url ? (
        <div className="relative h-36 w-full overflow-hidden rounded-card border border-cloud bg-white sm:w-64">
          <Image src={url} alt="Class cover" fill sizes="256px" className="object-cover" />
        </div>
      ) : (
        <div className="flex h-36 w-full items-center justify-center rounded-card border border-dashed border-cloud bg-white text-xs text-muted sm:w-64">
          No cover image yet
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onPick(f);
          e.target.value = ""; // allow re-picking the same file
        }}
      />

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          {busy ? "Uploading…" : url ? "Change image" : "Upload image"}
        </Button>
        {url && !busy && (
          <Button type="button" variant="secondary" onClick={() => setUrl("")}>
            Remove
          </Button>
        )}
      </div>

      <p className="text-xs text-muted">PNG or JPG, up to 2 MB.</p>
      {error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
