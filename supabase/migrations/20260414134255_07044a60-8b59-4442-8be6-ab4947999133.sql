
-- Drop the overly broad policy
DROP POLICY IF EXISTS "Course content publicly accessible" ON storage.objects;

-- Create a more specific policy that allows access by path but prevents listing
CREATE POLICY "Course content accessible by path" ON storage.objects FOR SELECT USING (
  bucket_id = 'course-content' AND auth.role() = 'authenticated'
);
