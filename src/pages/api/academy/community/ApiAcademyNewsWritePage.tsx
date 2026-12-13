// 앱 features/academy/presentation/community/academy_news_write_page.dart:
// 학원 소식 작성·수정 — 지점·분류·제목·내용·사진. `?postId=` 가 있으면 그 글을 수정한다.
import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ACADEMY_POST_TYPES,
  fetchAcademyPost,
  fetchAcademyPosts,
  type AcademyPost,
} from "@/lib/api/academyPosts";
import { apiErrorMessage } from "@/lib/api/client";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  ACADEMY_BORDERLESS_INPUT_CLASS,
  AcademyBranchDropdownList,
  AcademyBranchSelector,
  AcademyErrorRetryView,
  AcademyFieldBoxCompact,
  AcademyFilterChip,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  AcademySaveBar,
  AppColors,
  acaText,
} from "../shared";
import NewsImageAttachStrip from "./NewsImageAttachStrip";
import { academyPostKeys, getAcademyPostPreview } from "./queries";
import { NEWS_IMAGE_MAX_COUNT, NEWS_TITLE_MAX_LENGTH, useNewsWriteForm, type NewsWriteForm } from "./useNewsWriteForm";

/** 앱 SubPageAppBar: 툴바 56 + 구분선 1 */
const HEADER_HEIGHT_PX = 57;
const BRANCH_PLACEHOLDER = "지점을 선택해 주세요";
const CONTENT_HINT = "재원생, 학부모에게 전할 소식을 작성해 보세요.\n(욕설은 자동 차단됩니다)";
const LOAD_ERROR_MESSAGE = "소식을 불러오지 못했어요.";

const LABEL_STYLE = acaText(13, 500, AcademyPalette.textSub);

const Field = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <div className="flex flex-col items-stretch">
    <span className="mb-2" style={LABEL_STYLE}>
      {label}
    </span>
    {children}
  </div>
);

