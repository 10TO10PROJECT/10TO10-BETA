import { useState, useEffect } from "react";
import { Image as ImageIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRegion } from "@/contexts/RegionContext";
import BottomNavigation from "@/components/BottomNavigation";
import AppHeader from "@/components/app/AppHeader";
import EmptyState from "@/components/app/EmptyState";
import emptyEventImage from "@/assets/app/home/event-no.png";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface FeedPost {
  id: string;
  title: string;
  body: string | null;
  image_url: string | null;
  created_at: string;
  type: string;
  academy: {
    id: string;
    name: string;
    profile_image: string | null;
  };
  seminar?: {
    id: string;
    date: string;
    location: string | null;
  } | null;
}

const EventsPage = () => {
  const navigate = useNavigate();
  const { selectedRegion } = useRegion();
  const [events, setEvents] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("feed_posts")
          .select(`
            id,
            title,
            body,
            image_url,
            created_at,
            type,
            target_regions,
            academy:academies!inner (
              id,
              name,
              profile_image
            ),
            seminar:seminars (
              id,
              date,
              location
            )
          `)
          .eq("type", "event")
          .order("created_at", { ascending: false });

        if (error) throw error;

        // Filter by target_regions
        const filtered = (data || []).filter((post: any) => {
          const regions = post.target_regions || [];
          return regions.includes(selectedRegion);
        });

        setEvents(filtered.map((p: any) => ({
          id: p.id,
          title: p.title,
          body: p.body,
          image_url: p.image_url,
          created_at: p.created_at,
          type: p.type,
          academy: {
            id: p.academy.id,
            name: p.academy.name,
            profile_image: p.academy.profile_image,
          },
          seminar: p.seminar ? {
            id: p.seminar.id,
            date: p.seminar.date,
            location: p.seminar.location,
          } : null,
        })));
      } catch (error) {
        console.error("Error fetching events:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [selectedRegion]);

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* Header */}
      <AppHeader title="이벤트" />

      {/* Main Content */}
      <main className="max-w-lg mx-auto">
        {loading ? (
          <div className="px-5 pt-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex animate-pulse gap-5 py-4">
                <div className="h-[93px] w-[93px] shrink-0 rounded-[10px] bg-app-gray-100" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-4 w-12 rounded-xl bg-app-gray-100" />
                  <div className="h-4 w-3/4 rounded bg-app-gray-100" />
                  <div className="h-3 w-1/2 rounded bg-app-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            image={emptyEventImage}
            title="이벤트가 없어요"
            message="새로운 소식으로 금방 찾아올게요."
            className="pt-24"
          />
        ) : (
          <div className="pt-6">
            <h2 className="px-5 text-title-lg font-semibold text-app-gray-900">진행 중인 이벤트</h2>
            <ul className="mt-3">
              {events.map((event, index) => (
                <li key={event.id}>
                  {index > 0 && <div className="mx-5 h-px bg-app-gray-100" />}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/community?post=${event.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") navigate(`/community?post=${event.id}`);
                    }}
                    className="flex cursor-pointer items-start gap-5 px-5 py-4 active:bg-app-gray-50"
                  >
                    <div className="flex h-[93px] w-[93px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-app-gray-100">
                      {event.image_url ? (
                        <img
                          src={event.image_url}
                          alt={event.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-7 w-7 text-app-gray-400" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-flex max-w-full items-center gap-1 rounded-xl bg-app-blue-bg px-3 py-[3px] text-body-sm font-semibold text-[#0EA3DE]">
                        {event.academy.profile_image && (
                          <img
                            src={event.academy.profile_image}
                            alt=""
                            className="h-3.5 w-3.5 rounded-full object-cover"
                          />
                        )}
                        <span className="truncate">{event.academy.name}</span>
                      </span>
                      <h3 className="mt-1 truncate text-title-md font-medium text-app-gray-900">{event.title}</h3>
                      {event.body && (
                        <p className="mt-1 truncate text-body-sm text-app-gray-600">{event.body}</p>
                      )}
                      {event.seminar && (
                        <p className="truncate text-caption-md text-app-gray-500">
                          {format(new Date(event.seminar.date), "M월 d일 (EEE)", { locale: ko })}
                          {event.seminar.location && ` · ${event.seminar.location}`}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      <BottomNavigation />
    </div>
  );
};

export default EventsPage;
