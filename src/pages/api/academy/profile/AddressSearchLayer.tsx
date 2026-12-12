// 주소 검색 화면 (앱 core/ui/address_search_page.dart).
// 앱은 웹뷰로 띄우지만 웹은 기존 화면과 같이 카카오(다음) 우편번호 서비스를 화면 전체 레이어에 끼워 넣는다.
import { useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronLeft, Loader2 } from "lucide-react";
import { logError } from "@/lib/errorLogger";
import type { DaumPostcodeData } from "@/types/daum-postcode";

const POSTCODE_SCRIPT_URL = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
const DEFAULT_ERROR_MESSAGE = "오류가 발생했어요.";

function loadPostcodeScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.kakao?.Postcode || window.daum?.Postcode) {
      resolve();
      return;
    }
    const fail = () => reject(new Error("주소 검색을 불러오지 못했어요."));
    const existing = document.querySelector(`script[src="${POSTCODE_SCRIPT_URL}"]`);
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
      // 실패한 태그를 남겨 두면 다시 시도할 때 불러오지 못한다.
      script.remove();
      fail();
    };
    document.head.appendChild(script);
  });
}

interface AddressSearchLayerProps {
  title?: string;
  /** 고른 주소. 도로명 주소가 없으면 지번 주소다. */
  onSelect: (address: string) => void;
  /** 검색을 취소했을 때 */
  onClose: () => void;
}

const AddressSearchLayer = ({ title = "주소 검색", onSelect, onClose }: AddressSearchLayerProps) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [isReady, setIsReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  /** `다시 시도`를 누를 때마다 올려 불러오기를 다시 한다. */
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    let isCancelled = false;

    loadPostcodeScript()
      .then(() => {
        if (isCancelled) return;
        const Postcode = window.kakao?.Postcode ?? window.daum?.Postcode;
        if (!Postcode) throw new Error("주소 검색을 사용할 수 없어요.");
        new Postcode({
          oncomplete: (data: DaumPostcodeData) =>
            onSelectRef.current(data.roadAddress !== "" ? data.roadAddress : data.address),
          width: "100%",
          height: "100%",
        }).embed(layer, { autoClose: false });
        setIsReady(true);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        logError("AddressSearchLayer.load", error);
        setErrorMessage(error instanceof Error ? error.message : DEFAULT_ERROR_MESSAGE);
      });

    return () => {
      isCancelled = true;
      layer.innerHTML = "";
    };
  }, [attempt]);

  const retry = () => {
    setErrorMessage(null);
    setIsReady(false);
    setAttempt((count) => count + 1);
  };

  return (
    <div role="dialog" aria-label={title} className="fixed inset-0 z-[9999] flex flex-col bg-white">
      <div className="relative mx-auto flex h-14 w-full max-w-lg shrink-0 items-center justify-center">
        <button
          type="button"
          aria-label="뒤로가기"
          onClick={onClose}
          className="absolute left-1 flex h-11 w-11 items-center justify-center text-app-gray-800"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <span className="text-title-md font-medium text-app-text">{title}</span>
      </div>
      <div className="relative mx-auto min-h-0 w-full max-w-lg flex-1">
        <div ref={layerRef} className="h-full w-full" />
        {errorMessage === null && !isReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-white">
            <Loader2 className="h-8 w-8 animate-spin text-app-green2" aria-label="불러오는 중" />
          </div>
        )}
        {errorMessage !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white p-6">
            <AlertCircle className="h-16 w-16 text-app-gray-400" />
            <p className="mt-4 text-center text-body-md text-app-gray-600">{errorMessage}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-6 rounded-lg bg-app-green2 px-4 py-2.5 text-body-md font-medium text-white"
            >
              다시 시도
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AddressSearchLayer;
