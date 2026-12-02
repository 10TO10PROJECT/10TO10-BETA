import { useNavigate } from "react-router-dom";
import { ChevronRight, Star } from "lucide-react";
import EmptyState from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";

const recommendedAcademies = [
  { name: "청담 수학학원", subject: "수학", rating: 4.8 },
  { name: "영어나라 어학원", subject: "영어", rating: 4.6 },
  { name: "한솔 국어논술", subject: "국어", rating: 4.9 },
];

const EmptySeminarState = () => {
  const navigate = useNavigate();

  return (
    <div className="pb-8">
      <EmptyState
        title="현재 준비 중인 설명회가 없습니다"
        message="관심 학원을 찜하고 새로운 설명회 소식을 기다려보세요!"
        className="py-10"
      />

      <div>
        <h4 className="px-5 pb-1 text-body-md text-app-gray-700">추천 학원</h4>
        {recommendedAcademies.map((academy, idx) => (
          <div
            key={idx}
            className="flex cursor-pointer items-center px-5 py-3"
            onClick={() => navigate("/explore")}
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-app-mint">
              <span className="text-title-md font-semibold text-app-gray-700">
                {academy.name.charAt(0)}
              </span>
            </div>
            <div className="ml-3 min-w-0 flex-1">
              <h5 className="truncate text-title-md font-medium text-app-gray-900">{academy.name}</h5>
              <div className="flex items-center gap-1.5 text-body-sm text-app-gray-600">
                <span>{academy.subject}</span>
                <span>·</span>
                <span className="flex items-center gap-0.5">
                  <Star className="h-3 w-3 fill-app-yellow text-app-yellow" />
                  {academy.rating}
                </span>
              </div>
            </div>
            <ChevronRight className="h-6 w-6 text-app-gray-500" strokeWidth={1.75} />
          </div>
        ))}
      </div>

      <div className="mt-4 px-5">
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          onClick={() => navigate("/explore")}
        >
          모든 학원 둘러보기
        </Button>
      </div>
    </div>
  );
};

export default EmptySeminarState;
