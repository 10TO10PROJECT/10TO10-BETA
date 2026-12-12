// 앱 widgets/academy_list_action.dart: 학원 목록 화면의 항목 요청(승인·거절·종료·삭제 등) 공통 처리
import { useCallback, useEffect, useRef } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";

const LIST_ACTION_ERROR_MESSAGE = "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";

export interface RunListActionOptions {
  /** 요청 뒤 다시 불러올 목록의 쿼리 키 (앱의 listProvider) */
  listQueryKey: QueryKey;
  request: () => Promise<void>;
  successMessage: string;
  /** false 를 돌려주면 새 목록을 기다리지 않는다(그사이 지점을 바꾼 경우 등). 기본은 기다린다. */
  shouldWaitRefresh?: () => boolean;
}

/**
 * request 를 보내고 결과를 토스트로 알린 뒤 목록을 다시 불러오는 `runListAction` 을 돌려준다.
 * 실패해도 상태가 바뀌었을 수 있으니 항상 목록을 무효화한다. 화면이 남아 있고 shouldWaitRefresh 가
 * true(기본)면 새 목록이 올 때까지 기다리므로, 호출부는 그동안 버튼을 비활성으로 둔다.
 */
export function useRunListAction(): (options: RunListActionOptions) => Promise<void> {
  const queryClient = useQueryClient();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return useCallback(
    async ({ listQueryKey, request, successMessage, shouldWaitRefresh }: RunListActionOptions) => {
      try {
        await request();
        if (mountedRef.current) toast(successMessage);
      } catch (error) {
        if (mountedRef.current) toast(apiErrorMessage(error, LIST_ACTION_ERROR_MESSAGE));
      } finally {
        // 다시 불러오기 실패는 목록의 오류 처리에 맡긴다(invalidateQueries 는 조회 실패로 거절되지 않는다).
        const refresh = queryClient.invalidateQueries({ queryKey: listQueryKey });
        if (mountedRef.current && (shouldWaitRefresh?.() ?? true)) await refresh;
      }
    },
    [queryClient],
  );
}
