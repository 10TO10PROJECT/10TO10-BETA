export function AcademyCardsSkeleton() {
  return (
    <div className="ml-11 flex w-[230px] flex-col gap-1.5 rounded-xl rounded-tl-[4px] border border-app-gray-200 bg-white p-3.5">
      <div className="h-2.5 w-[90%] animate-shimmer rounded bg-gradient-to-r from-app-gray-50 via-app-gray-100 to-app-gray-50 bg-[length:200%_100%]" />
      <div className="h-2.5 w-[70%] animate-shimmer rounded bg-gradient-to-r from-app-gray-50 via-app-gray-100 to-app-gray-50 bg-[length:200%_100%]" />
      <div className="h-2.5 w-[50%] animate-shimmer rounded bg-gradient-to-r from-app-gray-50 via-app-gray-100 to-app-gray-50 bg-[length:200%_100%]" />
    </div>
  );
}
