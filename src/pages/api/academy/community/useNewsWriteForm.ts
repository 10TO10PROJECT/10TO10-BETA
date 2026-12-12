// 소식 작성·수정 폼 상태와 저장 (앱 _AcademyNewsWritePageState).
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  DEFAULT_ACADEMY_POST_TYPE,
  createAcademyPost,
  updateAcademyPost,
  type AcademyPost,
  type AcademyPostType,
} from "@/lib/api/academyPosts";
import { apiErrorMessage } from "@/lib/api/client";
import { uploadImage } from "@/lib/api/files";
import { useAcademyBranchSelection, type AcademyBranchSelection } from "../shared";
import { invalidateAcademyPosts, setAcademyPostPreview } from "./queries";

/** 첨부 최대 장수. 서버 명세 없음 — 학부모 글쓰기와 같은 값. */
export const NEWS_IMAGE_MAX_COUNT = 5;
export const NEWS_TITLE_MAX_LENGTH = 50;

const SAVE_ERROR_MESSAGE = "저장하지 못했어요. 잠시 후 다시 시도해 주세요.";

function isSameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

interface SavedDraft {
  title: string;
  content: string;
  type: AcademyPostType;
  imageUrls: readonly string[];
  branchId: number | null;
}

/**
 * 화면 사이에 넘길 글. 응답 스키마가 명세에 없어, 응답에 빠진 값은 화면에서 정한 값으로 채운다.
 * 수정이면 고정 여부와 좋아요·댓글·조회수는 열려 있던 상세의 값을 유지한다.
 */
function mergeSaved(saved: AcademyPost, draft: SavedDraft, initial: AcademyPost | null): AcademyPost {
  return {
    id: saved.id,
    title: saved.title === "" ? draft.title : saved.title,
    content: saved.content === "" ? draft.content : saved.content,
    isPinned: initial?.isPinned ?? saved.isPinned,
    type: saved.type ?? draft.type,
    imageUrls: saved.hasImageUrls ? saved.imageUrls : [...draft.imageUrls],
    hasImageUrls: true,
    branchId: saved.branchId ?? draft.branchId,
    createdAt: saved.createdAt ?? initial?.createdAt ?? null,
    updatedAt: saved.updatedAt ?? initial?.updatedAt ?? null,
    likeCount: initial?.likeCount ?? null,
    commentCount: initial?.commentCount ?? null,
    viewCount: initial?.viewCount ?? null,
    isLiked: initial?.isLiked ?? null,
    comments: null,
  };
}

export interface NewsWriteForm {
  isEdit: boolean;
  branch: AcademyBranchSelection;
  title: string;
  setTitle: (title: string) => void;
  content: string;
  setContent: (content: string) => void;
  type: AcademyPostType;
  selectType: (type: AcademyPostType) => void;
  keptImageUrls: readonly string[];
  newImages: readonly File[];
  /** 수정할 글의 응답에 사진 목록이 없었으면 사진을 고칠 수 없다(모른 채 보내면 서버의 사진이 지워질 수 있다). */
  canEditImages: boolean;
  addImages: (files: File[]) => void;
  removeImage: (index: number) => void;
  isSaving: boolean;
  canSave: boolean;
  /** 저장했거나 바뀐 것이 없어 닫아도 되면 true */
  save: () => Promise<boolean>;
}

