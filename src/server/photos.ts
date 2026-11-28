import "server-only";
import { createSupabaseAdminClient, PHOTO_BUCKET } from "./supabase";

const SIGNED_FOR_S = 2 * 3600;
const REUSE_FOR_MS = 3600 * 1000;
const signedCache = new Map<string, { url: string; reuseUntil: number }>();

/**
 * Signed URLs for private youth photos, keyed by storage path. Each URL is
 * valid for 2 hours and reused for 1: a stable URL lets the browser cache the
 * image between screens, and most renders skip the call to Storage entirely.
 */
export async function signPhotos(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  const now = Date.now();
  const out: Record<string, string> = {};
  const missing: string[] = [];
  for (const path of unique) {
    const hit = signedCache.get(path);
    if (hit && hit.reuseUntil > now) out[path] = hit.url;
    else missing.push(path);
  }
  if (missing.length === 0) return out;

  const { data } = await createSupabaseAdminClient().storage.from(PHOTO_BUCKET).createSignedUrls(missing, SIGNED_FOR_S);
  if (signedCache.size > 5000) signedCache.clear();
  for (const item of data ?? []) {
    if (!item.path || !item.signedUrl) continue;
    out[item.path] = item.signedUrl;
    signedCache.set(item.path, { url: item.signedUrl, reuseUntil: now + REUSE_FOR_MS });
  }
  return out;
}

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

/** Uploads a photo under `<siteId>/<youthId>-<time>` and returns its path. */
export async function uploadYouthPhoto(siteId: string, youthId: string, file: File): Promise<string | null> {
  if (!file || file.size === 0) return null;
  if (!ALLOWED.has(file.type) || file.size > 5 * 1024 * 1024) throw new Error("La foto tiene que ser JPG, PNG o WEBP de hasta 5 MB.");
  const ext = file.type.split("/")[1]!.replace("jpeg", "jpg");
  const path = `${siteId}/${youthId}-${Date.now()}.${ext}`;
  const { error } = await createSupabaseAdminClient()
    .storage.from(PHOTO_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("No pudimos subir la foto. Probá de nuevo.");
  return path;
}
