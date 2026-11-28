import "server-only";
import { and, eq, isNotNull, notLike } from "drizzle-orm";
import sharp from "sharp";
import { db, schema } from "./db";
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

/** Paths ending like this are already small; anything else is an original upload. */
const SMALL_SUFFIX = "-s.jpg";
const MAX_SIDE = 800;

/** Profile-sized JPEG (a few dozen KB), or null if the image cannot be read. */
async function toSmallJpeg(input: ArrayBuffer): Promise<Buffer | null> {
  try {
    return await sharp(Buffer.from(input))
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
  } catch {
    return null;
  }
}

/** Uploads a photo under `<siteId>/<youthId>-<time>` and returns its path. */
export async function uploadYouthPhoto(siteId: string, youthId: string, file: File): Promise<string | null> {
  if (!file || file.size === 0) return null;
  if (!ALLOWED.has(file.type) || file.size > 5 * 1024 * 1024) throw new Error("La foto tiene que ser JPG, PNG o WEBP de hasta 5 MB.");

  // The browser already shrinks it; this covers the cases where it could not.
  const small = await toSmallJpeg(await file.arrayBuffer());
  const ext = file.type.split("/")[1]!.replace("jpeg", "jpg");
  const path = small ? `${siteId}/${youthId}-${Date.now()}${SMALL_SUFFIX}` : `${siteId}/${youthId}-${Date.now()}.${ext}`;
  const { error } = await createSupabaseAdminClient()
    .storage.from(PHOTO_BUCKET)
    .upload(path, small ?? file, { contentType: small ? "image/jpeg" : file.type, upsert: false });
  if (error) throw new Error("No pudimos subir la foto. Probá de nuevo.");
  return path;
}

/** Deletes a photo that is no longer linked to anyone. Never fails the caller. */
export async function removeYouthPhoto(path: string) {
  try {
    await createSupabaseAdminClient().storage.from(PHOTO_BUCKET).remove([path]);
    signedCache.delete(path);
  } catch {}
}

/**
 * Replaces photos uploaded at full size with small ones, a few per run.
 * The original is only removed once the small copy is stored and linked.
 */
export async function shrinkOriginalPhotos(limit = 20) {
  const storage = createSupabaseAdminClient().storage.from(PHOTO_BUCKET);
  const rows = await db
    .select({ id: schema.youths.id, siteId: schema.youths.siteId, photoPath: schema.youths.photoPath })
    .from(schema.youths)
    .where(and(isNotNull(schema.youths.photoPath), notLike(schema.youths.photoPath, `%${SMALL_SUFFIX}`)))
    .limit(limit);

  let shrunk = 0;
  for (const row of rows) {
    const old = row.photoPath!;
    const { data: original } = await storage.download(old);
    const small = original && (await toSmallJpeg(await original.arrayBuffer()));
    if (!small) continue;
    const path = `${row.siteId}/${row.id}-${Date.now()}${SMALL_SUFFIX}`;
    const { error } = await storage.upload(path, small, { contentType: "image/jpeg", upsert: false });
    if (error) continue;
    // Only if the youth still points at the photo we just converted.
    const updated = await db
      .update(schema.youths)
      .set({ photoPath: path })
      .where(and(eq(schema.youths.id, row.id), eq(schema.youths.photoPath, old)))
      .returning({ id: schema.youths.id });
    await storage.remove([updated.length ? old : path]);
    if (updated.length) shrunk++;
  }
  return shrunk;
}
