import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import Logo from "@/components/Logo";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import UnderlineTabs from "@/components/app/UnderlineTabs";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import { format, differenceInDays } from "date-fns";
import { ko } from "date-fns/locale";
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";

interface FeedPost {
  id: string;
  title: string;
  body: string | null;
  image_url: string | null;
  type: string;
  created_at: string;
  like_count: number;
  academy_id: string | null;
  author_id: string | null;
  academy?: {
    id: string;
    name: string;
    profile_image: string | null;
  } | null;
  author?: {
    user_name: string | null;
  } | null;
}

interface Seminar {
  id: string;
  title: string;
  description: string | null;
  date: string;
  location: string | null;
  image_url: string | null;
  capacity: number | null;
  status: string;
  academy_id: string | null;
  author_id: string | null;
  academy?: {
    id: string;
    name: string;
    profile_image: string | null;
  } | null;
  author?: {
    user_name: string | null;
  } | null;
}

const COMMUNITY_TABS = [
  { value: "feed", label: "피드" },
  { value: "seminars", label: "설명회" },
];

const LoadingView = () => (
  <div className="flex justify-center py-24">
    <Loader2 className="h-7 w-7 animate-spin text-app-green2" />
  </div>
);

const SuperAdminCommunityViewPage = () => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [seminars, setSeminars] = useState<Seminar[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("feed");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchPosts(), fetchSeminars()]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('feed_posts')
        .select(`
          id,
          title,
          body,
          image_url,
          type,
          created_at,
          like_count,
          academy_id,
          author_id,
          academy:academies(id, name, profile_image)
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const authorIds = (data || [])
        .filter(post => post.author_id && !post.academy_id)
        .map(post => post.author_id);

      let authorsMap: Record<string, string | null> = {};
      if (authorIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, user_name')
          .in('id', authorIds);

        if (profilesData) {
          authorsMap = profilesData.reduce((acc, profile) => {
            acc[profile.id] = profile.user_name;
            return acc;
          }, {} as Record<string, string | null>);
        }
      }

      setPosts((data || []).map(post => ({
        ...post,
        author: { user_name: post.author_id ? (authorsMap[post.author_id] || null) : null }
      })));
    } catch (error) {
      console.error('Error fetching posts:', error);
    }
  };

  const fetchSeminars = async () => {
    try {
      const { data, error } = await supabase
        .from('seminars')
        .select(`
          id,
          title,
          description,
          date,
          location,
          image_url,
          capacity,
          status,
          academy_id,
          author_id,
          academy:academies(id, name, profile_image)
        `)
        .eq('status', 'recruiting')
        .gte('date', new Date().toISOString().split('T')[0])
        .order('date', { ascending: true });

      if (error) throw error;

      const authorIds = (data || [])
        .filter(s => s.author_id && !s.academy_id)
        .map(s => s.author_id);

      let authorsMap: Record<string, string | null> = {};
      if (authorIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, user_name')
          .in('id', authorIds);

        if (profilesData) {
          authorsMap = profilesData.reduce((acc, profile) => {
            acc[profile.id] = profile.user_name;
            return acc;
          }, {} as Record<string, string | null>);
        }
      }

      setSeminars((data || []).map(seminar => ({
        ...seminar,
        author: { user_name: seminar.author_id ? (authorsMap[seminar.author_id] || null) : null }
      })));
    } catch (error) {
      console.error('Error fetching seminars:', error);
    }
  };

  const getDDay = (dateStr: string) => {
    const targetDate = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    targetDate.setHours(0, 0, 0, 0);
    const diff = differenceInDays(targetDate, today);
    if (diff === 0) return "D-Day";
    if (diff > 0) return `D-${diff}`;
    return "종료";
  };

  const getDisplayName = (post: FeedPost) => {
    if (post.academy_id && post.academy) {
      return post.academy.name;
    }
    return post.author?.user_name || '운영자';
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* 제목 줄 + 피드/설명회 탭 */}
      <div className="sticky top-0 z-40">
        <div className="mx-auto max-w-lg bg-white">
          <header className="flex items-center justify-between px-5 py-2.5">
            <h1 className="text-headline font-semibold text-app-text">커뮤니티</h1>
            <Logo size="sm" showText={false} />
          </header>
          <UnderlineTabs tabs={COMMUNITY_TABS} value={activeTab} onChange={setActiveTab} />
        </div>
      </div>

      <main className="mx-auto min-h-[60vh] max-w-lg bg-white">
        {activeTab === "feed" && (
          loading ? (
            <LoadingView />
          ) : posts.length === 0 ? (
            <EmptyState message="게시물이 없습니다" className="py-[120px] [&>p]:text-title-md" />
          ) : (
            <div className="divide-y divide-app-gray-100 border-b border-app-gray-100 pt-2">
              {posts.map((post) => (
                <PostListTile
                  key={post.id}
                  header={!post.academy_id ? <AppTag tone="mint">운영자</AppTag> : undefined}
                  title={post.title}
                  preview={post.body}
                  meta={
                    <PostMetaRow
                      texts={[getDisplayName(post), format(new Date(post.created_at), 'yyyy.MM.dd')]}
                      likeCount={post.like_count}
                      showCommentCount={false}
                    />
                  }
                  onClick={() => navigate(`/super/post/${post.id}`)}
                />
              ))}
            </div>
          )
        )}

        {activeTab === "seminars" && (
          loading ? (
            <LoadingView />
          ) : seminars.length === 0 ? (
            <EmptyState message="예정된 설명회가 없습니다" className="py-[120px] [&>p]:text-title-md" />
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-5 px-5 py-4">
              {seminars.map((seminar) => {
                const dDay = getDDay(seminar.date);
                const isUrgent = dDay === "D-Day" || (dDay.startsWith("D-") && parseInt(dDay.slice(2)) <= 3);

                return (
                  <div
                    key={seminar.id}
                    className="min-w-0 cursor-pointer"
                    onClick={() => navigate(`/super/seminar/${seminar.id}`)}
                  >
                    <div className="relative aspect-square overflow-hidden rounded-xl bg-app-gray-100">
                      {seminar.image_url ? (
                        <img
                          src={seminar.image_url}
                          alt={seminar.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-app-mint">
                          <span className="text-3xl">📚</span>
                        </div>
                      )}
                      <span
                        className={`absolute left-2 top-2 rounded px-2 py-0.5 text-caption-md font-semibold ${
                          isUrgent
                            ? "bg-app-error text-white"
                            : "bg-app-green2 text-white"
                        }`}
                      >
                        {dDay}
                      </span>
                    </div>
                    <div className="pt-2.5">
                      <p className="truncate text-body-sm text-app-gray-600">
                        {seminar.academy_id && seminar.academy
                          ? seminar.academy.name
                          : (seminar.author?.user_name || "운영자")}
                      </p>
                      <h4 className="mt-1 line-clamp-2 text-body-md font-medium text-app-gray-900">
                        {seminar.title}
                      </h4>
                      <p className="mt-1 text-body-sm text-app-gray-700">
                        {format(new Date(seminar.date), "M/d(EEE) a h시", { locale: ko })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </main>

      <SuperAdminBottomNavigation />
    </div>
  );
};

export default SuperAdminCommunityViewPage;
