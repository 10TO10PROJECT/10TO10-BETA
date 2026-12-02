import { useNavigate } from "react-router-dom";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight } from "lucide-react";

const LearningStyleBanner = () => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();

  return (
    <div 
      className="group relative cursor-pointer overflow-hidden rounded-xl bg-gradient-to-br from-app-green2 to-app-main p-4"
      onClick={() => navigate(`${prefix}/learning-style-test`)}
    >
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
      
      <div className="relative flex items-center gap-4">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-white/25">
          <Sparkles className="h-6 w-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="mb-0.5 text-body-md font-semibold text-white">
            1분 만에 끝내는 맞춤 추천 테스트
          </h3>
          <p className="text-body-sm text-white/85">
            우리 아이에게 딱 맞는 학원을 찾아보세요
          </p>
        </div>
        <Button 
          size="sm" 
          variant="secondary"
          className="flex-shrink-0 gap-1 border-transparent bg-white text-app-primary-deep hover:bg-white"
        >
          시작
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

export default LearningStyleBanner;