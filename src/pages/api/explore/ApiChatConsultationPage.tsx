// 학원 상세 → 채팅 상담 (상담할 선생님 선택). 앱 chat_consultation_page.dart.
import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Headset, User } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import { getChatRooms, type ChatRoomRouteState } from "@/lib/api/chat";
import { apiErrorMessage } from "@/lib/api/client";
import {
  createGeneralInquiry,
  createTeacherInquiry,
  exploreKeys,
  getAcademyProfile,
  getInquiryTeachers,
  type InquiryTeacher,
} from "@/lib/api/explore";
import { logError } from "@/lib/errorLogger";
import { cn } from "@/lib/utils";
import { APP_QUERY_OPTIONS, ErrorRetryView, LoadingView, NetworkImage } from "./common";
import { chatRoomPath, parseRouteId, readAcademyRouteState } from "./routes";

/** 고른 상담 대상. 일반 상담이거나 선생님 한 명이다. */
type Selection = { kind: "general" } | { kind: "teacher"; teacherId: number } | null;

/**
 * 문의 시작 응답에서 방 id 를 못 읽으면(이미 있던 방 등) 채팅방 목록에서
 * 이 학원(선생님 상담이면 그 선생님) 방을 찾는다. 목록은 최신 메시지 순이다.
 */
async function findRoomId(academyName: string, teacherName: string): Promise<number | null> {
  try {
    const rooms = (await getChatRooms()).filter((room) => room.organizationName === academyName);
    const match = teacherName === "" ? rooms[0] : rooms.find((room) => room.staffName === teacherName);
    return match?.id ?? null;
  } catch (error) {
    logError("ApiChatConsultationPage.findRoomId", error);
    return null;
  }
}

interface SelectableCardProps {
  selected: boolean;
  onClick: () => void;
  avatar: ReactNode;
  children: ReactNode;
}

/** 상담 대상 선택 카드. 선택되면 민트 배경 · green2 테두리가 된다. */
const SelectableCard = ({ selected, onClick, avatar, children }: SelectableCardProps) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      "flex w-full items-center rounded-xl border p-3 text-left",
      selected ? "border-app-green2 bg-app-mint" : "border-app-gray-100 bg-white",
    )}
  >
    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-app-gray-100">
      {avatar}
    </span>
    <span className="ml-3 min-w-0 flex-1">{children}</span>
  </button>
);

const CARD_NAME_CLASS = "text-title-md font-semibold text-app-gray-900";
const ROLE_TAG_CLASS = "ml-1.5 shrink-0 px-1.5 text-caption-ss text-app-gray-800";
const AVATAR_ICON_CLASS = "h-6 w-6 text-app-gray-400";

const CardDescription = ({ children }: { children: ReactNode }) => (
  <span className="mt-1 line-clamp-2 text-body-sm text-app-gray-800">{children}</span>
);

const GeneralInquiryCard = ({ selected, onClick }: { selected: boolean; onClick: () => void }) => (
  <SelectableCard selected={selected} onClick={onClick} avatar={<Headset className={AVATAR_ICON_CLASS} />}>
    <span className="flex items-center">
      <span className={CARD_NAME_CLASS}>일반 상담</span>
      <AppTag className={cn(ROLE_TAG_CLASS, "bg-app-blue-bg")}>상담 실장</AppTag>
    </span>
    <CardDescription>학원 운영에 대한 일반 문의 시 선택해주세요</CardDescription>
  </SelectableCard>
);

interface TeacherCardProps {
  teacher: InquiryTeacher;
  selected: boolean;
  onClick: () => void;
}

const TeacherCard = ({ teacher, selected, onClick }: TeacherCardProps) => (
  <SelectableCard
    selected={selected}
    onClick={onClick}
    avatar={<NetworkImage url={teacher.profileImageUrl || null} placeholder={<User className={AVATAR_ICON_CLASS} />} />}
  >
    <span className="flex items-center">
      <span className={cn(CARD_NAME_CLASS, "truncate")}>{teacher.name}</span>
      {teacher.roleLabel && <AppTag className={ROLE_TAG_CLASS}>{teacher.roleLabel}</AppTag>}
    </span>
    {teacher.description && <CardDescription>{teacher.description}</CardDescription>}
  </SelectableCard>
);

