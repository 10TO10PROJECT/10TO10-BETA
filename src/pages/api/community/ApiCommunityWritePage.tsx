import { useEffect, useState } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import { createFreePost, createSchoolPost, fetchSubscribedSchools } from "@/lib/api/community";
import type { CommunitySchool } from "@/lib/api/communityModels";
import { uploadImages } from "@/lib/api/files";
import { logError } from "@/lib/errorLogger";
import { cn } from "@/lib/utils";
import ApiImageAttachStrip from "./ApiImageAttachStrip";
import OptionSelectSheet from "./OptionSelectSheet";
import { PageFrame } from "./parts";
import { communityKeys, useQueryClient } from "./queries";
import { useSchoolName } from "./useSchoolName";

const TITLE_MAX_LENGTH = 50;
const IMAGE_MAX_COUNT = 5;
const SCHOOL_ID_PARAM = "schoolId";

type BoardKind = "free" | "school";

const BOARD_TABS: { value: BoardKind; label: string }[] = [
  { value: "free", label: "자유게시판" },
  { value: "school", label: "학교별 게시판" },
];

interface SelectedSchool {
  id: number;
  name: string;
}

const FIELD_CLASS =
  "w-full rounded border border-app-gray-200 px-3.5 py-3.5 text-title-md text-app-gray-900 outline-none placeholder:text-body-md placeholder:text-app-gray-400 focus:border-app-gray-400";

function readInitialSchoolId(value: string | null): number | null {
  const schoolId = Number(value);
  return value !== null && Number.isInteger(schoolId) && schoolId > 0 ? schoolId : null;
}

interface BoardSelectorProps {
  value: BoardKind;
  disabled: boolean;
  onChange: (value: BoardKind) => void;
}

/** 자유게시판 / 학교별 게시판 전환 (흰 손잡이가 미끄러지는 세그먼트) */
const BoardSelector = ({ value, disabled, onChange }: BoardSelectorProps) => (
  <div className="relative flex h-11 rounded-[22px] bg-app-gray-50 p-[3px]">
    <span
      aria-hidden
      className={cn(
        "absolute bottom-[3px] top-[3px] w-[calc(50%-3px)] rounded-[20px] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)] transition-transform duration-200 ease-out",
        value === "school" && "translate-x-full",
      )}
    />
    {BOARD_TABS.map((tab) => (
      <button
        key={tab.value}
        type="button"
        aria-pressed={tab.value === value}
        disabled={disabled}
        onClick={() => onChange(tab.value)}
        className={cn(
          "relative flex-1 text-body-md",
          tab.value === value ? "font-semibold text-app-gray-900" : "font-medium text-app-gray-500",
        )}
      >
        {tab.label}
      </button>
    ))}
  </div>
);

