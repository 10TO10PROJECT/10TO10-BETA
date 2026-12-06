-- 스토리지 업로드 권한 정리
--
-- 1) verification-documents (사업자등록증)
--    운영 DB 에 이 버킷의 정책이 하나도 없어 학원 관리자의 업로드와
--    슈퍼 관리자의 서류 열람(signed URL)이 모두 RLS 로 거부됐다.
--    20260103042400 / 20260105160625 의 정책을 다시 만든다.
INSERT INTO storage.buckets (id, name, public)
VALUES ('verification-documents', 'verification-documents', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Admin users can upload verification documents" ON storage.objects;
CREATE POLICY "Admin users can upload verification documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'verification-documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS "Users can view their own verification documents" ON storage.objects;
CREATE POLICY "Users can view their own verification documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'verification-documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Super admins can view verification documents" ON storage.objects;
CREATE POLICY "Super admins can view verification documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'verification-documents'
  AND public.is_super_admin(auth.uid())
);

-- 2) academy-assets (사진)
--    INSERT 정책이 admin / super admin 만 허용해서 학생·학부모의
--    커뮤니티 글 사진(feed-posts, parent-community-posts)과
--    내 프로필 사진(profiles) 업로드가 거부됐다.
--    이 세 폴더만 허용하고, 수정·삭제 권한은 주지 않는다.
DROP POLICY IF EXISTS "Authenticated users can upload user images" ON storage.objects;
CREATE POLICY "Authenticated users can upload user images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'academy-assets'
  AND (storage.foldername(name))[1] IN ('feed-posts', 'parent-community-posts', 'profiles')
);