/** 지점 선택기. 드롭다운은 아래 입력란 위에 겹쳐 띄운다. */
const BranchField = ({ form }: { form: NewsWriteForm }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { branch, isEdit } = form;
  const canSwitch = branch.canSwitchBranch;
  // 작성인데 홈에 현재 지점이 없으면 직접 고를 때까지 안내 문구를 보인다.
  const selectedLabel =
    !isEdit && branch.branchId === null && canSwitch ? BRANCH_PLACEHOLDER : branch.selectedBranchLabel;

  return (
    <div className="relative mb-5">
      <AcademyBranchSelector
        label={selectedLabel}
        canSwitch={canSwitch}
        isOpen={isOpen}
        onTap={() => setIsOpen(canSwitch && !isOpen)}
      />
      {isOpen && canSwitch && (
        <div className="absolute inset-x-0 top-[55px] z-20">
          <AcademyBranchDropdownList
            branches={branch.branchLabels}
            selected={selectedLabel}
            onSelect={(label) => {
              branch.selectBranchLabel(label);
              setIsOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
};

const ImageField = ({ form }: { form: NewsWriteForm }) => (
  <Field
    label={
      <>
        사진
        <span className="whitespace-pre" style={acaText(12, 400, AcademyPalette.textMuted)}>
          {`  |  최대 ${NEWS_IMAGE_MAX_COUNT}장`}
        </span>
      </>
    }
  >
    {form.canEditImages ? (
      <NewsImageAttachStrip
        keptUrls={form.keptImageUrls}
        newFiles={form.newImages}
        maxCount={NEWS_IMAGE_MAX_COUNT}
        onAdd={form.addImages}
        onRemove={form.removeImage}
      />
    ) : (
      <span style={acaText(13, 400, AcademyPalette.textMuted)}>
        기존 사진 정보를 불러오지 못해 사진은 수정할 수 없어요.
      </span>
    )}
  </Field>
);

const NewsWriteFormView = ({ initial }: { initial: AcademyPost | null }) => {
  const navigate = useNavigate();
  const form = useNewsWriteForm(initial);
  const { branch, isEdit, isSaving } = form;
  const showBranch = branch.home !== null && branch.home.branches.length > 0;

  const handleSave = async () => {
    if (await form.save()) navigate(-1);
  };

  return (
    <AcademyPageFrame>
      {/* 저장 중에는 뒤로가기와 입력을 막는다. */}
      <AcademyPageHeader title={isEdit ? "게시글 수정" : "게시글 작성"} height={HEADER_HEIGHT_PX} backEnabled={!isSaving} />
      <fieldset disabled={isSaving} className="m-0 min-w-0 border-0 px-5 pb-6 pt-5">
        {showBranch && <BranchField form={form} />}
        <div className="flex flex-col gap-5">
          <Field label="분류">
            <div className="flex gap-2">
              {ACADEMY_POST_TYPES.map((option) => (
                <AcademyFilterChip
                  key={option.apiValue}
                  label={option.label}
                  isSelected={form.type === option.apiValue}
                  onTap={() => form.selectType(option.apiValue)}
                />
              ))}
            </div>
          </Field>
          <Field label="제목">
            <AcademyFieldBoxCompact borderColor={AppColors.gray100}>
              <input
                type="text"
                aria-label="제목"
                value={form.title}
                onChange={(event) => form.setTitle(event.target.value)}
                maxLength={NEWS_TITLE_MAX_LENGTH}
                placeholder={`최대 ${NEWS_TITLE_MAX_LENGTH}자`}
                className={ACADEMY_BORDERLESS_INPUT_CLASS}
                style={acaText(14, 400, AcademyPalette.text)}
              />
            </AcademyFieldBoxCompact>
          </Field>
          <Field label="내용">
            <div className="box-border h-60 w-full rounded border border-app-gray-100 bg-white p-3">
              <textarea
                aria-label="내용"
                value={form.content}
                onChange={(event) => form.setContent(event.target.value)}
                placeholder={CONTENT_HINT}
                className={`${ACADEMY_BORDERLESS_INPUT_CLASS} h-full resize-none`}
                style={acaText(14, 400, AcademyPalette.text, { height: 1.5 })}
              />
            </div>
          </Field>
          <ImageField form={form} />
        </div>
      </fieldset>
      <AcademySaveBar label={isEdit ? "수정하기" : "추가하기"} enabled={form.canSave} onTap={() => void handleSave()} />
    </AcademyPageFrame>
  );
};

/** 수정할 글을 목록에서 찾고, 없으면 단건으로 읽는다(상세를 거치지 않고 주소로 바로 들어온 경우). */
async function fetchEditTarget(postId: number): Promise<AcademyPost> {
  const posts = await fetchAcademyPosts();
  return posts.find((post) => post.id === postId) ?? fetchAcademyPost(postId);
}

const NewsEditLoader = ({ postId }: { postId: number }) => {
  const queryClient = useQueryClient();
  // 상세 화면이 넘겨 준 글이 있으면 그대로 쓴다.
  const [handedOver] = useState(() => getAcademyPostPreview(queryClient, postId));
  const targetQuery = useQuery({
    queryKey: [...academyPostKeys.preview(postId), "edit-target"],
    queryFn: () => fetchEditTarget(postId),
    enabled: handedOver === null && Number.isFinite(postId),
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  const initial = handedOver ?? targetQuery.data ?? null;
  if (initial !== null) return <NewsWriteFormView initial={initial} />;

  const isFailed = !Number.isFinite(postId) || (targetQuery.isError && !targetQuery.isFetching);
  return (
    <AcademyPageFrame>
      <AcademyPageHeader title="게시글 수정" height={HEADER_HEIGHT_PX} />
      {isFailed ? (
        <AcademyErrorRetryView
          message={apiErrorMessage(targetQuery.error, LOAD_ERROR_MESSAGE)}
          onRetry={Number.isFinite(postId) ? () => void targetQuery.refetch() : undefined}
        />
      ) : (
        <AcademyLoadingView />
      )}
    </AcademyPageFrame>
  );
};

const ApiAcademyNewsWritePage = () => {
  const [searchParams] = useSearchParams();
  const postIdParam = searchParams.get("postId");
  if (postIdParam === null) return <NewsWriteFormView initial={null} />;
  return <NewsEditLoader postId={Number(postIdParam)} />;
};

export default ApiAcademyNewsWritePage;
