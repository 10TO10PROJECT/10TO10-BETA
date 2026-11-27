import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";

export const AGENT_SHORTCUTS = [
  {
    label: "🏫 학원 추천",
    message: "우리 아이에게 맞는 학원 추천해줘",
  },
  {
    label: "📣 설명회",
    message: "지금 신청 가능한 설명회 알려줘",
  },
  {
    label: "📅 일정 정리",
    message: "이번 주 일정 정리해줘",
  },
  {
    label: "💬 상담 예약",
    message: "상담 예약하고 싶어",
  },
] as const;

interface AgentHeroCardProps {
  role?: "parent" | "student";
}

const AgentHeroCard = ({ role = "parent" }: AgentHeroCardProps) => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const agentPath = `${prefix}/agent`;

  const openAgent = (opts?: { initialMessage?: string; focusInput?: boolean }) => {
    navigate(agentPath, {
      state: {
        initialMessage: opts?.initialMessage,
        focusInput: opts?.focusInput ?? false,
      },
    });
  };

  return (
    <div className="rounded-xl bg-gradient-to-br from-app-main to-app-blue p-4 text-app-text">
      <p className="mb-3 text-body-md font-semibold">
        {role === "student" ? "무엇을 도와줄까요?" : "무엇을 도와드릴까요?"}
      </p>

      <button
        type="button"
        onClick={() => openAgent({ focusInput: true })}
        className="mb-3 flex h-11 w-full items-center gap-2 rounded-lg bg-white/80 px-3.5 text-left text-body-md text-app-gray-500 transition-colors hover:bg-white/90"
      >
        <Search className="h-4 w-4 shrink-0 text-app-gray-500" />
        <span>학원, 설명회 뭐든 물어보세요</span>
      </button>

      <div className="grid grid-cols-2 gap-2">
        {AGENT_SHORTCUTS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => openAgent({ initialMessage: chip.message })}
            className="rounded-lg bg-white/60 px-2.5 py-2 text-center text-body-sm font-semibold text-app-text active:bg-white/80"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default AgentHeroCard;
