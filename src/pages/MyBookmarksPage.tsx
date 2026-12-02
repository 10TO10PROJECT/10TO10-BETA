import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import BottomNavigation from "@/components/BottomNavigation";
import AppHeader from "@/components/app/AppHeader";
import { Button } from "@/components/ui/button";
import { Building2, Heart } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type Bookmark = Database["public"]["Tables"]["bookmarks"]["Row"];
type Academy = Database["public"]["Tables"]["academies"]["Row"];

interface BookmarkWithAcademy extends Bookmark {
  academy?: Academy;
}

const MyBookmarksPage = () => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [bookmarks, setBookmarks] = useState<BookmarkWithAcademy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookmarks = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setLoading(false);
        return;
      }

      try {
        const { data: bookmarkData, error: bookmarkError } = await supabase
          .from("bookmarks")
          .select("*")
          .eq("user_id", session.user.id);

        if (bookmarkError) throw bookmarkError;

        if (bookmarkData && bookmarkData.length > 0) {
          const academyIds = bookmarkData.map(b => b.academy_id);
          const { data: academyData } = await supabase
            .from("academies")
            .select("*")
            .in("id", academyIds);

          const bookmarksWithAcademies = bookmarkData.map(bookmark => ({
            ...bookmark,
            academy: academyData?.find(a => a.id === bookmark.academy_id)
          }));

          setBookmarks(bookmarksWithAcademies);
        } else {
          setBookmarks([]);
        }
      } catch (error) {
        console.error("Error fetching bookmarks:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookmarks();
  }, []);

  const removeBookmark = async (bookmarkId: string) => {
    try {
      const { error } = await supabase
        .from("bookmarks")
        .delete()
        .eq("id", bookmarkId);

      if (error) throw error;

      setBookmarks(prev => prev.filter(b => b.id !== bookmarkId));
      toast.success("찜 목록에서 삭제되었습니다");
    } catch (error) {
      console.error("Error removing bookmark:", error);
      toast.error("삭제에 실패했습니다");
    }
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* Header */}
      <AppHeader title="찜한 학원" />

      {/* Main Content */}
      <main className="max-w-lg mx-auto">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-app-green2" />
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-24 text-center">
            <p className="text-body-md text-app-gray-500">찜한 학원이 없어요.</p>
            <Button
              variant="secondary"
              className="mt-6"
              onClick={() => navigate(`${prefix}/explore`)}
            >
              학원 둘러보기
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-app-gray-100">
            {bookmarks.map((bookmark) => (
              <li
                key={bookmark.id}
                className="flex cursor-pointer items-start py-5 pl-5 pr-3 active:bg-app-gray-50"
                onClick={() => navigate(`${prefix}/academy/${bookmark.academy_id}`)}
              >
                <div className="flex h-[92px] w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-app-gray-100">
                  {bookmark.academy?.profile_image ? (
                    <img
                      src={bookmark.academy.profile_image}
                      alt={bookmark.academy.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-8 w-8 text-app-gray-300" />
                  )}
                </div>
                <div className="ml-4 min-w-0 flex-1">
                  <h4 className="truncate text-title-lg font-medium text-app-gray-900">
                    {bookmark.academy?.name || "학원"}
                    {bookmark.academy?.subject && (
                      <span className="ml-2 text-body-md font-normal text-app-gray-500">
                        {bookmark.academy.subject}
                      </span>
                    )}
                  </h4>
                  {bookmark.academy?.tags && bookmark.academy.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {bookmark.academy.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-app-gray-50 px-2.5 py-1 text-body-md text-app-gray-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {bookmark.academy?.address && (
                    <p className="mt-2 truncate text-body-md text-app-gray-500">
                      {bookmark.academy.address}
                    </p>
                  )}
                </div>
                <button
                  aria-label="찜 해제"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeBookmark(bookmark.id);
                  }}
                  className="flex h-12 w-12 shrink-0 items-center justify-center"
                >
                  <Heart className="h-[26px] w-[26px] fill-app-error-strong text-app-error-strong" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      <BottomNavigation />
    </div>
  );
};

export default MyBookmarksPage;
