import { Button } from "@/components/ui/button";
import type { AgentErrorCode } from "@/types/agentChat";
import { ERROR_MESSAGES } from "@/lib/agentChatErrors";

interface AgentErrorCardProps {
  code: AgentErrorCode;
  detail?: string;
  onRetry: () => void;
  onReset: () => void;
  retryDisabled?: boolean;
  retryCountdown?: number | null;
  maxRetriesReached?: boolean;
}

export function AgentErrorCard({
  code,
  detail,
  onRetry,
  onReset,
  retryDisabled,
  retryCountdown,
  maxRetriesReached,
}: AgentErrorCardProps) {
  const { title, body } = ERROR_MESSAGES[code];
  const detailText =
    detail && detail !== code && !body.includes(detail) ? detail : undefined;

  return (
    <div className="max-w-[270px] rounded-xl rounded-tl-[4px] border border-app-error bg-app-error-bg p-3.5">
      <p className="mb-1 text-body-md font-semibold text-app-error">{title}</p>
      <p className="mb-2.5 text-body-sm text-app-gray-800">{body}</p>
      {detailText && (
        <p className="mb-2.5 break-all font-mono text-caption-md text-app-gray-600">
          {detailText}
        </p>
      )}
      <div className="flex gap-1.5">
        {!maxRetriesReached && (
          <Button
            size="sm"
            className="h-8 px-3 text-body-sm"
            onClick={onRetry}
            disabled={retryDisabled || (retryCountdown != null && retryCountdown > 0)}
          >
            {retryCountdown != null && retryCountdown > 0
              ? `${retryCountdown}초 후 재시도`
              : "다시 시도"}
          </Button>
        )}
        {(maxRetriesReached || code === "SESSION_EXPIRED" || code === "AUTH_REQUIRED") && (
          <Button
            size="sm"
            variant="secondary"
            className="h-8 px-3 text-body-sm"
            onClick={onReset}
          >
            처음으로
          </Button>
        )}
        {!maxRetriesReached && code !== "SESSION_EXPIRED" && code !== "AUTH_REQUIRED" && (
          <Button
            size="sm"
            variant="secondary"
            className="h-8 px-3 text-body-sm"
            onClick={onReset}
          >
            처음으로
          </Button>
        )}
      </div>
    </div>
  );
}
