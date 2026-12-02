import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Megaphone, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Announcement {
  id: string;
  title: string;
  content: string;
}

const AnnouncementBanner = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const { data, error } = await supabase
          .from('announcements')
          .select('id, title, content')
          .eq('is_active', true)
          .order('priority', { ascending: false })
          .order('created_at', { ascending: false });

        if (error) throw error;
        setAnnouncements(data || []);
      } catch (error) {
        console.error('Error fetching announcements:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnnouncements();
  }, []);

  const visibleAnnouncements = announcements.filter(a => !dismissed.has(a.id));

  if (loading || visibleAnnouncements.length === 0) {
    return null;
  }

  const currentAnnouncement = visibleAnnouncements[currentIndex % visibleAnnouncements.length];

  const handleDismiss = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDismissed(prev => new Set([...prev, id]));
    if (currentIndex >= visibleAnnouncements.length - 1) {
      setCurrentIndex(0);
    }
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(prev => 
      prev === 0 ? visibleAnnouncements.length - 1 : prev - 1
    );
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(prev => 
      (prev + 1) % visibleAnnouncements.length
    );
  };

  return (
    <>
      <div 
        className="relative cursor-pointer rounded-xl bg-app-mint px-3 py-2.5"
        onClick={() => setSelectedAnnouncement(currentAnnouncement)}
      >
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-white">
            <Megaphone className="h-3.5 w-3.5 text-app-primary-dark" />
          </div>
          <h4 className="flex-1 truncate text-body-md font-medium text-app-text">
            {currentAnnouncement.title}
          </h4>
          {visibleAnnouncements.length > 1 && (
            <div className="flex items-center gap-0.5 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 text-app-gray-600"
                onClick={handlePrev}
              >
                <ChevronLeft className="w-3 h-3" />
              </Button>
              <span className="min-w-[24px] text-center text-caption-ss font-medium text-app-gray-600">
                {(currentIndex % visibleAnnouncements.length) + 1}/{visibleAnnouncements.length}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 text-app-gray-600"
                onClick={handleNext}
              >
                <ChevronRight className="w-3 h-3" />
              </Button>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 flex-shrink-0 text-app-gray-600"
            onClick={(e) => handleDismiss(e, currentAnnouncement.id)}
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      </div>

      <Dialog open={!!selectedAnnouncement} onOpenChange={() => setSelectedAnnouncement(null)}>
        <DialogContent className="max-w-md rounded-[20px] p-5">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-left text-[18px] leading-[26px] tracking-[-0.4px] font-semibold text-app-gray-900">
              <Megaphone className="h-5 w-5 shrink-0 text-app-primary-dark" />
              {selectedAnnouncement?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2">
            <p className="whitespace-pre-wrap text-body-md text-app-gray-800">
              {selectedAnnouncement?.content}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AnnouncementBanner;
