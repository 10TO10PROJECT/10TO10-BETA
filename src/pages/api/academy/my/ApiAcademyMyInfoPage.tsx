// 앱 features/academy/presentation/my/academy_my_info_page.dart: 학원 계정 내 정보.
// 앱과 같이 이름·프로필 사진 변경은 화면 안에서만 반영된다(저장 API 없음).
import { useEffect, useRef, useState, type ChangeEvent, type MutableRefObject } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import imageIcon from "@/assets/app/common/image.png";
import personIcon from "@/assets/app/common/person.png";
import { fetchMe, type UserMe } from "@/lib/api/auth";
import { apiErrorMessage } from "@/lib/api/client";
import { MySubPage } from "@/pages/api/my/parts";
import { digitsOnly, isValidPhoneDigits } from "@/pages/apiAuth/parts";
import { AcademyErrorRetryView, AcademyLoadingView, AcademyTintedIcon, AppColors } from "../shared";
import { ACADEMY_MY_PATHS, academyMyKeys, formatPhoneDisplay } from "./parts";

const NAME_MAX_LENGTH = 20;
const AVATAR_ICON_SIZE_PX = 48;
const EDIT_ICON_SIZE_PX = 14;
const ROW_LABEL_CLASS = "shrink-0 text-title-md font-medium text-app-gray-600";

interface ProfileSummaryProps {
  name: string;
  imageUrl: string | null;
  onPickImage: (file: File) => void;
}

/** 96px 프로필 사진(오른쪽 아래 버튼으로 사진 선택) + 이름 */
const ProfileSummary = ({ name, imageUrl, onPickImage }: ProfileSummaryProps) => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 같은 파일을 다시 골라도 change 가 일어나게 비운다.
    event.target.value = "";
    if (file) onPickImage(file);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-24 w-24">
        <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-app-mint-light">
          {imageUrl ? (
            <img src={imageUrl} alt="프로필 사진" className="h-full w-full object-cover" />
          ) : (
            <AcademyTintedIcon asset={personIcon} size={AVATAR_ICON_SIZE_PX} color={AppColors.mint} />
          )}
        </span>
        <label
          aria-label="프로필 사진 변경"
          className="absolute bottom-0 right-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-app-gray-600"
        >
          <input type="file" accept="image/*" className="sr-only" onChange={handleChange} />
          <AcademyTintedIcon asset={imageIcon} size={EDIT_ICON_SIZE_PX} color={AppColors.white} />
        </label>
      </div>
      <p className="mt-3 text-title-lg font-semibold text-app-gray-900">{name}</p>
    </div>
  );
};

/** 고른 사진의 미리보기 주소. 바꾸거나 화면을 떠나면 이전 주소를 해제한다. */
function useLocalImagePreview(): [string | null, (file: File) => void] {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (url === null) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);
  return [url, (file: File) => setUrl(URL.createObjectURL(file))];
}

/** 연락처 수정 화면이 돌려준 번호를 한 번만 읽는다(앱 openAcademyContactEdit 결과). */
function useContactEditResult(): string | null {
  const queryClient = useQueryClient();
  const [result] = useState(() => {
    const value = queryClient.getQueryData<unknown>(academyMyKeys.contactEditResult);
    if (typeof value !== "string" || value === "") return null;
    const digits = digitsOnly(value);
    return isValidPhoneDigits(digits) ? formatPhoneDisplay(digits) : null;
  });
  useEffect(() => {
    queryClient.removeQueries({ queryKey: academyMyKeys.contactEditResult });
  }, [queryClient]);
  return result;
}

interface InfoBodyProps {
  user: UserMe;
  /** 뒤로가기 전에 입력 중인 이름을 확정하도록 화면이 부른다. */
  commitRef: MutableRefObject<() => void>;
}

const InfoBody = ({ user, commitRef }: InfoBodyProps) => {
  const navigate = useNavigate();
  // 서버 값으로 이름을 한 번만 채운다(입력 중인 값을 덮지 않는다).
  const [initialName] = useState(() => user.name?.trim() ?? "");
  const [displayName, setDisplayName] = useState(initialName);
  const [nameInput, setNameInput] = useState(initialName);
  const [imageUrl, pickImage] = useLocalImagePreview();
  const editedPhone = useContactEditResult();
  const phone = editedPhone ?? formatPhoneDisplay(user.phone);

  /** 비어 있으면 이전 이름으로 되돌리고, 아니면 표시 이름에 반영한다. */
  const commitName = () => {
    const next = nameInput.trim();
    if (next === "") {
      setNameInput(displayName);
      return;
    }
    if (next !== displayName) setDisplayName(next);
  };
  commitRef.current = commitName;

  const handleNameChange = (value: string) => {
    setNameInput(value);
    const text = value.trim();
    if (text !== "") setDisplayName(text);
  };

  return (
    <div className="px-4 pb-6 pt-8">
      <ProfileSummary name={displayName} imageUrl={imageUrl} onPickImage={pickImage} />
      <div className="mt-10 w-full overflow-hidden rounded-xl border border-app-gray-100 bg-white">
        <label className="flex items-center px-4 py-3.5">
          <span className={ROW_LABEL_CLASS}>이름</span>
          <input
            value={nameInput}
            maxLength={NAME_MAX_LENGTH}
            enterKeyHint="done"
            onChange={(event) => handleNameChange(event.target.value)}
            onBlur={commitName}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) event.currentTarget.blur();
            }}
            className="ml-3 min-w-0 flex-1 bg-transparent text-right text-body-md font-medium text-app-text caret-app-blue outline-none"
          />
        </label>
        <div className="mx-4 h-px bg-app-gray-100" />
        <div className="px-4">
          <button
            type="button"
            onClick={() => navigate(ACADEMY_MY_PATHS.contact)}
            className="flex w-full items-center px-1 py-3.5 active:bg-app-gray-50"
          >
            <span className={ROW_LABEL_CLASS}>연락처</span>
            <span className="ml-3 min-w-0 flex-1 text-right text-title-md font-medium text-app-text">{phone}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const ApiAcademyMyInfoPage = () => {
  const navigate = useNavigate();
  const userQuery = useQuery({ queryKey: academyMyKeys.me, queryFn: fetchMe });
  const commitRef = useRef<() => void>(() => undefined);

  const handleBack = () => {
    commitRef.current();
    navigate(-1);
  };

  const renderBody = () => {
    if (userQuery.data) return <InfoBody user={userQuery.data} commitRef={commitRef} />;
    if (userQuery.isError && !userQuery.isFetching) {
      return (
        <AcademyErrorRetryView
          message={apiErrorMessage(userQuery.error, "내 정보를 불러오지 못했어요.")}
          onRetry={() => void userQuery.refetch()}
        />
      );
    }
    return <AcademyLoadingView />;
  };

  return (
    <MySubPage title="내 정보" onBack={handleBack}>
      {renderBody()}
    </MySubPage>
  );
};

export default ApiAcademyMyInfoPage;
