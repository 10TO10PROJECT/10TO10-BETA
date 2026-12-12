import { useEffect, useState, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { ChevronLeft, MapPin, Search } from "lucide-react";
import type { DaumPostcodeData } from "@/types/daum-postcode";

const KAKAO_POSTCODE_SCRIPT_URL =
  "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";

// 주변 폼 입력과 같은 규격: 높이 44 · radius 8 · #ECEEF0 테두리 · 14px
const FIELD_CLASS =
  "h-11 w-full rounded-lg border-app-gray-100 bg-white px-3.5 text-[14px] text-app-text placeholder:text-app-gray-500";

interface AddressSearchProps {
  value: string;
  onChange: (address: string) => void;
  placeholder?: string;
}

function loadPostcodeScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.kakao?.Postcode || window.daum?.Postcode) {
      resolve();
      return;
    }
    const existing = document.querySelector(
      `script[src="${KAKAO_POSTCODE_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      return;
    }
    const script = document.createElement("script");
    script.src = KAKAO_POSTCODE_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("카카오 주소 검색 스크립트 로드 실패"));
    document.head.appendChild(script);
  });
}

const AddressSearch = ({
  value,
  onChange,
  placeholder = "주소 입력",
}: AddressSearchProps) => {
  const [baseAddress, setBaseAddress] = useState("");
  const [detailAddress, setDetailAddress] = useState("");
  const [isInitialized, setIsInitialized] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [showPostcode, setShowPostcode] = useState(false);
  const baseInputRef = useRef<HTMLInputElement>(null);
  const detailInputRef = useRef<HTMLInputElement>(null);
  const postcodeLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isInitialized) return;

    if (value) {
      const commaIndex = value.lastIndexOf(", ");
      if (commaIndex > 0) {
        setBaseAddress(value.substring(0, commaIndex));
        setDetailAddress(value.substring(commaIndex + 2));
      } else {
        setBaseAddress(value);
        setDetailAddress("");
      }
    }
    setIsInitialized(true);
  }, [value, isInitialized]);

  const updateParent = useCallback(
    (base: string, detail: string) => {
      const fullAddress = base
        ? detail
          ? `${base}, ${detail}`
          : base
        : "";
      onChange(fullAddress);
    },
    [onChange]
  );

  const handleAddressComplete = useCallback(
    (data: DaumPostcodeData) => {
      let addr = "";
      let extraAddr = "";

      if (data.userSelectedType === "R") {
        addr = data.roadAddress ?? "";
        if (data.bname && /[동|로|가]$/g.test(data.bname)) {
          extraAddr += data.bname;
        }
        if (data.buildingName && data.apartment === "Y") {
          extraAddr += extraAddr ? `, ${data.buildingName}` : data.buildingName;
        }
        if (extraAddr) {
          extraAddr = ` (${extraAddr})`;
        }
      } else {
        addr = data.jibunAddress ?? "";
      }

      const fullBase = addr + extraAddr;
      setBaseAddress(fullBase);
      updateParent(fullBase, detailAddress);
      setShowPostcode(false);
      baseInputRef.current?.blur();
      setTimeout(() => detailInputRef.current?.focus(), 100);
    },
    [detailAddress, updateParent]
  );

  const openPostcode = useCallback(() => {
    baseInputRef.current?.blur();
    setScriptError(null);
    setShowPostcode(true);
  }, []);

  useEffect(() => {
    if (!showPostcode || !postcodeLayerRef.current) return;

    const layer = postcodeLayerRef.current;
    layer.style.display = "block";

    loadPostcodeScript()
      .then(() => {
        if (!layer.isConnected) return;
        const Postcode = window.kakao?.Postcode ?? window.daum?.Postcode;
        if (!Postcode) {
          setScriptError("주소 검색 API를 사용할 수 없습니다.");
          setShowPostcode(false);
          return;
        }
        new Postcode({
          oncomplete: handleAddressComplete,
          width: "100%",
          height: "100%",
        }).embed(layer, { autoClose: true });
      })
      .catch((err) => {
        setScriptError(err instanceof Error ? err.message : "스크립트 로드 실패");
        setShowPostcode(false);
      });

    return () => {
      layer.style.display = "none";
      layer.innerHTML = "";
    };
  }, [showPostcode, handleAddressComplete]);

  const handleDetailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDetail = e.target.value;
    setDetailAddress(newDetail);
    updateParent(baseAddress, newDetail);
  };

  return (
    <div className="space-y-2">
      {showPostcode && (
        <div
          className="fixed inset-0 z-[9999] flex flex-col bg-white"
          role="dialog"
          aria-label="주소 검색"
        >
          {/* 앱 AddressSearchPage 의 AppBar: 56px · 가운데 제목 · 왼쪽 뒤로가기 */}
          <div className="relative mx-auto flex h-14 w-full max-w-lg shrink-0 items-center justify-center border-b border-app-gray-100">
            <button
              type="button"
              onClick={() => setShowPostcode(false)}
              className="absolute left-1 flex h-11 w-11 items-center justify-center text-app-gray-800"
              aria-label="검색창 닫기"
            >
              <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
            </button>
            <span className="text-title-md font-medium text-app-text">주소 검색</span>
          </div>
          <div
            ref={postcodeLayerRef}
            className="mx-auto flex-1 min-h-0 w-full max-w-lg"
            style={{ display: "none" }}
          />
        </div>
      )}

      <div className="relative">
        <Input
          ref={baseInputRef}
          value={baseAddress}
          readOnly
          placeholder={placeholder}
          className={`${FIELD_CLASS} cursor-pointer pr-10`}
          onFocus={openPostcode}
          onClick={openPostcode}
          aria-label="주소 검색 (클릭 시 검색창 열림)"
        />
        <Search
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-app-gray-400"
          aria-hidden
        />
      </div>
      {scriptError && (
        <p className="text-[12px] leading-[18px] text-app-error">{scriptError}</p>
      )}

      <Input
        ref={detailInputRef}
        value={detailAddress}
        onChange={handleDetailChange}
        placeholder="상세 주소 입력 (예: 3층 301호)"
        className={FIELD_CLASS}
      />

      {(baseAddress || detailAddress) && (
        <p className="flex items-start gap-1 text-[12px] leading-[18px] text-app-gray-600">
          <MapPin className="mt-[3px] h-3 w-3 shrink-0 text-app-gray-500" />
          {baseAddress
            ? detailAddress
              ? `${baseAddress}, ${detailAddress}`
              : baseAddress
            : detailAddress}
        </p>
      )}
    </div>
  );
};

export default AddressSearch;