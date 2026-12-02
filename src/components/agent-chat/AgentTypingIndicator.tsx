import { cn } from "@/lib/utils";
import { AgentAvatar } from "@/components/app/agent/AgentAvatar";

export function AgentTypingIndicator({ className }: { className?: string }) {
  return (
    <div className={cn("flex max-w-full items-start gap-2 animate-fade-up", className)}>
      <AgentAvatar />
      <div className="inline-flex items-center gap-1 rounded-xl rounded-tl-[4px] border border-app-gray-200 bg-white px-3.5 py-3.5">
        <span className="h-1.5 w-1.5 rounded-full bg-app-green2 animate-typing-dot" />
        <span className="h-1.5 w-1.5 rounded-full bg-app-green2 animate-typing-dot [animation-delay:0.2s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-app-green2 animate-typing-dot [animation-delay:0.4s]" />
      </div>
    </div>
  );
}
