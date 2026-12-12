// 이미지 업로드. 앱의 FileUploadRepository 와 같은 절차다.
//   1) POST /api/files/upload { filename, contentType } → { uploadUrl, fileUrl }
//   2) uploadUrl 로 파일 바이트를 PUT (저장소로 직접 올린다. 토큰을 붙이지 않는다)
//   3) fileUrl 을 글·메시지 등에 저장한다
import { z } from "zod";
import { ApiError, apiRequest } from "./client";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp", "heic", "heif"];

const uploadTicketSchema = z
  .object({
    uploadUrl: z.string().min(1),
    fileUrl: z.string().nullish(),
    url: z.string().nullish(),
    imageUrl: z.string().nullish(),
  })
  .passthrough();

function imageContentType(file: File): string {
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    throw new ApiError("JPG, PNG, GIF, WEBP 형식의 이미지만 업로드할 수 있어요.", 400);
  }
  return extension === "jpg" || extension === "jpeg" ? "image/jpeg" : `image/${extension}`;
}

/** 이미지 한 장을 올리고 저장할 주소를 돌려준다. */
export async function uploadImage(file: File): Promise<string> {
  const contentType = imageContentType(file);
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ApiError("이미지는 5MB 이하만 업로드할 수 있어요.", 400);
  }

  const ticket = uploadTicketSchema.safeParse(
    await apiRequest("/api/files/upload", {
      method: "POST",
      body: { filename: file.name || "image.jpg", contentType },
    }),
  );
  const fileUrl = ticket.success ? (ticket.data.fileUrl ?? ticket.data.url ?? ticket.data.imageUrl) : null;
  if (!ticket.success || !fileUrl) {
    throw new ApiError("업로드 응답을 해석하지 못했어요.", 500);
  }

  let response: Response;
  try {
    response = await fetch(ticket.data.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
    });
  } catch {
    throw new ApiError("이미지를 업로드하지 못했어요. 잠시 후 다시 시도해주세요.", null);
  }
  if (!response.ok) {
    throw new ApiError("이미지를 업로드하지 못했어요. 잠시 후 다시 시도해주세요.", response.status);
  }
  return fileUrl;
}

/** 여러 장을 순서대로 올린다. */
export async function uploadImages(files: File[]): Promise<string[]> {
  const urls: string[] = [];
  for (const file of files) {
    urls.push(await uploadImage(file));
  }
  return urls;
}