const ChatConsultation = ({ academyId }: { academyId: number }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const passedName = readAcademyRouteState(useLocation().state).academyName;
  const [selection, setSelection] = useState<Selection>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const teachersQuery = useQuery({
    queryKey: exploreKeys.inquiryTeachers(academyId),
    queryFn: () => getInquiryTeachers(academyId),
    ...APP_QUERY_OPTIONS,
  });
  const teachers = teachersQuery.data ?? [];

  /** 학원 이름. 새로고침 등으로 넘겨받은 값이 없으면 프로필에서 다시 읽는다. */
  const resolveAcademyName = async (): Promise<string> => {
    if (passedName !== "") return passedName;
    const profile = await queryClient.fetchQuery({
      queryKey: exploreKeys.profile(academyId),
      queryFn: () => getAcademyProfile(academyId),
    });
    return profile.name;
  };

  const startConsultation = async () => {
    if (!selection) return;
    setIsSubmitting(true);
    try {
      const teacherName =
        selection.kind === "teacher" ? (teachers.find((teacher) => teacher.id === selection.teacherId)?.name ?? "") : "";
      const createdRoomId =
        selection.kind === "general"
          ? await createGeneralInquiry(academyId)
          : await createTeacherInquiry(selection.teacherId);
      const academyName = await resolveAcademyName();
      const roomId = createdRoomId ?? (await findRoomId(academyName, teacherName));
      if (roomId === null) {
        navigate(-1);
        return;
      }
      // 만든 채팅방으로 바로 들어간다. 뒤로 가면 학원 상세로 돌아간다.
      const state: ChatRoomRouteState = { academyName, instructorName: teacherName };
      navigate(chatRoomPath(roomId), { replace: true, state });
    } catch (error) {
      toast(apiErrorMessage(error, "상담을 시작하지 못했어요. 다시 시도해주세요."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex h-dvh max-w-lg flex-col bg-white">
        <AppHeader title="채팅 상담" className="shrink-0" />
        <div className="min-h-0 flex-1 overflow-y-auto">
          {teachersQuery.isPending && <LoadingView />}
          {teachersQuery.isError && (
            <ErrorRetryView message={apiErrorMessage(teachersQuery.error, "상담 선생님 목록을 불러오지 못했어요.")} />
          )}
          {teachersQuery.isSuccess && (
            <div className="px-5 py-6">
              <h2 className="text-title-lg font-semibold text-app-gray-900">선생님과 상담하기</h2>
              <p className="text-body-md text-app-gray-700">상담하고 싶은 선생님을 선택해주세요.</p>
              <div className="mt-5 space-y-3">
                <GeneralInquiryCard
                  selected={selection?.kind === "general"}
                  onClick={() => setSelection({ kind: "general" })}
                />
                {teachers.length === 0 && (
                  <p className="pt-3 text-body-md text-app-text-sub">등록된 선생님이 없습니다.</p>
                )}
                {teachers.map((teacher) => (
                  <TeacherCard
                    key={teacher.id}
                    teacher={teacher}
                    selected={selection?.kind === "teacher" && selection.teacherId === teacher.id}
                    onClick={() => setSelection({ kind: "teacher", teacherId: teacher.id })}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="shrink-0 border-t border-app-gray-100 px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
          <button
            type="button"
            disabled={selection === null || isSubmitting}
            onClick={() => void startConsultation()}
            className="h-[52px] w-full rounded-lg bg-app-green2 text-title-md font-semibold text-white disabled:bg-app-gray-300"
          >
            상담 시작하기
          </button>
        </div>
      </div>
    </div>
  );
};

const ApiChatConsultationPage = () => {
  const academyId = parseRouteId(useParams().id);
  if (academyId === null) {
    return (
      <div className="min-h-screen bg-app-shell">
        <div className="mx-auto min-h-screen max-w-lg bg-white">
          <AppHeader title="채팅 상담" />
          <ErrorRetryView message="상담 선생님 목록을 불러오지 못했어요." />
        </div>
      </div>
    );
  }
  return <ChatConsultation academyId={academyId} />;
};

export default ApiChatConsultationPage;
