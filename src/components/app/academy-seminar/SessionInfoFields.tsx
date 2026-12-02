import AddressSearch from "@/components/AddressSearch";
import { Input } from "@/components/ui/input";
import {
  ACADEMY_FIELD_CLASS,
  ACADEMY_SELECT_CLASS,
  AcademyFieldError,
  AcademyFormSection,
} from "./AcademyUi";

const hourOptions = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0"));
const minuteOptions = ["00", "15", "30", "45"];

interface SessionInfoFieldsProps {
  title: string;
  onTitleChange: (value: string) => void;
  date: string;
  onDateChange: (value: string) => void;
  hour: string;
  onHourChange: (value: string) => void;
  minute: string;
  onMinuteChange: (value: string) => void;
  locationName: string;
  onLocationNameChange: (value: string) => void;
  locationAddress: string;
  onLocationAddressChange: (value: string) => void;
  capacity: string;
  onCapacityChange: (value: string) => void;
  errors: Record<string, string>;
}

/** 설명회(세션) 등록·수정 화면이 함께 쓰는 기본 정보 입력. 앱 설명회 등록 폼의 항목 순서·규격을 따른다. */
const SessionInfoFields = ({
  title,
  onTitleChange,
  date,
  onDateChange,
  hour,
  onHourChange,
  minute,
  onMinuteChange,
  locationName,
  onLocationNameChange,
  locationAddress,
  onLocationAddressChange,
  capacity,
  onCapacityChange,
  errors,
}: SessionInfoFieldsProps) => {
  // 수정 화면은 15분 단위가 아닌 기존 분 값도 그대로 보여 준다.
  const minutes = minuteOptions.includes(minute) ? minuteOptions : [...minuteOptions, minute];

  return (
    <div className="space-y-[18px]">
      <AcademyFormSection title="설명회 제목" htmlFor="title">
        <Input
          id="title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="설명회를 입력해주세요"
          className={ACADEMY_FIELD_CLASS}
        />
        {errors.title && <AcademyFieldError>{errors.title}</AcademyFieldError>}
      </AcademyFormSection>

      <AcademyFormSection title="설명회 일시" htmlFor="date">
        <Input
          id="date"
          type="date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          className={ACADEMY_FIELD_CLASS}
        />
        {errors.date && <AcademyFieldError>{errors.date}</AcademyFieldError>}
      </AcademyFormSection>

      <div>
        <p className="mb-1.5 text-[12px] font-medium leading-[18px] text-app-gray-600">시작 시간</p>
        <div className="grid grid-cols-2 gap-2.5">
          <select
            aria-label="시"
            value={hour}
            onChange={(e) => onHourChange(e.target.value)}
            className={ACADEMY_SELECT_CLASS}
          >
            {hourOptions.map((h) => (
              <option key={h} value={h}>{h}시</option>
            ))}
          </select>
          <select
            aria-label="분"
            value={minute}
            onChange={(e) => onMinuteChange(e.target.value)}
            className={ACADEMY_SELECT_CLASS}
          >
            {minutes.map((m) => (
              <option key={m} value={m}>{m}분</option>
            ))}
          </select>
        </div>
      </div>

      <AcademyFormSection title="장소" htmlFor="locationName">
        <Input
          id="locationName"
          value={locationName}
          onChange={(e) => onLocationNameChange(e.target.value)}
          placeholder="장소를 자세히 입력해주세요"
          className={ACADEMY_FIELD_CLASS}
        />
        {errors.locationName && <AcademyFieldError>{errors.locationName}</AcademyFieldError>}
      </AcademyFormSection>

      <AcademyFormSection title="주소">
        <AddressSearch value={locationAddress} onChange={onLocationAddressChange} placeholder="주소 검색" />
      </AcademyFormSection>

      <AcademyFormSection title="예상 인원" htmlFor="capacity">
        <Input
          id="capacity"
          type="number"
          min={1}
          value={capacity}
          onChange={(e) => onCapacityChange(e.target.value)}
          placeholder="참석 가능한 최대 인원을 숫자로 알려주세요"
          className={ACADEMY_FIELD_CLASS}
        />
        {errors.capacity && <AcademyFieldError>{errors.capacity}</AcademyFieldError>}
      </AcademyFormSection>
    </div>
  );
};

export default SessionInfoFields;
