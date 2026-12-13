// 앱 core/files/file_share_service.dart 의 웹 대체: 받은 바이트를 파일로 내려받는다(앱은 공유 시트·사진 앱 저장).

const REVOKE_DELAY_MS = 1000;

/** 경로 구분자를 떼고 마지막 이름만 남긴다. 비거나 `.`/`..` 이면 `file`. */
function baseName(name: string): string {
  const base = (name.split(/[/\\]/).pop() ?? "").trim();
  return base.length === 0 || base === "." || base === ".." ? "file" : base;
}

/** blob 을 fileName 으로 내려받는다. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = baseName(fileName);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // 내려받기가 시작된 뒤에 주소를 풀어 준다.
  window.setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}
