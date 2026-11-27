import "server-only";
import { createSupabaseAdminClient, PHOTO_BUCKET } from "./supabase";

/** Signed URLs (1 hour) for private youth photos, keyed by storage path. */
export async function signPhotos(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  if (unique.length === 0) return {};
  const { data } = await createSupabaseAdminClient().storage.from(PHOTO_BUCKET).createSignedUrls(unique, 3600);
  const out: Record<string, string> = {};
  for (const item of data ?? []) if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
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
