import { useState, useEffect, useRef } from "react";
import { ChevronRight, Calendar, PartyPopper, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { cn } from "@/lib/utils";
import ImageViewer from "@/components/ImageViewer";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import MaskIcon from "@/components/app/community/MaskIcon";
import likeIcon from "@/assets/app/community/like.png";
import likeFilledIcon from "@/assets/app/community/like-yes.png";
import commentIcon from "@/assets/app/community/comment.png";
import menuIcon from "@/assets/app/common/menu.png";
import sendIcon from "@/assets/app/chat/send.png";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { fetchPostComments, toggleCommentLike, insertReplyComment, type PostCommentWithProfile } from "@/lib/postComments";

interface FeedPost {
  id: string;
  academy_id: string | null;
  type: 'notice' | 'admission' | 'seminar' | 'event' | 'academy-admission' | 'life-parenting' | 'free-talk';
  title: string;
  body: string | null;
  image_url: string | null;
  like_count: number;
  created_at: string;
  seminar_id?: string | null;
  author_id?: string | null;
  academy?: {
    id: string;
    name: string;
    profile_image: string | null;
  } | null;
  author?: {
    user_name: string | null;
  } | null;
  author_role_label?: string | null;
  is_liked?: boolean;
  comment_count?: number;
}

interface FeedPostDetailSheetProps {
  post: FeedPost | null;
  open?: boolean;
  onClose?: () => void;
  onLikeToggle: (postId: string, isLiked: boolean) => void;
  onAcademyClick: (academyId: string) => void;
  onSeminarClick?: (seminarId: string) => void;
  onDelete?: (postId: string) => void;
  onCommentCountChange?: (postId: string, commentCount: number) => void;
  onBack: () => void;
}

const typeLabels: Record<FeedPost["type"], string> = {
  notice: '학원 소식',
  admission: '입시 정보',
  seminar: '설명회',
  event: '이벤트',
  'academy-admission': '학원·입시정보',
  'life-parenting': '생활·육아',
  'free-talk': '자유수다',
};

const commentSortOptions = [
  { value: 'latest', label: '최신순' },
  { value: 'popular', label: '추천순' },
] as const;

const MENU_CONTENT_CLASS = "w-auto min-w-[88px] rounded-xl border-app-gray-100 bg-white p-0 py-1 shadow-none";
const MENU_ITEM_CLASS = "h-8 rounded-none px-3.5 text-body-md font-medium text-app-gray-800";
const DESTRUCTIVE_ACTION_CLASS = "bg-app-error-bg text-app-error";

const commentReportReasons = [
  "욕설 및 비하 표현",
  "광고 및 스팸",
  "허위 정보 유포",
  "개인정보 노출",
  "기타",
] as const;

const formatCommentTimestamp = (createdAt: string) => {
  const createdAtDate = new Date(createdAt);
  const diffMs = Date.now() - createdAtDate.getTime();
  const diffMinutes = Math.max(1, Math.floor(diffMs / (1000 * 60)));

  if (diffMinutes < 60) {
    return `${diffMinutes}분 전`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}시간 전`;
  }

  return format(createdAtDate, "M월 d일 HH:mm", { locale: ko });
};

const FeedPostDetailSheet = ({ 
  post, 
  open, 
  onClose, 
  onLikeToggle, 
  onAcademyClick,
  onSeminarClick,
  onDelete,
  onCommentCountChange,
  onBack,
}: FeedPostDetailSheetProps) => {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [isOwner, setIsOwner] = useState(false);
  const [canComment, setCanComment] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserName, setCurrentUserName] = useState("익명");
  const [currentUserImageUrl, setCurrentUserImageUrl] = useState<string | null>(null);
  const [currentUserRoleLabel, setCurrentUserRoleLabel] = useState<string | null>(null);
  const [comments, setComments] = useState<PostCommentWithProfile[]>([]);
  const [commentSortOrder, setCommentSortOrder] = useState<'latest' | 'popular'>('latest');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [editingSubmitting, setEditingSubmitting] = useState(false);
  const [commentDeleteDialogOpen, setCommentDeleteDialogOpen] = useState(false);
  const [commentDeleteId, setCommentDeleteId] = useState<string | null>(null);
  const [commentDeleting, setCommentDeleting] = useState(false);
  const [blockedUserIds, setBlockedUserIds] = useState<Set<string>>(new Set());
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportTargetComment, setReportTargetComment] = useState<PostCommentWithProfile | null>(null);
  const [selectedReportReason, setSelectedReportReason] = useState<(typeof commentReportReasons)[number]>("욕설 및 비하 표현");
  const [customReportReason, setCustomReportReason] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [blockTargetComment, setBlockTargetComment] = useState<PostCommentWithProfile | null>(null);
  const [blockSubmitting, setBlockSubmitting] = useState(false);
  const commentsSectionRef = useRef<HTMLDivElement | null>(null);
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const loadViewerState = async () => {
      if (!post) return;

      setIsOwner(false);
      setCanComment(false);
      setCurrentUserId(null);
      setCurrentUserName("익명");
      setCurrentUserImageUrl(null);
      setCurrentUserRoleLabel(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      setCurrentUserId(session.user.id);

      const [{ data: roleData }, { data: profileData }] = await Promise.all([
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("user_name, image_url")
          .eq("id", session.user.id)
          .maybeSingle(),
      ]);

      // parent/student은 항상 댓글 작성 가능, 학원 계정은 "해당 학원 글"에 한해 멤버면 가능
      let nextCanComment = roleData?.role === "parent" || roleData?.role === "student";
      const roleLabel = roleData?.role === "parent" ? "학부모" : roleData?.role === "student" ? "학생" : roleData?.role === "admin" ? "학원" : null;
      setCurrentUserRoleLabel(roleLabel);
      setCurrentUserName(profileData?.user_name?.trim() || "익명");
      setCurrentUserImageUrl(profileData?.image_url || null);
      const isSuperAdmin = roleData?.role === "super_admin";

      // 슈퍼관리자 또는 작성자는 게시글 관리(삭제) 권한을 갖는다.
      if (isSuperAdmin || post.author_id === session.user.id) {
        setIsOwner(true);
        setCanComment(nextCanComment);
        return;
      }

      // Academy post: allow manage actions (edit/delete) for members with manage_posts
      // and allow commenting for approved academy members (admin role only).
      if (post.academy_id) {
        const { data: member } = await supabase
          .from("academy_members")
          .select("role, status, permissions")
          .eq("academy_id", post.academy_id)
          .eq("user_id", session.user.id)
          .eq("status", "approved")
          .maybeSingle();

        const perms = (member as any)?.permissions as any;
        const canManagePosts = !!member && (member.role === "owner" || perms?.manage_posts === true);
        if (canManagePosts) {
          setIsOwner(true);
        }

        if (!nextCanComment && roleData?.role === "admin") {
          nextCanComment = !!member;
        }

        // Legacy fallback: academies.owner_id 기반 계정도 동일 권한 처리
        if (!member) {
          const { data: ownedAcademy } = await supabase
            .from("academies")
            .select("id")
            .eq("id", post.academy_id)
            .eq("owner_id", session.user.id)
            .maybeSingle();

          if (ownedAcademy) {
            setIsOwner(true);
            if (roleData?.role === "admin") {
              nextCanComment = true;
            }
          }
        }
      }

      setCanComment(nextCanComment);
    };

    loadViewerState();
  }, [post?.id, post?.author_id, post?.academy_id]);

  useEffect(() => {
    const loadBlockedUsers = async () => {
      if (!currentUserId) {
        setBlockedUserIds(new Set());
        return;
      }

      const { data, error } = await supabase
        .from("user_blocks")
        .select("blocked_user_id")
        .eq("blocker_id", currentUserId);

      if (error) {
        console.error("Error fetching blocked users:", error);
        return;
      }

      setBlockedUserIds(new Set((data || []).map((row) => row.blocked_user_id)));
    };

    loadBlockedUsers();
  }, [currentUserId]);

  useEffect(() => {
    const loadComments = async () => {
      if (!post) return;

      setCommentsLoading(true);
      try {
        const nextComments = await fetchPostComments(post.id, currentUserId);
        const visibleComments = nextComments.filter((comment) => !blockedUserIds.has(comment.user_id));
        setComments(visibleComments);
        onCommentCountChange?.(post.id, visibleComments.length);
      } catch (error) {
        console.error("Error fetching comments:", error);
        toast.error("댓글을 불러오지 못했습니다");
      } finally {
        setCommentsLoading(false);
      }
    };

    loadComments();
  }, [post?.id, currentUserId, blockedUserIds]);

  if (!post) return null;

  const typeLabel = typeLabels[post.type];

  // Parse image URLs - support both single URL string and JSON array
  const getImageUrls = (): string[] => {
    if (!post.image_url) return [];
    try {
      const parsed = JSON.parse(post.image_url);
      return Array.isArray(parsed) ? parsed : [post.image_url];
    } catch {
      return [post.image_url];
    }
  };

  const imageUrls = getImageUrls();

  const handleImageClick = (index: number) => {
    setViewerIndex(index);
    setViewerOpen(true);
  };

  const handleDelete = async () => {
    if (!post) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from("feed_posts")
        .delete()
        .eq("id", post.id);

      if (error) throw error;

      toast.success("게시글이 삭제되었습니다");
      setDeleteDialogOpen(false);
      onClose?.();
      onDelete?.(post.id);
    } catch (error) {
      console.error("Error deleting post:", error);
      toast.error("게시글 삭제에 실패했습니다");
    } finally {
      setDeleting(false);
    }
  };

  const isAcademyPost = !!post.academy_id && !!post.academy;
  const displayName = isAcademyPost
    ? (post.academy?.name || '학원')
    : (post.author?.user_name || '운영자');
  const profileImage = isAcademyPost ? post.academy?.profile_image : null;
  const authorLabel = isAcademyPost ? '학원' : (post.author_role_label || '운영자');

  const handleAcademyClick = () => {
    if (!isAcademyPost || !post.academy) return;
    onClose?.();
    onAcademyClick(post.academy.id);
  };

  const handleSeminarClick = () => {
    if (post.seminar_id && onSeminarClick) {
      onClose?.();
      onSeminarClick(post.seminar_id);
    }
  };

  const handleCommentButtonClick = () => {
    commentsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      commentInputRef.current?.focus();
    }, 250);
  };

  const handleCommentLikeToggle = async (comment: PostCommentWithProfile) => {
    if (!currentUserId) return;
    const isLiked = comment.is_liked ?? false;
    setComments((prev) =>
      prev.map((c) =>
        c.id === comment.id
          ? { ...c, is_liked: !isLiked, like_count: c.like_count + (isLiked ? -1 : 1) }
          : c
      )
    );
    try {
      const result = await toggleCommentLike(comment.id, currentUserId, isLiked);
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, like_count: result.like_count, is_liked: result.is_liked } : c))
      );
    } catch (error) {
      console.error("Error toggling comment like:", error);
      toast.error("좋아요 처리에 실패했습니다");
      setComments((prev) =>
        prev.map((c) =>
          c.id === comment.id ? { ...c, is_liked: isLiked, like_count: comment.like_count } : c
        )
      );
    }
  };

  const handleCommentSubmit = async () => {
    if (!post || !currentUserId || !commentText.trim() || !canComment) return;

    setSubmittingComment(true);
    try {
      const trimmedContent = commentText.trim();
      const { data, error } = await supabase
        .from("post_comments")
        .insert({
          post_id: post.id,
          user_id: currentUserId,
          content: trimmedContent,
        })
        .select("id, post_id, user_id, content, created_at")
        .single();

      if (error) throw error;

      const nextComment: PostCommentWithProfile = {
        ...data,
        like_count: 0,
        is_liked: false,
        parent_comment_id: null,
        profile: {
          image_url: currentUserImageUrl,
          user_name: currentUserName,
          role_label: currentUserRoleLabel,
        },
      };

      setComments((prev) => {
        const nextComments = [...prev, nextComment];
        onCommentCountChange?.(post.id, nextComments.length);
        return nextComments;
      });
      setCommentText("");
      toast.success("댓글이 등록되었습니다");
    } catch (error) {
      console.error("Error creating comment:", error);
      toast.error("댓글 등록에 실패했습니다");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReplySubmit = async (parentCommentId: string) => {
    if (!post || !currentUserId || !replyDraft.trim() || !canComment) return;
    setSubmittingReply(true);
    try {
      const newReply = await insertReplyComment(
        post.id,
        parentCommentId,
        currentUserId,
        replyDraft.trim(),
        {
          image_url: currentUserImageUrl,
          user_name: currentUserName,
          role_label: currentUserRoleLabel,
        }
      );
      setComments((prev) => {
        const next = [...prev, newReply];
        onCommentCountChange?.(post.id, next.length);
        return next;
      });
      setReplyDraft("");
      setReplyingToCommentId(null);
      toast.success("답글이 등록되었습니다");
    } catch (error) {
      console.error("Error creating reply:", error);
      toast.error("답글 등록에 실패했습니다");
    } finally {
      setSubmittingReply(false);
    }
  };

  const reloadComments = async () => {
    if (!post) return;
    try {
      const nextComments = await fetchPostComments(post.id, currentUserId);
      const visibleComments = nextComments.filter((comment) => !blockedUserIds.has(comment.user_id));
      setComments(visibleComments);
      onCommentCountChange?.(post.id, visibleComments.length);
    } catch (error) {
      console.error("Error reloading comments:", error);
      toast.error("댓글을 불러오지 못했습니다");
    }
  };

  const handleStartEditComment = (commentId: string, currentContent: string) => {
    setEditingCommentId(commentId);
    setEditDraft(currentContent);
  };

  const handleCancelEditComment = () => {
    setEditingCommentId(null);
    setEditDraft("");
  };

  const handleSaveEditComment = async (commentId: string) => {
    if (!post || !currentUserId) return;

    const trimmed = editDraft.trim();
    if (!trimmed) return;

    setEditingSubmitting(true);
    try {
      const { error } = await supabase
        .from("post_comments")
        .update({ content: trimmed })
        .eq("id", commentId)
        .eq("user_id", currentUserId);

      if (error) throw error;

      setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, content: trimmed } : c)));
      toast.success("댓글이 수정되었습니다");
      setEditingCommentId(null);
      setEditDraft("");
    } catch (error) {
      console.error("Error editing comment:", error);
      toast.error("댓글 수정에 실패했습니다");
    } finally {
      setEditingSubmitting(false);
    }
  };

  const handleRequestDeleteComment = (commentId: string) => {
    setCommentDeleteId(commentId);
    setCommentDeleteDialogOpen(true);
  };

  const handleConfirmDeleteComment = async () => {
    if (!post || !currentUserId || !commentDeleteId) return;

    const targetId = commentDeleteId;

    setCommentDeleting(true);
    try {
      const { error } = await supabase
        .from("post_comments")
        .delete()
        .eq("id", targetId)
        .eq("user_id", currentUserId);

      if (error) throw error;

      // DB 삭제 정책(예: RLS/캐스케이드)에 따라 실제로 사라진 댓글이 달라질 수 있어
      // 서버 상태를 다시 불러와 UI를 확정합니다.
      await reloadComments();

      if (editingCommentId === targetId) {
        setEditingCommentId(null);
        setEditDraft("");
      }

      toast.success("댓글이 삭제되었습니다");
      setCommentDeleteDialogOpen(false);
      setCommentDeleteId(null);
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast.error("댓글 삭제에 실패했습니다");
    } finally {
      setCommentDeleting(false);
    }
  };

  const handleOpenReportDialog = (comment: PostCommentWithProfile) => {
    setReportTargetComment(comment);
    setSelectedReportReason("욕설 및 비하 표현");
    setCustomReportReason("");
    setReportDialogOpen(true);
  };

  const handleSubmitReport = async () => {
    if (!currentUserId || !reportTargetComment) return;

    const isEtc = selectedReportReason === "기타";
    const detail = isEtc ? customReportReason.trim() : "";
    if (isEtc && !detail) {
      toast.error("기타 사유를 입력해주세요");
      return;
    }

    setReportSubmitting(true);
    try {
      const { error } = await supabase
        .from("comment_reports")
        .insert({
          reporter_id: currentUserId,
          comment_id: reportTargetComment.id,
          reason_type: selectedReportReason,
          reason_detail: detail || null,
        });

      if (error) throw error;

      toast.success("신고가 접수되었습니다");
      setReportDialogOpen(false);
      setReportTargetComment(null);
      setCustomReportReason("");
    } catch (error) {
      console.error("Error reporting comment:", error);
      toast.error("신고 접수에 실패했습니다");
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleOpenBlockConfirm = (comment: PostCommentWithProfile) => {
    setBlockTargetComment(comment);
    setBlockConfirmOpen(true);
  };

  const handleConfirmBlockUser = async () => {
    if (!currentUserId || !blockTargetComment) return;

    setBlockSubmitting(true);
    try {
      const targetUserId = blockTargetComment.user_id;
      const { error } = await supabase
        .from("user_blocks")
        .upsert(
          { blocker_id: currentUserId, blocked_user_id: targetUserId },
          { onConflict: "blocker_id,blocked_user_id", ignoreDuplicates: true }
        );

      if (error) throw error;

      setBlockedUserIds((prev) => {
        const next = new Set(prev);
        next.add(targetUserId);
        return next;
      });
      await reloadComments();

      toast.success("해당 사용자를 차단했습니다");
      setBlockConfirmOpen(false);
      setBlockTargetComment(null);
    } catch (error) {
      console.error("Error blocking user:", error);
      toast.error("사용자 차단에 실패했습니다");
    } finally {
      setBlockSubmitting(false);
    }
  };

  const roots = comments.filter((c) => !c.parent_comment_id);
  const repliesByParent = comments
    .filter((c) => c.parent_comment_id)
    .reduce<Record<string, PostCommentWithProfile[]>>((acc, c) => {
      const pid = c.parent_comment_id!;
      if (!acc[pid]) acc[pid] = [];
      acc[pid].push(c);
      return acc;
    }, {});

  const isReplying = replyingToCommentId !== null;
  const replyTargetName = isReplying
    ? comments.find((c) => c.id === replyingToCommentId)?.profile?.user_name?.trim() || "익명"
    : null;
  const inputValue = isReplying ? replyDraft : commentText;
  const inputSubmitting = isReplying ? submittingReply : submittingComment;

  const handleInputSubmit = () => {
    if (replyingToCommentId) {
      handleReplySubmit(replyingToCommentId);
      return;
    }
    handleCommentSubmit();
  };

  const handleCancelReply = () => {
    setReplyingToCommentId(null);
    setReplyDraft("");
  };

  const renderCommentBlock = (comment: PostCommentWithProfile, isReply: boolean) => {
    const commenterName = comment.profile?.user_name?.trim() || "익명";
    const commenterImageUrl = comment.profile?.image_url;
    const roleLabel = comment.profile?.role_label || "회원";
    const replies = repliesByParent[comment.id] ?? [];
    const isReplyingThis = replyingToCommentId === comment.id;
    const isAuthor = comment.user_id === currentUserId;
    const showActions = canComment;
    const isEditingThis = editingCommentId === comment.id;

    return (
      <div key={comment.id}>
        <div
          className={cn(
            "flex items-start gap-2.5 py-3 pr-5",
            isReply ? "pl-16" : "pl-5",
            isReplyingThis && "bg-app-coral-bg",
          )}
        >
          {commenterImageUrl ? (
            <img src={commenterImageUrl} alt={commenterName} className="h-[34px] w-[34px] shrink-0 rounded-full object-cover" />
          ) : (
            <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-app-gray-100 text-app-gray-400">
              <User className="h-5 w-5" fill="currentColor" strokeWidth={0} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-start">
              <div className="min-w-0 flex-1">
                <p className="truncate text-body-md font-semibold text-app-gray-900">{commenterName}</p>
                <p className="mt-0.5 whitespace-pre text-body-sm font-medium text-app-gray-500">
                  {roleLabel}{"  |  "}{formatCommentTimestamp(comment.created_at)}
                </p>
              </div>
              {showActions && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="-mr-2 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center"
                      aria-label="댓글 옵션 열기"
                    >
                      <MaskIcon src={menuIcon} size={16} className="bg-app-gray-500" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={4} className={MENU_CONTENT_CLASS}>
                    {isAuthor ? (
                      <>
                        <DropdownMenuItem
                          className={MENU_ITEM_CLASS}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEditComment(comment.id, comment.content);
                          }}
                        >
                          수정
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className={cn(MENU_ITEM_CLASS, "text-app-error focus:text-app-error")}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRequestDeleteComment(comment.id);
                          }}
                        >
                          삭제
                        </DropdownMenuItem>
                      </>
                    ) : (
                      <>
                        <DropdownMenuItem
                          className={MENU_ITEM_CLASS}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenReportDialog(comment);
                          }}
                        >
                          신고
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className={MENU_ITEM_CLASS}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenBlockConfirm(comment);
                          }}
                        >
                          차단
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            {isEditingThis ? (
              <div className="mt-2">
                <Textarea
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  rows={2}
                  maxLength={500}
                  className="resize-none text-body-md text-app-gray-900"
                  disabled={editingSubmitting}
                />
                <div className="mt-2 flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleSaveEditComment(comment.id)}
                    disabled={editingSubmitting || !editDraft.trim()}
                  >
                    저장
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCancelEditComment}
                    disabled={editingSubmitting}
                  >
                    취소
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-2 whitespace-pre-wrap break-words text-body-md leading-[1.45] text-app-gray-800">
                {comment.content}
              </p>
            )}
            <div className="mt-2.5 flex items-center gap-2.5 text-body-sm text-app-gray-500">
              <button
                type="button"
                onClick={() => handleCommentLikeToggle(comment)}
                className={cn("flex items-center gap-1", comment.is_liked && "text-[#FF7A66]")}
                aria-label={comment.is_liked ? "좋아요 취소" : "좋아요"}
              >
                {comment.is_liked ? (
                  <img src={likeFilledIcon} alt="" className="h-3.5 w-3.5" />
                ) : (
                  <MaskIcon src={likeIcon} size={14} className="bg-app-gray-500" />
                )}
                <span>{comment.like_count}</span>
              </button>
              {!isReply && canComment && !isEditingThis && (
                <button
                  type="button"
                  onClick={() => {
                    setReplyingToCommentId(comment.id);
                    commentInputRef.current?.focus();
                  }}
                  className="flex items-center gap-1"
                >
                  <MaskIcon src={commentIcon} size={12} className="bg-app-gray-500" />
                  답글
                </button>
              )}
            </div>
          </div>
        </div>
        {replies.length > 0 &&
          [...replies]
            .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
            .map((r) => renderCommentBlock(r, true))}
      </div>
    );
  };

  return (
      <div className="h-screen min-h-screen overflow-y-auto bg-app-shell">
        <AppHeader
          title="커뮤니티"
          onBack={onBack}
          trailing={
            isOwner ? (
              <button
                type="button"
                aria-label="게시글 메뉴"
                onClick={() => setDeleteDialogOpen(true)}
                className="flex h-10 w-10 items-center justify-center"
              >
                <MaskIcon src={menuIcon} size={24} className="bg-app-gray-800" />
              </button>
            ) : undefined
          }
        />
        <div className="mx-auto min-h-[calc(100vh-3.5rem)] w-full max-w-lg bg-white pb-[calc(7rem+env(safe-area-inset-bottom,0px))]">
          {/* 본문: 작성자 줄 · 배지 · 제목 · 내용 · 사진 · 액션 줄 */}
          <div className="px-5">
            <div
              className={cn("flex items-center gap-2.5 pt-5", isAcademyPost && "cursor-pointer")}
              onClick={handleAcademyClick}
              role={isAcademyPost ? 'button' : undefined}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-app-gray-200 text-app-gray-600">
                {profileImage ? (
                  <img src={profileImage} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-[22px] w-[22px]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-title-md font-semibold text-app-gray-900">{displayName}</p>
                  <AppTag tone={isAcademyPost ? "mint" : "gray"} className="shrink-0 px-1.5 text-caption-ss">
                    {authorLabel}
                  </AppTag>
                </div>
                <p className="mt-0.5 text-body-sm text-app-gray-500">
                  {formatCommentTimestamp(post.created_at)}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <AppTag className="px-2 py-[3px] text-caption-ss font-medium text-app-gray-800">
                {typeLabel}
              </AppTag>
            </div>
            <h1 className="mt-2 break-words text-title-lg font-semibold text-app-gray-900">
              {post.title}
            </h1>
            <div className="mt-4 whitespace-pre-wrap break-words text-body-md leading-[1.5] text-app-gray-800">
              {post.body || "내용이 없습니다."}
            </div>

            {imageUrls.length === 1 && (
              <img
                src={imageUrls[0]}
                alt={post.title}
                className="mt-4 h-[200px] w-full cursor-pointer rounded-xl bg-app-gray-100 object-cover"
                onClick={() => handleImageClick(0)}
              />
            )}
            {imageUrls.length > 1 && (
              <div className="mt-4 flex gap-2 overflow-x-auto scrollbar-hide">
                {imageUrls.map((url, index) => (
                  <img
                    key={index}
                    src={url}
                    alt={`${post.title} ${index + 1}`}
                    className="h-[118px] w-[118px] shrink-0 cursor-pointer rounded-xl bg-app-gray-100 object-cover"
                    onClick={() => handleImageClick(index)}
                  />
                ))}
              </div>
            )}

            {post.type === 'seminar' && onSeminarClick && post.seminar_id && (
              <Button size="lg" className="mt-5 w-full gap-2" onClick={handleSeminarClick}>
                <Calendar className="h-4 w-4" />
                설명회 신청하기
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
            {post.type === 'event' && isAcademyPost && (
              <Button size="lg" variant="secondary" className="mt-5 w-full gap-2" onClick={handleAcademyClick}>
                <PartyPopper className="h-4 w-4" />
                학원 이벤트 보기
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}

            {/* 액션 줄: 좋아요 · 댓글 수 */}
            <div className="mt-5 flex items-center gap-4 pb-4 text-body-md font-medium text-app-gray-800">
              <button
                type="button"
                aria-label={post.is_liked ? "좋아요 취소" : "좋아요"}
                onClick={() => onLikeToggle(post.id, post.is_liked || false)}
                className={cn("flex items-center gap-1", post.is_liked && "text-[#FF7A66]")}
              >
                {post.is_liked ? (
                  <img src={likeFilledIcon} alt="" className="h-[23px] w-[23px]" />
                ) : (
                  <MaskIcon src={likeIcon} size={23} className="bg-app-gray-800" />
                )}
                <span>{post.like_count}</span>
              </button>
              <button
                type="button"
                aria-label="댓글 쓰기"
                onClick={handleCommentButtonClick}
                className="flex items-center gap-1"
              >
                <MaskIcon src={commentIcon} size={20} className="bg-app-gray-800" />
                <span>{comments.length}</span>
              </button>
            </div>
          </div>

          {/* 댓글 */}
          <div ref={commentsSectionRef} className="border-t border-app-gray-100">
            <div className="px-5 pt-4">
              <h4 className="text-title-md font-semibold text-app-gray-600">댓글 {comments.length}</h4>
              <div className="mt-3 flex items-center gap-4">
                {commentSortOptions.map((option) => {
                  const selected = commentSortOrder === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setCommentSortOrder(option.value)}
                      className={cn(
                        "flex items-center gap-1.5 text-body-md",
                        selected ? "font-semibold text-app-gray-900" : "text-app-gray-400",
                      )}
                    >
                      <span className={cn("h-1 w-1 rounded-full", selected ? "bg-app-green2" : "bg-app-gray-400")} />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-2">
              {commentsLoading ? (
                <p className="px-5 py-6 text-body-md text-app-gray-400">댓글을 불러오는 중...</p>
              ) : comments.length === 0 ? (
                <p className="px-5 py-6 text-body-md text-app-gray-400">아직 댓글이 없어요.</p>
              ) : (
                [...roots]
                  .sort((a, b) => {
                    if (commentSortOrder === 'latest') {
                      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                    }
                    return (b.like_count ?? 0) - (a.like_count ?? 0);
                  })
                  .map((root) => renderCommentBlock(root, false))
              )}
            </div>
          </div>
        </div>

        {/* 하단 고정 댓글 입력 바 (답글 작성 중에는 대상 안내 줄이 위에 붙는다) */}
        <div className="fixed bottom-0 left-0 right-0 z-10 pb-[env(safe-area-inset-bottom,0px)]">
          <div className="mx-auto max-w-lg border-t border-app-gray-100 bg-white px-4 py-2.5">
            {isReplying && (
              <div className="mb-2 flex items-center justify-between text-body-sm text-app-gray-500">
                <span className="truncate">{replyTargetName}님에게 답글 작성 중</span>
                <button
                  type="button"
                  aria-label="답글 취소"
                  onClick={handleCancelReply}
                  className="flex shrink-0 items-center gap-0.5 pl-2"
                >
                  취소
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            <div className="flex items-end gap-1.5">
              <Textarea
                ref={commentInputRef}
                value={inputValue}
                onChange={(e) => {
                  if (!canComment) return;
                  if (isReplying) {
                    setReplyDraft(e.target.value);
                    return;
                  }
                  setCommentText(e.target.value);
                }}
                placeholder={
                  !canComment
                    ? "댓글 작성은 학부모/학생 계정에서 가능합니다."
                    : isReplying
                      ? "답글을 남겨보세요"
                      : "댓글을 남겨보세요"
                }
                rows={1}
                maxLength={500}
                disabled={!canComment}
                className="min-h-8 flex-1 resize-none rounded-[20px] border-0 bg-app-gray-100 px-2.5 py-1.5 text-body-md text-app-gray-900 placeholder:text-app-gray-500 disabled:opacity-100"
              />
              <button
                type="button"
                aria-label={isReplying ? "답글 등록" : "댓글 등록"}
                onClick={handleInputSubmit}
                disabled={!canComment || inputSubmitting || !inputValue.trim()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-gray-100 disabled:opacity-60"
              >
                <MaskIcon src={sendIcon} size={24} className="bg-app-gray-700" />
              </button>
            </div>
          </div>
        </div>
        <ImageViewer
          images={imageUrls}
          initialIndex={viewerIndex}
          open={viewerOpen}
          onClose={() => setViewerOpen(false)}
        />
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent className="max-w-sm">
            <AlertDialogHeader>
              <AlertDialogTitle>게시글 삭제</AlertDialogTitle>
              <AlertDialogDescription>
                이 게시글을 삭제하시겠습니까? 삭제된 게시글은 복구할 수 없습니다.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>취소</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={deleting}
                className={DESTRUCTIVE_ACTION_CLASS}
              >
                {deleting ? "삭제 중..." : "삭제"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={commentDeleteDialogOpen} onOpenChange={setCommentDeleteDialogOpen}>
          <AlertDialogContent className="max-w-sm">
            <AlertDialogHeader>
              <AlertDialogTitle>댓글 삭제</AlertDialogTitle>
              <AlertDialogDescription>
                이 댓글을 삭제하시겠습니까?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={commentDeleting}>취소</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmDeleteComment}
                disabled={commentDeleting}
                className={DESTRUCTIVE_ACTION_CLASS}
              >
                {commentDeleting ? "삭제 중..." : "삭제"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
          <DialogContent className="max-w-md w-[calc(100%-1rem)] p-0 gap-0 top-auto bottom-0 translate-y-0 sm:translate-y-0 rounded-t-[20px] rounded-b-none sm:rounded-t-[20px] sm:rounded-b-none border-0 bg-white [&>button]:hidden">
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-app-gray-300" />
            <div className="px-5 pb-5 pt-4">
              <DialogHeader className="text-left">
                <DialogTitle className="text-title-lg font-semibold text-app-gray-900">댓글 신고</DialogTitle>
                <DialogDescription className="text-body-md text-app-gray-600">신고 사유를 선택해주세요</DialogDescription>
              </DialogHeader>

              <div className="mt-4">
                {commentReportReasons.map((reason) => (
                  <label
                    key={reason}
                    className="flex cursor-pointer items-center gap-3 py-3.5"
                  >
                    <input
                      type="radio"
                      className="sr-only peer"
                      name="comment-report-reason"
                      value={reason}
                      checked={selectedReportReason === reason}
                      onChange={() => setSelectedReportReason(reason)}
                    />
                    <span className="h-5 w-5 rounded-full border border-app-gray-300 flex items-center justify-center transition-colors peer-checked:bg-app-green2 peer-checked:border-app-green2 peer-checked:[&>span]:opacity-100">
                      <span className="h-2 w-2 rounded-full bg-white opacity-0 transition-opacity" />
                    </span>
                    <span className="text-title-md font-medium text-app-gray-800">{reason}</span>
                  </label>
                ))}
              </div>

              {selectedReportReason === "기타" && (
                <Textarea
                  className="mt-2 min-h-28 resize-none text-body-md text-app-gray-900"
                  placeholder="신고 사유를 입력해주세요"
                  maxLength={300}
                  value={customReportReason}
                  onChange={(e) => setCustomReportReason(e.target.value)}
                />
              )}

              <div className="mt-5 flex gap-2">
                <Button
                  type="button"
                  size="lg"
                  className="flex-1 bg-app-gray-50 px-0 font-medium text-app-text hover:bg-app-gray-100"
                  onClick={() => setReportDialogOpen(false)}
                  disabled={reportSubmitting}
                >
                  취소
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="flex-1 px-0 font-medium"
                  onClick={handleSubmitReport}
                  disabled={reportSubmitting}
                >
                  {reportSubmitting ? "신고 중..." : "신고하기"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <AlertDialog open={blockConfirmOpen} onOpenChange={setBlockConfirmOpen}>
          <AlertDialogContent className="max-w-sm">
            <AlertDialogHeader>
              <AlertDialogTitle>사용자 차단</AlertDialogTitle>
              <AlertDialogDescription>
                {(blockTargetComment?.profile?.user_name?.trim() || "해당 사용자")}님을 차단하시겠습니까?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={blockSubmitting}>취소</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmBlockUser} disabled={blockSubmitting}>
                {blockSubmitting ? "차단 중..." : "차단"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
};

export default FeedPostDetailSheet;
