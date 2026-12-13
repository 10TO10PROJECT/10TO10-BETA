// 수업·학원 썸네일(40px). 학원 로고가 없거나 못 불러오면 과목 이미지, 그것도 없으면 기본 아이콘.
import { useState, type ReactNode } from "react";
import artImage from "@/assets/app/class/art.png";
import englishImage from "@/assets/app/class/english.png";
import koreanImage from "@/assets/app/class/korean.png";
import mathImage from "@/assets/app/class/math.png";
import scienceImage from "@/assets/app/class/science.png";
import societyImage from "@/assets/app/class/society.png";
import type { CourseSubject } from "@/lib/api/myClass";

// 코딩·음악·기타는 전용 이미지가 없어 기본 아이콘을 그린다(앱과 같다).
const SUBJECT_IMAGES: Partial<Record<CourseSubject, string>> = {
  MATH: mathImage,
  ENGLISH: englishImage,
  KOREAN: koreanImage,
  SCIENCE: scienceImage,
  SOCIAL: societyImage,
  ART: artImage,
};

interface ClassThumbProps {
  logoUrl: string | null | undefined;
  subject: CourseSubject;
  /** 과목 이미지도 없을 때 그리는 40px 대체 표시 */
  fallback: ReactNode;
}

const ClassThumb = ({ logoUrl, subject, fallback }: ClassThumbProps) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const subjectImage = SUBJECT_IMAGES[subject];
  const source = logoUrl && logoUrl !== failedUrl ? logoUrl : subjectImage;

  if (!source) return <>{fallback}</>;
  return (
    <img
      src={source}
      alt=""
      className="h-10 w-10 shrink-0 rounded-lg object-cover"
      onError={() => source === logoUrl && setFailedUrl(source)}
    />
  );
};

export default ClassThumb;
