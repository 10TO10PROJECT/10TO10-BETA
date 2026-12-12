import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import imageIcon from "@/assets/app/common/image.png";
import personIcon from "@/assets/app/common/person.png";
import MaskIcon from "@/components/app/community/MaskIcon";
import { ApiError, apiErrorMessage } from "@/lib/api/client";
import { uploadImage } from "@/lib/api/files";
import { fetchMyProfile, updateMyProfile } from "@/lib/api/my";
import { displayNameOf } from "@/lib/api/myModels";
import { childProfileOf, useMe } from "./childGrade";
import { ErrorRetryView, LoadingView, MySubPage, myKeys } from "./parts";

const NICKNAME_MAX_LENGTH = 10;
const NICKNAME_PATTERN = /^[가-힣a-zA-Z0-9]{2,10}$/;
const NICKNAME_FORMAT_ERROR = "2~10자 한글, 영문, 숫자만 가능해요.";
const NICKNAME_DUPLICATE_ERROR = "이미 사용 중인 닉네임이에요.";
const HTTP_CONFLICT = 409;
const EMPTY_VALUE = "-";
const ROW_LABEL_CLASS = "text-title-md font-medium text-app-gray-600";

interface ProfileSummaryProps {
  name: string;
  userType: string;
  imageUrl: string | null;
  isSavingImage: boolean;
  onPickImage: (file: File) => void;
}

/** 95px 프로필 사진(누르면 사진 변경) + 이름 + 회원 유형 */
const ProfileSummary = ({ name, userType, imageUrl, isSavingImage, onPickImage }: ProfileSummaryProps) => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 같은 파일을 다시 골라도 change 가 일어나게 비운다.
    event.target.value = "";
    if (file) onPickImage(file);
  };

  return (
    <div className="flex flex-col items-center">
      <label className="relative block h-[95px] w-[95px] cursor-pointer" aria-label="프로필 사진 변경">
        <input type="file" accept="image/*" className="sr-only" disabled={isSavingImage} onChange={handleChange} />
        <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-app-mint">
          {imageUrl ? (
            <img src={imageUrl} alt="프로필 사진" className="h-full w-full object-cover" />
          ) : (
            <MaskIcon src={personIcon} size={60} className="bg-white" />
          )}
        </span>
        {isSavingImage && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </span>
        )}
        <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-app-gray-600">
          <MaskIcon src={imageIcon} size={14} className="bg-white" />
        </span>
      </label>
      <p className="mt-2 text-title-lg font-medium text-app-gray-900">{name}</p>
      <p className="mt-1 text-body-md text-app-gray-500">{userType}</p>
    </div>
  );
};

interface ValueRowProps {
  label: string;
  value: string;
  onClick?: () => void;
}

/** 앱 TappableValueRow: 라벨 + 오른쪽 정렬 값. 누르는 동안 배경을 칠한다. */
const ValueRow = ({ label, value, onClick }: ValueRowProps) => (
  <div className="px-4">
    <button type="button" onClick={onClick} className="flex w-full items-center px-1 py-[13px] active:bg-app-gray-50">
      <span className={ROW_LABEL_CLASS}>{label}</span>
      <span className="ml-3 min-w-0 flex-1 truncate text-right text-body-md font-medium text-app-text">{value}</span>
    </button>
  </div>
);

const RowDivider = () => <div className="mx-4 h-px bg-app-gray-100" />;

const InfoCard = ({ children }: { children: ReactNode }) => (
  <div className="mt-[60px] w-full rounded-xl border border-app-gray-100 bg-white">{children}</div>
);

/** 닉네임 입력 상태와 저장. 포커스를 잃거나 화면을 나갈 때 저장한다 (앱 _saveNickname). */
function useNicknameEditor(serverNickname: string | undefined, onSaved: () => void) {
  const [nickname, setNickname] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const savedRef = useRef("");
  const seededRef = useRef(false);
  const focusedRef = useRef(false);
  const inFlightRef = useRef<Promise<void> | null>(null);

  // 서버 값이 바뀌면 입력 중이 아닐 때만 입력칸에 반영한다.
  useEffect(() => {
    if (serverNickname === undefined) return;
    savedRef.current = serverNickname;
    if (!seededRef.current || !focusedRef.current) setNickname(serverNickname);
    seededRef.current = true;
  }, [serverNickname]);

  const performSave = async (value: string) => {
    const next = value.trim();
    if (next === savedRef.current) return;
    if (!NICKNAME_PATTERN.test(next)) {
      setNickname(savedRef.current);
      toast(NICKNAME_FORMAT_ERROR);
      return;
    }
    setIsSaving(true);
    try {
      await updateMyProfile({ nickname: next });
      savedRef.current = next;
      onSaved();
    } catch (error) {
      setNickname(savedRef.current);
      const isDuplicate = error instanceof ApiError && error.status === HTTP_CONFLICT;
      toast(isDuplicate ? NICKNAME_DUPLICATE_ERROR : apiErrorMessage(error, "닉네임을 저장하지 못했습니다. 다시 시도해주세요."));
    } finally {
      setIsSaving(false);
    }
  };

  /** 저장이 진행 중이면 그 결과를 함께 기다린다. */
  const save = (): Promise<void> => {
    inFlightRef.current ??= performSave(nickname).finally(() => {
      inFlightRef.current = null;
    });
    return inFlightRef.current;
  };

  return { nickname, setNickname, isSaving, save, focusedRef };
}

