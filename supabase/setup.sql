-- Run once in Supabase → SQL Editor, after `npm run db:migrate`.

-- Private bucket for youth photos (served through short-lived signed URLs).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('youth-photos', 'youth-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do nothing;

-- Every app table already has RLS enabled with no policies (see the migration),
-- so the public anon/authenticated keys cannot read app data through the REST API.
-- The app reads and writes through the server only.
