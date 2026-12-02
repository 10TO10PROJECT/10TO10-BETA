import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import AppTag from "@/components/app/AppTag";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { PARENT_TEST_QUESTIONS, getTagLabel } from "@/lib/tagDictionary";
import { cn } from "@/lib/utils";

const PreferenceTest = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const prefix = useRoutePrefix();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) {
        toast.error("로그인이 필요합니다");
        const redirect = location.pathname + location.search;
        navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
        return;
      }
      setUser(session.user);
    });
  }, [navigate]);

  const currentQuestion = PARENT_TEST_QUESTIONS[currentStep];
  const progress = ((currentStep + 1) / PARENT_TEST_QUESTIONS.length) * 100;
  const isLastStep = currentStep === PARENT_TEST_QUESTIONS.length - 1;

  const handleSelect = (tagKey: string) => {
    const category = currentQuestion.category;
    const currentAnswers = answers[category] || [];

    if (currentQuestion.multiSelect) {
      if (currentAnswers.includes(tagKey)) {
        // Deselect
        setAnswers({
          ...answers,
          [category]: currentAnswers.filter(k => k !== tagKey)
        });
      } else {
        // Select (check max limit)
        const maxSelect = currentQuestion.maxSelect || 999;
        if (currentAnswers.length < maxSelect) {
          setAnswers({
            ...answers,
            [category]: [...currentAnswers, tagKey]
          });
        }
      }
    } else {
      // Single select
      setAnswers({
        ...answers,
        [category]: [tagKey]
      });
    }
  };

  const isSelected = (tagKey: string) => {
    const category = currentQuestion.category;
    return (answers[category] || []).includes(tagKey);
  };

  const canProceed = () => {
    if (!currentQuestion.required) return true;
    const category = currentQuestion.category;
    return (answers[category] || []).length > 0;
  };

  const handleNext = () => {
    if (!canProceed() && currentQuestion.required) {
      toast.error("필수 항목을 선택해주세요");
      return;
    }
    if (isLastStep) {
      handleSubmit();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    } else {
      navigate(-1);
    }
  };

  const handleSkip = () => {
    if (!currentQuestion.required) {
      if (isLastStep) {
        handleSubmit();
      } else {
        setCurrentStep(prev => prev + 1);
      }
    }
  };

  const handleSubmit = async () => {
    if (!user) return;

    setIsSubmitting(true);
    try {
      // Collect all selected tags
      const profileTags: string[] = Object.values(answers).flat();

      // Update profile with tags
      const { error } = await supabase
        .from("profiles")
        .update({ profile_tags: profileTags })
        .eq("id", user.id);

      if (error) throw error;

      toast.success("테스트가 완료되었습니다!");
      navigate(`${prefix}/preference-result`, { state: { profileTags } });
    } catch (error) {
      console.error("Error saving preferences:", error);
      toast.error("저장에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!currentQuestion) return null;

  return (
    <div className="flex min-h-screen min-h-dvh flex-col bg-app-shell">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col bg-white">
        {/* 뒤로가기만 있는 상단 바 (앱 SignupBackAppBar) */}
        <header className="flex h-14 shrink-0 items-center justify-between px-1">
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={handleBack}
            className="flex h-11 w-11 items-center justify-center text-app-gray-800"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
          <span className="pr-5 text-body-sm font-medium tabular-nums text-app-gray-600">
            {currentStep + 1}/{PARENT_TEST_QUESTIONS.length}
          </span>
        </header>

        <main className="flex flex-1 flex-col px-6 pb-[35px] pt-1.5">
          {/* 진행률 바 */}
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="h-2 overflow-hidden rounded bg-app-gray-50"
          >
            <div
              className="h-full rounded bg-app-main transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Question */}
          <div className="mt-8">
            <AppTag>{currentQuestion.id}</AppTag>
            <h1 className="mt-2 text-headline-main font-semibold text-app-text">
              {currentQuestion.question}
            </h1>
            {currentQuestion.description && (
              <p className="mt-2 text-body-sm text-app-gray-600">
                {currentQuestion.description}
              </p>
            )}
          </div>

          {/* Options */}
          <div className="mt-10 grid gap-3">
            {currentQuestion.options.map((option) => {
              const selected = isSelected(option.key);
              return (
                <button
                  type="button"
                  key={option.key}
                  aria-pressed={selected}
                  className={cn(
                    "flex min-h-11 items-center justify-center rounded-lg border px-4 py-3 text-center transition-colors duration-150",
                    selected
                      ? "border-app-green2 bg-app-green2/[0.12]"
                      : "border-app-gray-100 bg-white"
                  )}
                  onClick={() => handleSelect(option.key)}
                >
                  <span className={selected ? "text-body-md text-app-green2" : "text-body-md text-app-gray-300"}>
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected summary for multi-select */}
          {currentQuestion.multiSelect && (answers[currentQuestion.category] || []).length > 0 && (
            <div className="mt-6 rounded-xl bg-app-gray-50 p-4">
              <p className="mb-2 text-body-sm text-app-gray-600">선택됨:</p>
              <div className="flex flex-wrap gap-2">
                {(answers[currentQuestion.category] || []).map(tagKey => (
                  <AppTag key={tagKey} tone="mint">
                    {getTagLabel(tagKey)}
                  </AppTag>
                ))}
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="mt-auto flex gap-3 pt-8">
            {!currentQuestion.required && (
              <button
                type="button"
                onClick={handleSkip}
                className="h-12 flex-1 rounded-md bg-app-green2/[0.12] text-title-md font-medium text-app-green2 disabled:opacity-50"
                disabled={isSubmitting}
              >
                {currentQuestion.skipLabel || "건너뛰기"}
              </button>
            )}
            <Button
              onClick={handleNext}
              size="lg"
              className="flex-1 px-4"
              disabled={!canProceed() || isSubmitting}
            >
              {isSubmitting ? "저장 중..." : isLastStep ? "결과 보기" : "다음"}
            </Button>
          </div>
        </main>
      </div>
    </div>
  );
};

export default PreferenceTest;