/** 앱 MyInfoPage: 마이 탭 프로필에서 진입하는 내 정보 화면 */
const ApiMyInfoPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profileQuery = useQuery({ queryKey: myKeys.profile, queryFn: fetchMyProfile });
  const meQuery = useMe();
  const [isSavingImage, setIsSavingImage] = useState(false);
  // 방금 바꾼 프로필 사진. 프로필을 다시 받기 전까지 이 사진을 보여 준다.
  const [savedImageUrl, setSavedImageUrl] = useState<string | null>(null);

  const invalidateProfile = () => {
    void queryClient.invalidateQueries({ queryKey: myKeys.profile });
    void queryClient.invalidateQueries({ queryKey: myKeys.main });
  };
  const editor = useNicknameEditor(profileQuery.data?.nickname, invalidateProfile);

  const handlePickImage = async (file: File) => {
    if (isSavingImage) return;
    setIsSavingImage(true);
    try {
      const url = await uploadImage(file);
      await updateMyProfile({ profileImageUrl: url });
      setSavedImageUrl(url);
      invalidateProfile();
    } catch (error) {
      toast(apiErrorMessage(error, "프로필 사진을 바꾸지 못했어요."));
    } finally {
      setIsSavingImage(false);
    }
  };

  const handleBack = async () => {
    await editor.save();
    navigate(-1);
  };

  const renderBody = () => {
    if (profileQuery.isPending) return <LoadingView />;
    if (profileQuery.isError) {
      const retry = () => {
        void profileQuery.refetch();
        void meQuery.refetch();
      };
      return <ErrorRetryView message={apiErrorMessage(profileQuery.error, "내 정보를 불러오지 못했어요.")} onRetry={retry} />;
    }
    const profile = profileQuery.data;
    const child = meQuery.data ? childProfileOf(meQuery.data) : null;
    const phone = profile.phone?.trim() || EMPTY_VALUE;

    return (
      <div className="flex flex-col items-center px-5 pb-6 pt-8">
        <ProfileSummary
          name={editor.nickname.trim() || displayNameOf(profile)}
          userType={profile.userTypeLabel}
          imageUrl={savedImageUrl ?? profile.profileImageUrl ?? null}
          isSavingImage={isSavingImage}
          onPickImage={(file) => void handlePickImage(file)}
        />
        <InfoCard>
          <label className="flex items-center px-4 py-3.5">
            <span className={`ml-1 ${ROW_LABEL_CLASS}`}>닉네임</span>
            <input
              value={editor.nickname}
              maxLength={NICKNAME_MAX_LENGTH}
              disabled={editor.isSaving}
              enterKeyHint="done"
              onChange={(event) => editor.setNickname(event.target.value)}
              onFocus={() => {
                editor.focusedRef.current = true;
              }}
              onBlur={() => {
                editor.focusedRef.current = false;
                void editor.save();
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) event.currentTarget.blur();
              }}
              className="ml-3 min-w-0 flex-1 bg-transparent text-right text-body-md font-medium text-app-text caret-app-blue outline-none"
            />
          </label>
          <RowDivider />
          <ValueRow label="연락처" value={phone} />
          <RowDivider />
          <ValueRow
            label="자녀 학교"
            value={child?.schoolLabel ?? EMPTY_VALUE}
            onClick={() => navigate("/p/my/profile/child-school")}
          />
          <RowDivider />
          <ValueRow
            label="자녀 학년"
            value={child?.gradeLabel ?? EMPTY_VALUE}
            onClick={() => navigate("/p/my/profile/child-grade")}
          />
        </InfoCard>
      </div>
    );
  };

  return (
    <MySubPage title="내 정보" onBack={() => void handleBack()}>
      {renderBody()}
    </MySubPage>
  );
};

export default ApiMyInfoPage;
