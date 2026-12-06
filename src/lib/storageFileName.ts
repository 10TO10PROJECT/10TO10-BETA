/**
 * Supabase Storage 객체 키(파일 경로) 생성 유틸.
 *
 * Storage 키는 영문·숫자·일부 기호만 허용한다. 원본 파일명에서 확장자를 그대로
 * 잘라 쓰면 확장자가 없는 파일(예: "사업자등록증")은 파일명 전체가 확장자로 들어가
 * 한글·공백이 섞인 키가 되고, 업로드가 "Invalid key" 로 실패한다.
 */

const MIME_EXTENSIONS: Readonly<Record<string, string>> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/svg+xml": "svg",
  "image/bmp": "bmp",
};

const SAFE_EXTENSION_PATTERN = /^[a-z0-9]{1,10}$/;
const FALLBACK_EXTENSION = "bin";
const RANDOM_SUFFIX_LENGTH = 9;

interface FileLike {
  name: string;
  type: string;
}

/** 파일명 확장자(영문·숫자만) → MIME 타입 → "bin" 순으로 안전한 확장자를 고른다. */
export function getSafeFileExtension(file: FileLike): string {
  const dotIndex = file.name.lastIndexOf(".");
  if (dotIndex > 0) {
    const fromName = file.name.slice(dotIndex + 1).trim().toLowerCase();
    if (SAFE_EXTENSION_PATTERN.test(fromName)) return fromName;
  }
  return MIME_EXTENSIONS[file.type.toLowerCase()] ?? FALLBACK_EXTENSION;
}

/** `${folder}/${타임스탬프}-${랜덤}.${확장자}` 형태의 안전한 Storage 키를 만든다. */
export function buildStorageFileName(folder: string, file: FileLike): string {
  const random = Math.random().toString(36).slice(2, 2 + RANDOM_SUFFIX_LENGTH);
  return `${folder}/${Date.now()}-${random}.${getSafeFileExtension(file)}`;
}
