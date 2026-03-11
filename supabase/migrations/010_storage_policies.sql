-- Storage RLS policies for review-photos, avatars, and headers buckets.
-- Files are organized by user ID: {bucket}/{user_id}/{filename}

-- ─── review-photos ───────────────────────────────────

CREATE POLICY "public_read_review_photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'review-photos');

CREATE POLICY "auth_insert_review_photos" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'review-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "auth_update_review_photos" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'review-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "auth_delete_review_photos" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'review-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- ─── avatars ─────────────────────────────────────────

CREATE POLICY "public_read_avatars" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "auth_insert_avatars" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "auth_update_avatars" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "auth_delete_avatars" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- ─── headers ─────────────────────────────────────────

CREATE POLICY "public_read_headers" ON storage.objects
  FOR SELECT USING (bucket_id = 'headers');

CREATE POLICY "auth_insert_headers" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'headers'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "auth_update_headers" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'headers'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "auth_delete_headers" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'headers'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
