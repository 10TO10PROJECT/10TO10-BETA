import { useLocation } from "react-router-dom";
import { readSchoolNameState } from "./postItem";
import { useSubscribedSchools } from "./queries";

/**
 * 학교 게시판·글쓰기 화면에 보여 줄 학교 이름.
 * 이전 화면이 넘겨 준 이름을 쓰고, 새로고침 등으로 없으면 구독 학교 목록에서 찾는다. 아직 모르면 null.
 */
export function useSchoolName(schoolId: number | null): string | null {
  const location = useLocation();
  const nameFromState = readSchoolNameState(location.state);
  const { data } = useSubscribedSchools(schoolId !== null && nameFromState === null);
  if (schoolId === null) return null;
  return nameFromState ?? data?.find((school) => school.id === schoolId)?.name ?? null;
}
