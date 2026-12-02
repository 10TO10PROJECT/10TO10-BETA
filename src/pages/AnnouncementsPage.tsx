import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { ChevronRight } from "lucide-react";
import AppHeader from "@/components/app/AppHeader";
import EmptyState from "@/components/app/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import BottomNavigation from "@/components/BottomNavigation";
import StudentBottomNavigation from "@/components/StudentBottomNavigation";

interface Announcement {
  id: string;
  title: string;
  content: string;
  created_at: string;
  priority: number | null;
}

const AnnouncementsPage = () => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const isStudent = prefix === "/s";
  
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const { data, error } = await supabase
          .from("announcements")
          .select("id, title, content, created_at, priority")
          .eq("is_active", true)
          .order("priority", { ascending: false })
          .order("created_at", { ascending: false });

        if (error) throw error;
        setAnnouncements(data || []);
      } catch (error) {
        console.error("Error fetching announcements:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnnouncements();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* Header */}
      <AppHeader title="공지사항" />

      {/* Main Content */}
      <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-lg bg-white">
        {loading ? (
          <div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="mx-5 border-b border-app-gray-100 py-5">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="mt-2 h-4 w-1/4" />
              </div>
            ))}
          </div>
        ) : announcements.length === 0 ? (
          <EmptyState
            className="py-24"
            title="공지사항이 없습니다"
            message="새로운 공지사항이 등록되면 알려드릴게요"
          />
        ) : (
          <ul>
            {announcements.map((announcement) => (
              <li key={announcement.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-5 py-5 text-left active:bg-app-gray-50"
                  onClick={() => setSelectedAnnouncement(announcement)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-title-md text-app-gray-900">{announcement.title}</p>
                    <p className="mt-1.5 text-body-md text-app-gray-500">
                      {formatDate(announcement.created_at)}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-app-gray-600" />
                </button>
                <div className="mx-6 h-px bg-app-gray-100" />
              </li>
            ))}
          </ul>
        )}
      </main>

      {/* Announcement Detail Dialog */}
      <Dialog
        open={!!selectedAnnouncement}
        onOpenChange={() => setSelectedAnnouncement(null)}
      >
        <DialogContent className="max-h-[80vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-left text-title-lg font-semibold text-app-gray-900">
              {selectedAnnouncement?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-body-sm text-app-gray-500">
              {selectedAnnouncement && formatDate(selectedAnnouncement.created_at)}
            </p>
            <p className="whitespace-pre-wrap text-body-md text-app-gray-800">
              {selectedAnnouncement?.content}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {isStudent ? <StudentBottomNavigation /> : <BottomNavigation />}
    </div>
  );
};

export default AnnouncementsPage;
