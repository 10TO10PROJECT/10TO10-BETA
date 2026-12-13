// 앱 core/ui/address_search_page.dart: 카카오(다음) 우편번호 서비스로 주소를 고르는 전체 화면.
// 웹은 `src/components/AddressSearch.tsx` 와 같은 방식(우편번호 스크립트를 화면에 끼워 넣기)을 쓴다.
import { useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronLeft, Loader2 } from "lucide-react";
import type { DaumPostcodeData } from "@/types/daum-postcode";

const POSTCODE_SCRIPT_URL = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
const DEFAULT_ERROR_MESSAGE = "오류가 발생했어요.";
const SCRIPT_ERROR_MESSAGE = "주소 검색을 불러오지 못했어요.";

function loadPostcodeScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.kakao?.Postcode || window.daum?.Postcode) {
      resolve();
      return;
    }
    const fail = () => reject(new Error(SCRIPT_ERROR_MESSAGE));
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${POSTCODE_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", fail);
      return;
    }
    const script = document.createElement("script");
    script.src = POSTCODE_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // 실패한 태그를 남겨 두면 다시 시도할 때 load 이벤트가 오지 않는다.
      script.remove();
      fail();
    };
    document.head.appendChild(script);
  });
}

/** 도로명 주소가 없으면 지번(기본) 주소 (앱 searchAddress). */
function pickAddress(data: DaumPostcodeData): string {
  return data.roadAddress ? data.roadAddress : data.address;
}

type SearchStatus = "loading" | "ready" | "error";

interface AddressSearchOverlayProps {
  title?: string;
  /** 주소를 골랐을 때 */
  onSelect: (address: string) => void;
  /** 고르지 않고 닫았을 때 */
  onClose: () => void;
}

export const AddressSearchOverlay = ({ title = "주소 검색", onSelect, onClose }: AddressSearchOverlayProps) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [status, setStatus] = useState<SearchStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    let cancelled = false;

    loadPostcodeScript()
      .then(() => {
        if (cancelled) return;
        const Postcode = window.kakao?.Postcode ?? window.daum?.Postcode;
        if (!Postcode) throw new Error(SCRIPT_ERROR_MESSAGE);
        new Postcode({
          oncomplete: (data) => onSelectRef.current(pickAddress(data)),
          width: "100%",
          height: "100%",
        }).embed(layer, { autoClose: false });
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setErrorMessage(error instanceof Error ? error.message : null);
        setStatus("error");
      });

    return () => {
      cancelled = true;
      layer.innerHTML = "";
    };
  }, [attempt]);

  const retry = () => {
    setStatus("loading");
    setErrorMessage(null);
    setAttempt((count) => count + 1);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-app-shell" role="dialog" aria-modal="true" aria-label={title}>
      <div className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col bg-white">
        <div className="relative flex h-14 shrink-0 items-center justify-center">
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={onClose}
            className="absolute left-1 flex h-11 w-11 items-center justify-center text-app-gray-800"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
          <span className="text-title-md font-medium text-app-text">{title}</span>
        </div>
        <div className="relative min-h-0 flex-1">
          <div ref={layerRef} className="h-full w-full" />
          {status === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center bg-white">
              <Loader2 className="h-8 w-8 animate-spin text-app-green2" aria-label="불러오는 중" />
            </div>
          )}
          {status === "error" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white p-6">
              <AlertCircle size={64} className="text-app-gray-400" aria-hidden />
              <p className="mt-4 text-center text-body-md text-app-gray-600">{errorMessage ?? DEFAULT_ERROR_MESSAGE}</p>
              <button type="button" onClick={retry} className="mt-6 h-10 rounded-lg bg-app-green2 px-4 text-body-md font-medium text-white">
                다시 시도
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
