import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import { createInquiry } from "@/lib/api/support";
import { MySubPage, myKeys } from "./parts";

const CONTENT_MIN_ROWS = 10;
const FIELD_CLASS =
  "w-full rounded border border-app-gray-100 bg-white px-3 text-app-gray-900 outline-none placeholder:text-body-md placeholder:text-app-gray-300 disabled:opacity-60";

/** 앱 InquiryPage: 문의하기 (제목·내용 입력 후 제출) */
const ApiInquiryPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const title = subject.trim();
    const body = content.trim();
    if (title === "") {
      toast("제목을 입력해주세요.");
      return;
    }
    if (body === "") {
      toast("내용을 입력해주세요.");
      return;
    }

    setSubmitting(true);
    try {
      await createInquiry(title, body);
      await queryClient.invalidateQueries({ queryKey: myKeys.inquiries });
      navigate(-1);
    } catch (error) {
      toast(apiErrorMessage(error, "문의를 등록하지 못했어요. 다시 시도해주세요."));
    } finally {
      setSubmitting(false);
    }
  };

  // 전송 중에는 뒤로가기를 막는다.
  const handleBack = () => {
    if (!submitting) navigate(-1);
  };

  return (
    <MySubPage title="문의하기" onBack={handleBack}>
      <div className="flex-1 px-5 py-6">
        <label htmlFor="inquiry-subject" className="text-title-md text-app-gray-900">
          제목
        </label>
        <input
          id="inquiry-subject"
          value={subject}
          disabled={submitting}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="문의 내용의 제목을 입력해주세요"
          className={`${FIELD_CLASS} mt-2 block h-11 text-body-md`}
        />
        <label htmlFor="inquiry-content" className="mt-5 block text-title-md text-app-gray-900">
          내용
        </label>
        <textarea
          id="inquiry-content"
          value={content}
          rows={CONTENT_MIN_ROWS}
          disabled={submitting}
          onChange={(event) => setContent(event.target.value)}
          placeholder="문의하고 싶은 내용을 작성해주세요"
          className={`${FIELD_CLASS} mt-2 block resize-none py-3 text-title-md`}
        />
      </div>
      <div className="px-5 pb-6 pt-4">
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit()}
          className="flex h-12 w-full items-center justify-center rounded-md bg-app-green2 text-title-md font-semibold text-white shadow-sm disabled:bg-app-gray-100"
        >
          {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : "문의하기"}
        </button>
      </div>
    </MySubPage>
  );
};

export default ApiInquiryPage;
