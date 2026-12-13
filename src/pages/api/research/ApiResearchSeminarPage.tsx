import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import AppBottomBar from "@/components/app/AppBottomBar";
import AppHeader from "@/components/app/AppHeader";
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
import {
  fetchSeminar,
  isExternalAvailable,
  openExternalSeminar,
  ResearchFormatError,
  type SeminarDetail,
  type SeminarRef,
} from "@/lib/api/research";
import { logError } from "@/lib/errorLogger";
import { CenteredSpinner, openPublicUrl, researchErrorMessage, showResearchError, TextAction } from "./parts";
import SeminarBody from "./SeminarBody";

const DESTINATION_CHANGED_MESSAGE = "신청 사이트가 바뀌었어요. 새 주소를 확인한 뒤 다시 이동해 주세요.";
const NATIVE_ID_PATTERN = /^[1-9]\d*$/;

type RouteTarget = { type: "external"; ref: SeminarRef } | { type: "native"; id: string } | { type: "invalid" };

/** 경로의 kind·id 를 앱 SeminarRef 규칙으로 읽는다. NATIVE 는 설명회 상세 화면이 맡는다. */
function resolveRouteTarget(kind: string | undefined, id: string | undefined): RouteTarget {
  const normalizedKind = (kind ?? "").toUpperCase();
  if (normalizedKind === "NATIVE" && id && NATIVE_ID_PATTERN.test(id)) return { type: "native", id };
  if (normalizedKind === "EXTERNAL" && id) return { type: "external", ref: { kind: "EXTERNAL", id } };
  return { type: "invalid" };
}

type SeminarState =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "ready"; seminar: SeminarDetail };

function useSeminar(ref: SeminarRef | null) {
  const [state, setState] = useState<SeminarState>({ status: "loading" });

  const load = useCallback(
    async (silent: boolean, isCancelled: () => boolean = () => false) => {
      if (!ref) return;
      if (!silent) setState({ status: "loading" });
      try {
        const seminar = await fetchSeminar(ref);
        if (!isCancelled()) setState({ status: "ready", seminar });
      } catch (error) {
        logError("ApiResearchSeminarPage.load", error);
        if (!isCancelled()) setState({ status: "error", error });
      }
    },
    [ref],
  );

  useEffect(() => {
    let cancelled = false;
    void load(false, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  return { state, reload: (silent: boolean) => load(silent) };
}

interface ExternalSeminarProps {
  seminarRef: SeminarRef;
}

const ExternalSeminar = ({ seminarRef }: ExternalSeminarProps) => {
  const { state, reload } = useSeminar(seminarRef);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const seminar = state.status === "ready" ? state.seminar : null;

  const openExternal = async (item: SeminarDetail) => {
    setOpening(true);
    try {
      const result = await openExternalSeminar(String(item.ref.id));
      if (result.destination.hostname.toLowerCase() !== item.application.destinationHost.toLowerCase()) {
        throw new ResearchFormatError(DESTINATION_CHANGED_MESSAGE);
      }
      openPublicUrl(result.destination);
    } catch (error) {
      logError("ApiResearchSeminarPage.openExternal", error);
      showResearchError(error);
    } finally {
      setOpening(false);
      void reload(true);
    }
  };

  const available = seminar !== null && isExternalAvailable(seminar);
  const buttonLabel = opening ? "링크 확인 중…" : available ? "외부에서 신청하기 ↗" : "신청할 수 없어요";

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto min-h-screen max-w-lg bg-white pb-28">
        <AppHeader title={seminar?.organizer.displayName ?? "설명회"} />
        {state.status === "loading" && <CenteredSpinner className="min-h-[60vh]" />}
        {state.status === "error" && (
          <div className="flex min-h-[60vh] items-center justify-center px-5 text-center">
            <TextAction onClick={() => void reload(false)}>{researchErrorMessage(state.error, "다시 불러오기")}</TextAction>
          </div>
        )}
        {seminar && <SeminarBody seminar={seminar} />}
      </div>

      {seminar && (
        <AppBottomBar className="pb-[calc(env(safe-area-inset-bottom)+1rem)]">
          <button
            type="button"
            disabled={!available || opening}
            onClick={() => setConfirmOpen(true)}
            className="h-14 w-full rounded-lg bg-app-main text-title-md font-semibold text-white disabled:bg-app-gray-200"
          >
            {buttonLabel}
          </button>
        </AppBottomBar>
      )}

      {seminar && (
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>외부에서 신청하기</AlertDialogTitle>
              <AlertDialogDescription className="whitespace-pre-line break-words">
                {`${seminar.application.destinationHost}\n외부 서비스로 이동해 신청해 주세요. 이동만으로 신청이 완료되지 않으며, 앱 예약·QR은 생성되지 않아요.\n최근 링크 확인: ${seminar.application.lastCheckedAt}`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction onClick={() => void openExternal(seminar)}>외부로 이동 ↗</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
};

/** 앱 ResearchSeminarPage: 외부·카탈로그 설명회 상세. 경로 `/p/research-seminars/:kind/:id` */
const ApiResearchSeminarPage = () => {
  const { kind, id } = useParams<{ kind: string; id: string }>();
  const target = useMemo(() => resolveRouteTarget(kind, id), [kind, id]);
  // ref 객체가 렌더링마다 바뀌면 다시 불러오므로 고정해 둔다.
  const externalRef = useMemo(() => (target.type === "external" ? target.ref : null), [target]);

  if (target.type === "native") return <Navigate to={`/p/seminar/${target.id}`} replace />;
  if (!externalRef) {
    return (
      <div className="min-h-screen bg-app-shell">
        <div className="mx-auto min-h-screen max-w-lg bg-white">
          <AppHeader title="설명회" />
          <p className="px-5 py-16 text-center text-body-md text-app-text">요청한 정보를 찾을 수 없습니다.</p>
        </div>
      </div>
    );
  }
  return <ExternalSeminar seminarRef={externalRef} />;
};

export default ApiResearchSeminarPage;