/** 학부모 커뮤니티 게시글 작성 화면. `?schoolId=` 로 들어오면 그 학교 게시판이 선택된 상태로 시작한다. */
const ApiCommunityWritePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialSchoolId = readInitialSchoolId(searchParams.get(SCHOOL_ID_PARAM));
  const initialSchoolName = useSchoolName(initialSchoolId);

  const [board, setBoard] = useState<BoardKind>(initialSchoolId === null ? "free" : "school");
  const [school, setSchool] = useState<SelectedSchool | null>(null);
  const [schoolOptions, setSchoolOptions] = useState<CommunitySchool[] | null>(null);
  const [isLoadingSchools, setIsLoadingSchools] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [images, setImages] = useState<File[]>([]);

  // 진입할 때 정해진 학교의 이름을 알게 되면(새로고침 뒤 조회 포함) 선택해 둔다. 직접 고른 학교는 덮어쓰지 않는다.
  useEffect(() => {
    if (initialSchoolId === null || initialSchoolName === null) return;
    setSchool((current) => current ?? { id: initialSchoolId, name: initialSchoolName });
  }, [initialSchoolId, initialSchoolName]);

  const isSchoolBoard = board === "school";
  const canSubmit =
    !isSubmitting && (!isSchoolBoard || school !== null) && title.trim().length > 0 && content.trim().length > 0;

  /** 구독 중인 학교 중에서 게시할 학교를 고른다. */
  const pickSchool = async () => {
    setIsLoadingSchools(true);
    try {
      setSchoolOptions(await fetchSubscribedSchools());
    } catch (error) {
      logError("community.write.schools", error);
      toast(apiErrorMessage(error, "구독한 학교를 불러오지 못했어요."));
    } finally {
      setIsLoadingSchools(false);
    }
  };

  const submit = async () => {
    if (!canSubmit) return;
    const targetSchool = isSchoolBoard ? school : null;
    // 학교별 게시판인데 학교가 없으면 자유게시판으로 새지 않도록 막는다.
    if (isSchoolBoard && targetSchool === null) return;

    setIsSubmitting(true);
    try {
      const imageUrls = images.length === 0 ? [] : await uploadImages(images);
      const input = { title: title.trim(), content: content.trim(), isAnonymous, imageUrls };
      if (targetSchool) {
        await createSchoolPost(targetSchool.id, input);
        void queryClient.invalidateQueries({ queryKey: communityKeys.schoolPosts(targetSchool.id) });
      } else {
        await createFreePost(input);
        void queryClient.invalidateQueries({ queryKey: communityKeys.freePosts });
      }
      void queryClient.invalidateQueries({ queryKey: communityKeys.main });
      navigate(-1);
    } catch (error) {
      logError("community.write.submit", error);
      toast(apiErrorMessage(error, "게시글을 등록하지 못했어요. 다시 시도해주세요."));
      setIsSubmitting(false);
    }
  };

  return (
    <PageFrame>
      <header className="sticky top-0 z-40 flex h-14 items-center border-b border-app-gray-100 bg-white px-4">
        <button type="button" onClick={() => navigate(-1)} className="text-title-md font-medium text-app-gray-700">
          취소
        </button>
        <h1 className="flex-1 text-center text-title-md font-semibold text-app-gray-900">게시글 작성</h1>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => void submit()}
          className={cn("text-title-md font-medium", canSubmit ? "text-app-gray-900" : "text-app-gray-300")}
        >
          게시
        </button>
      </header>
      <div className="px-5 pb-6 pt-4">
        <BoardSelector value={board} disabled={isSubmitting} onChange={setBoard} />
        {isSchoolBoard && (
          <button
            type="button"
            disabled={isLoadingSchools || isSubmitting}
            onClick={() => void pickSchool()}
            className="mt-3 flex h-[52px] w-full items-center rounded border border-app-gray-200 px-3.5 text-left"
          >
            <span className={cn("flex-1 truncate text-title-md", school ? "text-app-gray-900" : "text-app-gray-400")}>
              {school?.name ?? "게시할 학교를 선택해 주세요"}
            </span>
            {isLoadingSchools ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin text-app-green2" />
            ) : (
              <ChevronDown className="h-[22px] w-[22px] text-app-gray-600" />
            )}
          </button>
        )}
        <div className="mt-3.5 flex justify-end">
          <button
            type="button"
            role="checkbox"
            aria-checked={isAnonymous}
            onClick={() => setIsAnonymous((value) => !value)}
            className={cn(
              "flex items-center gap-1 text-body-md font-medium",
              isAnonymous ? "text-app-gray-700" : "text-app-gray-400",
            )}
          >
            <Check className="h-[18px] w-[18px]" />
            익명
          </button>
        </div>
        <label className="mt-5 block">
          <span className="text-title-md font-semibold text-app-gray-900">제목</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={TITLE_MAX_LENGTH}
            placeholder="최대 50자"
            className={cn(FIELD_CLASS, "mt-2")}
          />
        </label>
        <label className="mt-5 block">
          <span className="text-title-md font-semibold text-app-gray-900">내용</span>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={8}
            placeholder={"학원 · 육아에 관한 이야기를 자유롭게 나눠 보세요.\n(욕설·개인정보·광고는 자동 차단됩니다)"}
            className={cn(FIELD_CLASS, "mt-2 max-h-[26rem] resize-none leading-[1.5] [field-sizing:content] min-h-[13.5rem]")}
          />
        </label>
        <p className="mt-5">
          <span className="text-body-md font-medium text-app-gray-700">이미지</span>
          <span className="whitespace-pre text-body-sm text-app-gray-400">{`  |  최대 ${IMAGE_MAX_COUNT}장`}</span>
        </p>
        <div className="mt-2.5">
          <ApiImageAttachStrip files={images} maxCount={IMAGE_MAX_COUNT} disabled={isSubmitting} onChange={setImages} />
        </div>
      </div>
      <OptionSelectSheet
        open={schoolOptions !== null && isSchoolBoard}
        title="학교 선택"
        options={schoolOptions ?? []}
        labelOf={(option) => option.name}
        keyOf={(option) => option.id}
        selectedKey={school?.id ?? null}
        emptyMessage={"구독한 학교가 없어요.\n커뮤니티 '내 학교 게시판'에서 학교를 추가해 주세요."}
        onSelect={(option) => {
          setSchool({ id: option.id, name: option.name });
          setSchoolOptions(null);
        }}
        onClose={() => setSchoolOptions(null)}
      />
    </PageFrame>
  );
};

export default ApiCommunityWritePage;
