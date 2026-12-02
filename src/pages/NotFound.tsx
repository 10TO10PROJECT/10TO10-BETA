import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { SearchX } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-white px-6 pb-6">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <SearchX className="h-12 w-12 text-app-green2" strokeWidth={1.75} />
          <h1 className="mt-4 text-title-lg font-semibold text-app-gray-900">페이지를 찾을 수 없어요</h1>
          <p className="mt-2 text-body-md text-app-gray-600">
            주소가 잘못되었거나 삭제된 페이지예요.
          </p>
        </div>
        <a
          href="/"
          className="flex h-12 w-full items-center justify-center rounded-md bg-app-green2 text-title-md font-medium text-white"
        >
          홈으로 돌아가기
        </a>
      </div>
    </div>
  );
};

export default NotFound;
