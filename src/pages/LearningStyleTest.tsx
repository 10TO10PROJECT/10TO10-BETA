import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import AppTag from "@/components/app/AppTag";
import { ChevronLeft, Sparkles } from "lucide-react";

interface Question {
  id: number;
  question: string;
  optionA: string;
  optionB: string;
}

const questions: Question[] = [
  {
    id: 1,
    question: "모르는 문제가 생겼을 때 자녀는?",
    optionA: "스스로 끝까지 풀어본다",
    optionB: "바로 선생님께 질문한다",
  },
  {
    id: 2,
    question: "더 선호하는 학습 분위기는?",
    optionA: "조용한 독서실 스타일",
    optionB: "활기찬 강의실 스타일",
  },
  {
    id: 3,
    question: "학원의 관리 방식 중 중요한 것은?",
    optionA: "꼼꼼한 학습 피드백",
    optionB: "엄격한 출결 및 숙제 검사",
  },
  {
    id: 4,
    question: "시험 점수가 낮게 나왔을 때?",
    optionA: "혼자 오답 정리하며 복습",
    optionB: "선생님과 1:1 보충 수업",
  },
];

type Answer = "A" | "B";

const LearningStyleTest = () => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const progress = ((currentQuestion + 1) / questions.length) * 100;

  const handleAnswer = (answer: Answer) => {
    const newAnswers = [...answers, answer];
    setAnswers(newAnswers);

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      // Last question answered, show analyzing animation
      setIsAnalyzing(true);
      
      // Determine learning style based on answers
      const aCount = newAnswers.filter(a => a === "A").length;
      let learningStyle: string;
      
      if (aCount >= 3) {
        learningStyle = "self_directed"; // 자기주도형
      } else if (aCount === 2 && newAnswers[0] === "A") {
        learningStyle = "balanced"; // 균형형
      } else if (aCount === 2) {
        learningStyle = "interactive"; // 소통형
      } else {
        learningStyle = "mentored"; // 밀착관리형
      }

      // Navigate to result after animation
      setTimeout(() => {
        navigate(`${prefix}/learning-style-result`, { 
          state: { 
            learningStyle,
            answers: newAnswers 
          } 
        });
      }, 2500);
    }
  };

  const handleBack = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
      setAnswers(answers.slice(0, -1));
    } else {
      navigate(-1);
    }
  };

  if (isAnalyzing) {
    return (
      <div className="flex min-h-screen min-h-dvh flex-col bg-app-shell">
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center bg-white px-6">
          <div className="relative h-24 w-24">
            <div className="absolute inset-0 rounded-full border-4 border-app-primary-70 animate-ping" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-app-mint animate-pulse">
              <Sparkles className="h-11 w-11 text-app-green2" strokeWidth={1.75} />
            </div>
          </div>
          <h2 className="mt-8 text-headline font-semibold text-app-text">성향 분석 중...</h2>
          <p className="mt-2 text-center text-body-md text-app-gray-600">
            답변을 바탕으로 최적의 학원 유형을 찾고 있어요
          </p>
          <div className="mt-6 flex justify-center gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-2 w-2 rounded-full bg-app-main animate-bounce"
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const question = questions[currentQuestion];
  const options: { answer: Answer; label: string }[] = [
    { answer: "A", label: question.optionA },
    { answer: "B", label: question.optionB },
  ];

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
            {currentQuestion + 1}/{questions.length}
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

          <div className="mt-8">
            <AppTag>Q{question.id}</AppTag>
            <h1 className="mt-2 text-headline-main font-semibold text-app-text">
              {question.question}
            </h1>
            <p className="mt-2 text-body-sm text-app-gray-600">
              직감적으로 더 가까운 답을 선택해주세요
            </p>
          </div>

          {/* 선택지: 누르면 바로 다음 문항으로 넘어간다 */}
          <div className="mt-10 grid gap-3">
            {options.map((option) => (
              <button
                type="button"
                key={option.answer}
                onClick={() => handleAnswer(option.answer)}
                className="flex min-h-11 items-center gap-3 rounded-lg border border-app-gray-100 bg-white px-4 py-3 text-left transition-colors duration-150 hover:border-app-green2 hover:bg-app-green2/[0.12] active:border-app-green2 active:bg-app-green2/[0.12]"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-app-mint text-body-sm font-semibold text-app-primary-dark">
                  {option.answer}
                </span>
                <span className="text-body-md text-app-gray-800">{option.label}</span>
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};

export default LearningStyleTest;