import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { Button } from "@/components/ui/button";
import AppHeader from "@/components/app/AppHeader";
import AppBottomBar from "@/components/app/AppBottomBar";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import booksImage from "@/assets/app/signup/books.png";
import { 
  Share2, 
  Home, 
  Sparkles, 
  BookOpen, 
  Users, 
  Target,
  CheckCircle2
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface StyleInfo {
  name: string;
  emoji: string;
  icon: typeof BookOpen;
  color: string;
  description: string;
  characteristics: string[];
  academyTags: string[];
}

const styleData: Record<string, StyleInfo> = {
  self_directed: {
    name: "자기주도형",
    emoji: "🎯",
    icon: Target,
    color: "bg-blue-500",
    description: "스스로 학습 계획을 세우고 실천하는 것을 좋아해요. 자율성이 보장되면서도 필요할 때 도움받을 수 있는 환경이 최적이에요.",
    characteristics: [
      "혼자서도 집중력을 유지해요",
      "목표 설정과 달성에 동기부여 받아요",
      "자기만의 학습 패턴이 있어요",
    ],
    academyTags: ["자기주도학습", "1:1 맞춤", "자율학습"],
  },
  balanced: {
    name: "균형형",
    emoji: "⚖️",
    icon: BookOpen,
    color: "bg-green-500",
    description: "혼자 공부하는 것과 함께 배우는 것의 균형을 잘 맞춰요. 체계적인 커리큘럼 안에서 자율성도 챙기는 학원이 좋아요.",
    characteristics: [
      "상황에 따라 유연하게 학습해요",
      "그룹 수업과 자습을 병행해요",
      "피드백을 잘 수용해요",
    ],
    academyTags: ["체계적 커리큘럼", "소수정예", "학습 피드백"],
  },
  interactive: {
    name: "소통형",
    emoji: "💬",
    icon: Users,
    color: "bg-purple-500",
    description: "선생님, 친구들과 함께 배우며 성장해요. 활발한 질의응답과 토론이 있는 학원에서 실력이 쑥쑥 늘어요.",
    characteristics: [
      "질문하는 것을 두려워하지 않아요",
      "그룹 활동에서 에너지를 얻어요",
      "설명하며 이해도가 깊어져요",
    ],
    academyTags: ["소통 중심", "토론식 수업", "그룹 스터디"],
  },
  mentored: {
    name: "밀착관리형",
    emoji: "🤝",
    icon: Sparkles,
    color: "bg-orange-500",
    description: "선생님의 세심한 케어와 체계적인 관리 속에서 최고의 성과를 내요. 1:1 맞춤 지도가 있는 학원이 찰떡이에요.",
    characteristics: [
      "구조화된 학습 환경을 선호해요",
      "정기적인 상담과 피드백이 효과적이에요",
      "명확한 목표와 방향 제시가 필요해요",
    ],
    academyTags: ["밀착관리", "1:1 맞춤", "출결관리"],
  },
};

interface Academy {
  id: string;
  name: string;
  profile_image: string | null;
  tags: string[] | null;
  subject: string;
  address: string | null;
}

const LearningStyleResult = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const prefix = useRoutePrefix();
  const { learningStyle } = location.state || { learningStyle: "balanced" };
  
  const [academies, setAcademies] = useState<Academy[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const style = styleData[learningStyle] || styleData.balanced;
  const StyleIcon = style.icon;

  useEffect(() => {
    fetchMatchingAcademies();
    saveLearningStyle();
  }, [learningStyle]);

  const saveLearningStyle = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase
          .from("profiles")
          .update({ learning_style: learningStyle })
          .eq("id", user.id);

        if (error) throw error;
      }
    } catch (error) {
      console.error("Error saving learning style:", error);
    } finally {
      setSaving(false);
    }
  };

  const fetchMatchingAcademies = async () => {
    try {
      // Fetch academies that have matching tags
      const { data, error } = await supabase
        .from("academies")
        .select("id, name, profile_image, tags, subject, address")
        .limit(5);

      if (error) throw error;

      // Filter and sort by matching tags
      const sortedAcademies = (data || [])
        .map(academy => {
          const matchCount = (academy.tags || []).filter(tag => 
            style.academyTags.some(styleTag => 
              tag.toLowerCase().includes(styleTag.toLowerCase())
            )
          ).length;
          return { ...academy, matchCount };
        })
        .sort((a, b) => b.matchCount - a.matchCount);

      setAcademies(sortedAcademies);
    } catch (error) {
      console.error("Error fetching academies:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: "나의 학습 성향 테스트 결과",
        text: `저는 ${style.name} 학습자예요! ${style.emoji}`,
        url: window.location.href,
      });
    } catch {
      toast({
        title: "공유 링크가 복사되었어요",
        description: "친구에게 공유해보세요!",
      });
    }
  };

  const calculateMatchScore = (academyTags: string[] | null): number => {
    if (!academyTags) return 70;
    const matchCount = academyTags.filter(tag =>
      style.academyTags.some(styleTag =>
        tag.toLowerCase().includes(styleTag.toLowerCase())
      )
    ).length;
    return Math.min(70 + matchCount * 10, 98);
  };

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto min-h-screen max-w-lg bg-white pb-28">
        <AppHeader
          title="테스트 결과"
          trailing={
            <button
              type="button"
              aria-label="공유"
              onClick={handleShare}
              className="flex h-11 w-11 items-center justify-center text-app-gray-800"
            >
              <Share2 className="h-5 w-5" strokeWidth={1.75} />
            </button>
          }
        />

        <main>
          {/* 큰 제목 + 설명 + 일러스트 (앱 가입 완료 화면 구성) */}
          <section className="px-6 pt-6">
            <h2 className="text-headline-main font-semibold text-app-text">
              {style.name} 학습자 {style.emoji}
            </h2>
            <p className="mt-2 text-body-sm text-app-gray-600">
              우리 아이와 찰떡궁합인 학원을 찾았어요!
            </p>
            <div className="flex justify-center px-[38px] py-6">
              <img src={booksImage} alt="" className="h-[180px] object-contain" />
            </div>
            <p className="text-body-md text-app-gray-800">{style.description}</p>

            <h4 className="mt-6 text-title-md font-semibold text-app-gray-900">특징</h4>
            <ul className="mt-3 space-y-2">
              {style.characteristics.map((char, i) => (
                <li key={i} className="flex items-start gap-2 text-body-md text-app-gray-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-app-green2" />
                  {char}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-1">
              {style.academyTags.map((tag) => (
                <AppTag key={tag} tone="mint" className="text-body-sm">
                  #{tag}
                </AppTag>
              ))}
            </div>
          </section>

          <div className="mt-6 h-2 bg-app-gray-50" />

          {/* 추천 학원 */}
          <section className="pt-6">
            <div className="flex items-center gap-1.5 px-5 pb-1">
              <StyleIcon className="h-5 w-5 text-app-green2" strokeWidth={1.75} />
              <h3 className="text-title-lg font-semibold text-app-gray-900">
                내 성향과 일치하는 우리 동네 학원
              </h3>
            </div>

            {loading ? (
              <div>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex animate-pulse items-start px-5 py-3">
                    <div className="h-[82px] w-[82px] shrink-0 rounded-xl bg-app-gray-100" />
                    <div className="ml-2 flex-1 space-y-2.5 pt-1">
                      <div className="h-4 w-24 rounded bg-app-gray-100" />
                      <div className="h-3 w-32 rounded bg-app-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : academies.length === 0 ? (
              <EmptyState message="아직 등록된 학원이 없어요" className="py-12" />
            ) : (
              <div>
                {academies.map((academy) => (
                  <div
                    key={academy.id}
                    className="flex cursor-pointer items-start px-5 py-3"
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
                        <BookOpen className="h-8 w-8 text-app-gray-400" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="ml-2 min-w-0 flex-1">
                      <div className="flex items-center">
                        <h4 className="truncate text-title-md font-medium text-app-text">
                          {academy.name}
                        </h4>
                        <span className="ml-1.5 shrink-0 text-body-sm text-app-gray-600">
                          {academy.subject}
                        </span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        <span className="rounded bg-app-mint px-2 py-0.5 text-body-sm font-medium text-app-primary-dark">
                          {calculateMatchScore(academy.tags)}% 일치
                        </span>
                      </div>
                      {academy.address && (
                        <p className="mt-2.5 truncate text-body-sm text-app-gray-800">
                          {academy.address}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      <AppBottomBar>
        <Button className="w-full" size="lg" onClick={() => navigate(`${prefix}/home`)}>
          <Home className="mr-2 h-4 w-4" />
          홈으로 돌아가기
        </Button>
      </AppBottomBar>
    </div>
  );
};

export default LearningStyleResult;