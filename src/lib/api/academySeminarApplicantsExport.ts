// 앱 AcademySeminarRepository.exportApplications + models/academy_seminar_export.dart
//   GET /api/academy/seminars/{id}/applications/export   신청자 CSV (바이트)
// apiRequest 는 JSON 만 돌려주므로 이 요청만 fetch 로 직접 보낸다(앱도 retrofit 대신 dio 로 직접 받는다).
import { ApiError, apiRequest } from "./client";
import { API_ORIGIN } from "./config";
import { tokenStorage } from "./tokenStorage";

/** 설명회 신청자 CSV 내보내기 결과 */
export interface AcademySeminarExport {
  /** UTF-8 BOM 이 붙은 CSV */
  blob: Blob;
  /** 저장에 쓸 파일 이름(`.csv` 로 끝난다) */
  fileName: string;
}

const UTF8_BOM = [0xef, 0xbb, 0xbf] as const;
/** 확장자를 뺀 파일 이름의 최대 UTF-8 바이트 수(파일 시스템 255바이트 제한 대비) */
const MAX_STEM_BYTES = 200;
const TITLE_SUFFIX = "_신청자";
const CSV_EXTENSION = ".csv";
const CSV_MIME_TYPE = "text/csv;charset=utf-8";
const HTTP_UNAUTHORIZED = 401;
const LATIN1_MAX_CODE = 0xff;
const ASCII_LIMIT = 0x80;
const PERCENT_ESCAPE_LENGTH = 3;
const NETWORK_ERROR_MESSAGE = "네트워크 연결을 확인해주세요.";
const EXPORT_ERROR_MESSAGE = "신청자 목록을 내보내지 못했어요.";

/** 파일 이름에 쓸 수 없는 문자와 제어 문자 */
// eslint-disable-next-line no-control-regex
const FORBIDDEN_FILE_NAME_CHARS = /[/\\:*?"<>|\x00-\x1F\x7F]/g;
const ENCODED_FILE_NAME_PATTERN = /(?:^|;)\s*filename\*\s*=\s*([^']*)'[^']*'([^;]+)/i;
const PLAIN_FILE_NAME_PATTERN = /(?:^|;)\s*filename\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]*))/i;

const encoder = new TextEncoder();
const utf8ByteLength = (value: string): number => encoder.encode(value).length;

function decodeUtf8(bytes: readonly number[]): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes));
  } catch {
    return null;
  }
}

/** RFC 5987 값(`%XX` 인코딩)을 charset 에 맞춰 디코딩한다. 실패하면 null. */
function decodeExtValue(charset: string, value: string): string | null {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (value[i] === "%") {
      const hex = value.slice(i + 1, i + PERCENT_ESCAPE_LENGTH);
      if (!/^[0-9a-fA-F]{2}$/.test(hex)) return null;
      bytes.push(Number.parseInt(hex, 16));
      i += PERCENT_ESCAPE_LENGTH - 1;
    } else if (code < ASCII_LIMIT) {
      bytes.push(code);
    } else {
      return null;
    }
  }
  if (charset.toLowerCase() === "iso-8859-1") return String.fromCharCode(...bytes);
  return decodeUtf8(bytes);
}

/** 서버가 UTF-8 바이트를 그대로 넣어 Latin-1 로 읽힌 이름을 되돌린다. UTF-8 로 풀리지 않으면 원래 값을 쓴다. */
function latin1AsUtf8(value: string): string {
  const codes = Array.from(value, (char) => char.charCodeAt(0));
  // Latin-1 범위를 넘는 문자가 있으면 이미 디코딩된 이름이다.
  if (codes.some((code) => code > LATIN1_MAX_CODE)) return value;
  return decodeUtf8(codes) ?? value;
}

