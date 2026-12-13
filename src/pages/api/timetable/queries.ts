// 시간표·MY CLASS 화면의 조회 키와 선택한 자녀 보관. 앱의 parentTimetableProvider,
// parentChildrenProvider, selectedChildIdProvider 에 해당한다.
import type { ParentChild } from "@/lib/api/timetable";

export const CHILDREN_QUERY_KEY = ["api", "parent", "children"] as const;
export const TIMETABLE_QUERY_KEY = ["api", "parent", "timetable"] as const;
export const MY_CLASS_QUERY_KEY = ["api", "parent", "my-class"] as const;

export const timetableQueryKey = (childId: number | null) => [...TIMETABLE_QUERY_KEY, childId] as const;
export const myClassDetailQueryKey = (enrollmentId: number) => [...MY_CLASS_QUERY_KEY, enrollmentId] as const;

/** 경로 */
export const TIMETABLE_ADD_PATH = "/p/timetable/add";
export const CHILD_ADD_PATH = "/p/children/add";
export const EXPLORE_PATH = "/p/explore";
export const classDetailPath = (enrollmentId: number) => `/p/my/classes/${enrollmentId}`;
export const academyPath = (academyId: number) => `/p/academy/${academyId}`;

// 화면을 오가도 고른 자녀가 유지되도록 모듈에 보관한다(앱과 같이 새로 실행하면 초기화).
let selectedChildId: number | null = null;
// "학생 추가"로 떠나기 전의 자녀 id 목록. 돌아왔을 때 새로 생긴 자녀를 고르는 데 쓴다.
let childIdsBeforeAdd: readonly number[] | null = null;

export function readSelectedChildId(): number | null {
  return selectedChildId;
}

export function storeSelectedChildId(childId: number | null): void {
  selectedChildId = childId;
}

export function rememberChildrenBeforeAdd(children: readonly ParentChild[]): void {
  childIdsBeforeAdd = children.map((child) => child.id);
}

/** 학생 추가 화면에서 돌아온 뒤 새로 생긴 자녀를 찾는다. 한 번 읽으면 기록을 지운다. */
export function takeNewlyAddedChild(children: readonly ParentChild[]): ParentChild | null {
  if (childIdsBeforeAdd === null) return null;
  const known = childIdsBeforeAdd;
  childIdsBeforeAdd = null;
  return children.find((child) => !known.includes(child.id)) ?? null;
}

/** 고른 자녀. 고르지 않았거나 목록에 없으면 대표 자녀(첫 번째). */
export function resolveSelectedChild(children: readonly ParentChild[], selectedId: number | null): ParentChild | null {
  return children.find((child) => child.id === selectedId) ?? children[0] ?? null;
}
