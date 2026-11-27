import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ChevronRight, School } from "lucide-react";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";

interface Academy {
  id: string;
  name: string;
  profile_image: string | null;
  tags: string[] | null;
  subject: string;
}

interface CompactAcademyListProps {
  academies: Academy[];
  learningStyle: string | null;
  loading: boolean;
  title?: string;
}

const styleTagMap: Record<string, string[]> = {
  self_directed: ["자기주도학습", "1:1 맞춤", "자율학습"],
  balanced: ["체계적 커리큘럼", "소수정예", "학습 피드백"],
  interactive: ["소통 중심", "토론식 수업", "그룹 스터디"],
  mentored: ["밀착관리", "1:1 맞춤", "출결관리"],
};

const styleNameMap: Record<string, string> = {
  self_directed: "자기주도형",
  balanced: "균형형",
  interactive: "소통형",
  mentored: "밀착관리형",
};

const SECTION_TITLE_CLASS = "px-5 pb-1 pt-7 text-title-lg font-semibold text-app-gray-900";

const CompactAcademyList = ({ academies, learningStyle, loading, title }: CompactAcademyListProps) => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const styleTags = learningStyle ? styleTagMap[learningStyle] || [] : [];
  const displayTitle = title || (learningStyle ? "내 성향 맞춤 추천 학원" : "추천 학원");

  const calculateMatchScore = (tags: string[] | null): number => {
    if (!tags || !learningStyle) return 85;
    const matchCount = tags.filter(tag =>
      styleTags.some(styleTag =>
        tag.toLowerCase().includes(styleTag.toLowerCase())
      )
    ).length;
    return Math.min(75 + matchCount * 8, 98);
  };

  if (loading) {
    return (
      <section>
        <h3 className={SECTION_TITLE_CLASS}>내 성향 맞춤 추천 학원</h3>
        <div className="divide-y divide-app-gray-100">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex animate-pulse gap-2 px-5 py-3">
              <div className="h-[82px] w-[82px] rounded-xl bg-app-gray-100" />
              <div className="flex-1 space-y-2.5 pt-1">
                <div className="h-4 w-24 rounded bg-app-gray-100" />
                <div className="h-4 w-32 rounded bg-app-gray-100" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (academies.length === 0) {
    return null;
  }

  return (
    <section>
      <h3 className={SECTION_TITLE_CLASS}>{displayTitle}</h3>

      {/* 탐색 화면의 학원 목록 행과 같은 형태 */}
      <div className="divide-y divide-app-gray-100">
        {academies.slice(0, 4).map((academy) => (
          <div
            key={academy.id}
            className="flex cursor-pointer items-start gap-2 px-5 py-3"
            onClick={() => navigate(`${prefix}/academy/${academy.id}`)}
          >
            <div className="flex h-[82px] w-[82px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-app-gray-100">
              {academy.profile_image ? (
                <img
                  src={academy.profile_image}
                  alt={academy.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <School className="h-8 w-8 text-app-gray-400" strokeWidth={1.5} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center">
                <h4 className="truncate text-title-md font-medium text-app-text">
                  {academy.name}
                </h4>
                <span className="ml-1.5 shrink-0 text-body-sm text-app-gray-600">{academy.subject}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1">
                {academy.tags?.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="ml-1 shrink-0 text-right">
              <span className="inline-block rounded bg-app-mint px-2 py-0.5 text-body-sm font-semibold text-app-primary-dark">
                {calculateMatchScore(academy.tags)}%
              </span>
              <p className="mt-1 text-caption-md text-app-gray-600">일치</p>
            </div>
          </div>
        ))}
      </div>

      <div className="px-5 pt-2">
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          onClick={() => navigate(`${prefix}/explore`)}
        >
          맞춤 학원 더 보기
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </section>
  );
};

export default CompactAcademyList;
