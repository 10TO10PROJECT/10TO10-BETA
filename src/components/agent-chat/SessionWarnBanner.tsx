interface SessionWarnBannerProps {
  countdown: string;
  turnsRemaining: number;
}

export function SessionWarnBanner({ countdown, turnsRemaining }: SessionWarnBannerProps) {
  return (
    <div className="shrink-0 bg-app-yellow-bg px-4 py-2.5 text-center text-body-sm font-medium text-app-gray-900">
      ⏱ 이 세션은 <b className="font-semibold">{countdown}</b> 후 자동 종료됩니다 · 남은 대화{" "}
      <b className="font-semibold">{turnsRemaining}턴</b>
    </div>
  );
}
