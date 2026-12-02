import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, MoreHorizontal, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { MAX_RETRY_COUNT, useAgentChatSession } from "@/hooks/useAgentChatSession";
import { ProfileTagStrip } from "@/components/agent-chat/ProfileTagStrip";
import { SessionWarnBanner } from "@/components/agent-chat/SessionWarnBanner";
import { AgentChatMessageList } from "@/components/agent-chat/AgentChatMessage";
import { AgentTypingIndicator } from "@/components/agent-chat/AgentTypingIndicator";
import { AcademyCardsSkeleton } from "@/components/agent-chat/AcademyCardsSkeleton";
import { AgentChatInput } from "@/components/agent-chat/AgentChatInput";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface ChatSurfaceProps {
  profileTags?: string[];
  title?: string;
  initialMessage?: string;
  autoFocus?: boolean;
  showPreferenceMenu?: boolean;
}

export function ChatSurface({
  profileTags = [],
  title = "AI 도우미",
  initialMessage,
  autoFocus = false,
  showPreferenceMenu = false,
}: ChatSurfaceProps) {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    sessionId,
    messages,
    phase,
    turnsRemaining,
    showSessionWarn,
    sessionCountdown,
    inputDisabled,
    inputPlaceholder,
    consumedQuickReplyIds,
    expandedCardIds,
    retryCount,
    rateLimitCountdown,
    sendTurn,
    sendQuickReply,
    retryLastTurn,
    resetSession,
    toggleCardExpand,
  } = useAgentChatSession(profileTags, { initialMessage });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, phase]);

  const handleBack = () => {
    navigate(`${prefix}/home`);
  };

  const handleCardConsult = (_academyId: string, academyName: string) => {
    toast.success(`「${academyName}」 상담 신청으로 이동합니다.`);
  };

  const handleCardViewDetail = (academyId: string) => {
    navigate(`${prefix}/academy/${academyId}`, {
      state: { from: "chat", session_id: sessionId },
    });
  };

  const isLoading = phase === "loading";
  const isTyping = phase === "typing";
  const isSessionLimit = phase === "session_limit";

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-app-gray-100">
        {/* 헤더 (앱 채팅방과 같은 형태) */}
        <header className="sticky top-0 z-40 flex shrink-0 items-center border-b border-app-gray-200 bg-app-gray-100 pb-2.5 pl-2 pr-2 pt-2">
          <button
            type="button"
            onClick={handleBack}
            aria-label="뒤로"
            className="flex h-11 w-11 shrink-0 items-center justify-center text-app-gray-700"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
          <h1 className="ml-0.5 min-w-0 flex-1 truncate text-title-lg font-semibold text-app-gray-900">
            {title}
          </h1>
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center text-app-gray-700"
              onClick={resetSession}
              title="새 대화 시작"
              aria-label="새 대화 시작"
            >
              <RefreshCw className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="더보기"
                  className="flex h-11 w-11 items-center justify-center text-app-gray-700"
                >
                  <MoreHorizontal className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {showPreferenceMenu && (
                  <DropdownMenuItem onClick={() => navigate(`${prefix}/preference-test`)}>
                    선호도 테스트 다시하기
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => navigate(`${prefix}/explore`)}>
                  탐색으로 이동
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleBack}>홈으로</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <ProfileTagStrip profileTags={profileTags} />

        {showSessionWarn && (
          <SessionWarnBanner countdown={sessionCountdown} turnsRemaining={turnsRemaining} />
        )}

        <main className="flex-1 overflow-y-auto px-4 py-4">
          <div className="space-y-4">
            {isLoading && (
              profileTags.length === 0 ? (
                <AgentTypingIndicator />
              ) : (
                <>
                  <AgentTypingIndicator />
                  <AcademyCardsSkeleton />
                </>
              )
            )}

            <AgentChatMessageList
              messages={messages}
              consumedQuickReplyIds={consumedQuickReplyIds}
              expandedCardIds={expandedCardIds}
              onQuickReplySelect={sendQuickReply}
              onToggleCard={toggleCardExpand}
              onCardConsult={handleCardConsult}
              onCardViewDetail={handleCardViewDetail}
              onRetry={retryLastTurn}
              onReset={resetSession}
              retryDisabled={isTyping}
              retryCountdown={rateLimitCountdown}
              maxRetriesReached={retryCount >= MAX_RETRY_COUNT}
            />

            {isTyping && <AgentTypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        </main>

        {isSessionLimit && (
          <div className="shrink-0 border-t border-app-gray-100 bg-white px-5 py-3">
            <Button size="lg" className="w-full gap-2" onClick={resetSession}>
              <Sparkles className="h-4 w-4" />
              새 대화 시작
            </Button>
          </div>
        )}

        <AgentChatInput
          placeholder={inputPlaceholder}
          disabled={inputDisabled}
          onSend={sendTurn}
          autoFocus={autoFocus}
        />
      </div>
    </div>
  );
}
