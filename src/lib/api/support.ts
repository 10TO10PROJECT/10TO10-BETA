// 앱 ParentSupportApi (`/api/parent/support/*`) 와 같은 호출.
import { z } from "zod";
import { apiRequest } from "./client";
import { objectList, optionalText, text } from "./myModels";

const faqSchema = z.object({ id: z.number(), question: text, answer: text });
export type ParentFaq = z.infer<typeof faqSchema>;

const inquirySchema = z.object({
  id: z.number(),
  title: text,
  content: optionalText,
  answer: optionalText,
  /** `PENDING` | `ANSWERED` */
  status: z.string().catch("PENDING"),
  createdAt: optionalText,
});
export type ParentInquiry = z.infer<typeof inquirySchema>;

export function isInquiryAnswered(inquiry: ParentInquiry): boolean {
  return inquiry.status.toUpperCase() === "ANSWERED";
}

export async function fetchFaqs(): Promise<ParentFaq[]> {
  const data = await apiRequest("/api/parent/support/faqs");
  return z.object({ faqs: objectList(faqSchema) }).parse(data).faqs;
}

export async function fetchInquiries(): Promise<ParentInquiry[]> {
  const data = await apiRequest("/api/parent/support/inquiries");
  return z.object({ inquiries: objectList(inquirySchema) }).parse(data).inquiries;
}

export async function createInquiry(title: string, content: string): Promise<void> {
  await apiRequest("/api/parent/support/inquiries", { method: "POST", body: { title, content } });
}