function fileNameFromHeader(header: string | null): string | null {
  if (header === null) return null;

  const encoded = ENCODED_FILE_NAME_PATTERN.exec(header);
  if (encoded) {
    const decoded = decodeExtValue(encoded[1].trim(), encoded[2].trim().replace(/"/g, ""));
    if (decoded !== null) return decoded;
  }

  const plain = PLAIN_FILE_NAME_PATTERN.exec(header);
  if (!plain) return null;
  const quoted: string | undefined = plain[1];
  const value = quoted !== undefined ? quoted.replace(/\\(.)/g, "$1") : (plain[2] ?? "").trim();
  return latin1AsUtf8(value);
}

const sanitize = (name: string): string => name.trim().replace(FORBIDDEN_FILE_NAME_CHARS, "_");

/** 문자 경계를 지키며 UTF-8 maxBytes 이하로 자른다. */
function truncateUtf8(value: string, maxBytes: number): string {
  if (utf8ByteLength(value) <= maxBytes) return value;
  let result = "";
  let used = 0;
  for (const char of value) {
    const size = utf8ByteLength(char);
    if (used + size > maxBytes) break;
    result += char;
    used += size;
  }
  return result.trim();
}

/**
 * 내보내기 파일 이름을 정한다.
 * `Content-Disposition` 의 `filename*`(RFC 5987) → `filename` 순으로 쓰고, 없거나 쓸 수 없으면 `{설명회 제목}_신청자.csv`.
 * 금지·제어 문자는 `_` 로 바꾸고, 확장자 앞부분은 200바이트(UTF-8)로 자르며 `.csv` 를 보장한다.
 */
export function academySeminarExportFileName(contentDisposition: string | null, seminarTitle: string): string {
  const fromHeader = fileNameFromHeader(contentDisposition);
  if (fromHeader !== null) {
    const trimmed = fromHeader.trim();
    const withoutExtension = trimmed.toLowerCase().endsWith(CSV_EXTENSION)
      ? trimmed.slice(0, -CSV_EXTENSION.length)
      : trimmed;
    const stem = truncateUtf8(sanitize(withoutExtension), MAX_STEM_BYTES);
    if (stem.length > 0 && !stem.startsWith(".")) return `${stem}${CSV_EXTENSION}`;
  }

  // 숨김 파일이 되지 않도록 앞의 점은 뗀다.
  const title = truncateUtf8(sanitize(seminarTitle), MAX_STEM_BYTES - utf8ByteLength(TITLE_SUFFIX))
    .replace(/^\.+/, "")
    .trim();
  return `${title.length === 0 ? "설명회" : title}${TITLE_SUFFIX}${CSV_EXTENSION}`;
}

/** UTF-8 BOM 이 없으면 앞에 붙인다(엑셀에서 한글 깨짐 방지). */
function withUtf8Bom(bytes: Uint8Array): Blob {
  const hasBom = bytes.length >= UTF8_BOM.length && UTF8_BOM.every((byte, index) => bytes[index] === byte);
  const parts: BlobPart[] = hasBom ? [bytes] : [Uint8Array.from(UTF8_BOM), bytes];
  return new Blob(parts, { type: CSV_MIME_TYPE });
}

async function requestExport(seminarId: number): Promise<Response> {
  const token = tokenStorage.accessToken;
  try {
    return await fetch(`${API_ORIGIN}/api/academy/seminars/${seminarId}/applications/export`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, null);
  }
}

/** 오류 본문(JSON)의 서버 메시지. message 는 문자열이거나 문자열 배열이다. */
async function errorMessageOf(response: Response): Promise<string> {
  const data: unknown = await response.json().catch(() => null);
  if (typeof data !== "object" || data === null || !("message" in data)) return EXPORT_ERROR_MESSAGE;
  const { message } = data as { message: unknown };
  if (typeof message === "string" && message.length > 0) return message;
  if (Array.isArray(message) && message.length > 0) return String(message[0]);
  return EXPORT_ERROR_MESSAGE;
}

/** 신청자 CSV. 파일 이름은 `Content-Disposition` → 제목 순으로 정하고 BOM 을 붙인다. */
export async function exportAcademySeminarApplications(
  seminarId: number,
  seminarTitle: string,
): Promise<AcademySeminarExport> {
  let response = await requestExport(seminarId);
  if (response.status === HTTP_UNAUTHORIZED) {
    // 토큰 갱신은 공통 클라이언트만 할 수 있어, 같은 설명회의 가벼운 조회를 한 번 거쳐 갱신시킨 뒤 다시 받는다.
    await apiRequest(`/api/academy/seminars/${seminarId}`);
    response = await requestExport(seminarId);
  }
  if (!response.ok) throw new ApiError(await errorMessageOf(response), response.status);

  const bytes = new Uint8Array(await response.arrayBuffer());
  return {
    blob: withUtf8Bom(bytes),
    fileName: academySeminarExportFileName(response.headers.get("content-disposition"), seminarTitle),
  };
}