export function useNewsWriteForm(initial: AcademyPost | null): NewsWriteForm {
  const queryClient = useQueryClient();
  const isEdit = initial !== null;
  // 수정은 기존 지점을 유지하고, 사용자가 고를 때만 바꾼다.
  const branch = useAcademyBranchSelection({ initialBranchId: initial?.branchId ?? null, sync: !isEdit });
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  // 수정이면 기존 분류(없으면 서버 기본값인 공지)
  const [type, setType] = useState<AcademyPostType>(initial?.type ?? DEFAULT_ACADEMY_POST_TYPE);
  const [isTypeTouched, setIsTypeTouched] = useState(false);
  const [keptImageUrls, setKeptImageUrls] = useState<readonly string[]>(initial?.imageUrls ?? []);
  const [newImages, setNewImages] = useState<readonly File[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  // 이미 올린 새 이미지의 URL. 저장을 다시 시도할 때 또 올리지 않는다.
  const uploadedUrlsRef = useRef(new WeakMap<File, string>());

  const { branchId } = branch;
  // 작성할 지점이 정해졌는지. 고를 지점이 여럿이면 하나를 골라야 하고, 지점을 모르면 지점 없이 작성한다.
  const isBranchSettled = isEdit || (branch.branchReady && (!branch.canSwitchBranch || branchId !== null));
  const canSave = !isSaving && isBranchSettled && title.trim() !== "" && content.trim() !== "";

  const removeImage = (index: number) => {
    if (index < keptImageUrls.length) {
      setKeptImageUrls(keptImageUrls.filter((_, i) => i !== index));
      return;
    }
    const fileIndex = index - keptImageUrls.length;
    setNewImages(newImages.filter((_, i) => i !== fileIndex));
  };

  /** 새로 고른 이미지를 순서대로 올리고 URL 을 돌려준다. 이미 올린 것은 건너뛴다. */
  const uploadNewImages = async (): Promise<string[]> => {
    const urls: string[] = [];
    for (const file of newImages) {
      const url = uploadedUrlsRef.current.get(file) ?? (await uploadImage(file));
      uploadedUrlsRef.current.set(file, url);
      urls.push(url);
    }
    return urls;
  };

  /** 새 글이면 작성(POST)한다. */
  const createPost = async (draft: Omit<SavedDraft, "imageUrls">): Promise<void> => {
    const imageUrls = await uploadNewImages();
    await createAcademyPost({ ...draft, imageUrls });
  };

  /** 수정이면 바뀐 필드만 보낸다(PATCH). 바뀐 것이 없으면 보내지 않고 false 를 돌려준다. */
  const updatePost = async (target: AcademyPost, draft: Omit<SavedDraft, "imageUrls">): Promise<boolean> => {
    const isTitleChanged = draft.title !== target.title.trim();
    const isContentChanged = draft.content !== target.content.trim();
    // 기존 분류를 읽지 못했으면(null) 화면엔 공지로 보이므로, 칩을 누르기 전까지는
    // 바뀐 것으로 보지 않고 보내지도 않는다(모르는 분류를 공지로 덮어쓰지 않게).
    const isTypeChanged = type !== target.type && (target.type !== null || isTypeTouched);
    const isImagesChanged = newImages.length > 0 || !isSameList(keptImageUrls, target.imageUrls);
    const isBranchChanged = branchId !== target.branchId;
    if (!isTitleChanged && !isContentChanged && !isTypeChanged && !isImagesChanged && !isBranchChanged) return false;

    const imageUrls = isImagesChanged ? [...keptImageUrls, ...(await uploadNewImages())] : target.imageUrls;
    const saved = await updateAcademyPost(target.id, {
      title: isTitleChanged ? draft.title : undefined,
      content: isContentChanged ? draft.content : undefined,
      type: isTypeChanged ? type : undefined,
      imageUrls: isImagesChanged ? imageUrls : undefined,
      branchId: isBranchChanged ? branchId : undefined,
    });
    // 돌아갈 상세 화면이 수정한 글을 바로 보여 줄 수 있게 넘긴다.
    setAcademyPostPreview(queryClient, mergeSaved(saved, { ...draft, imageUrls }, target));
    return true;
  };

  const save = async (): Promise<boolean> => {
    if (!canSave) return false;
    const draft = { title: title.trim(), content: content.trim(), type, branchId };
    setIsSaving(true);
    try {
      const isChanged = initial === null ? (await createPost(draft), true) : await updatePost(initial, draft);
      if (isChanged) void invalidateAcademyPosts(queryClient);
      return true;
    } catch (error: unknown) {
      setIsSaving(false);
      toast(apiErrorMessage(error, SAVE_ERROR_MESSAGE));
      return false;
    }
  };

  return {
    isEdit,
    branch,
    title,
    setTitle,
    content,
    setContent,
    type,
    selectType: (next) => {
      setType(next);
      setIsTypeTouched(true);
    },
    keptImageUrls,
    newImages,
    canEditImages: initial?.hasImageUrls ?? true,
    addImages: (files) => setNewImages([...newImages, ...files]),
    removeImage,
    isSaving,
    canSave,
    save,
  };
}
