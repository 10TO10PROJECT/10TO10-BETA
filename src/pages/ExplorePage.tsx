import { useEffect, useState, useRef } from "react";
import Logo from "@/components/Logo";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRegion, REGION_ALL } from "@/contexts/RegionContext";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import BottomNavigation from "@/components/BottomNavigation";
import AdminHeader from "@/components/AdminHeader";
import GlobalRegionSelector from "@/components/GlobalRegionSelector";
import AcademyMap from "@/components/AcademyMap";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Image as ImageIcon, School, Search, Users, X } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import clockIcon from "@/assets/app/common/clock.png";
import likeIcon from "@/assets/app/community/like.png";
import likeFilledIcon from "@/assets/app/community/like-yes.png";
import listViewIcon from "@/assets/app/explore/menu.png";
import mapViewIcon from "@/assets/app/explore/map.png";

type Academy = Database["public"]["Tables"]["academies"]["Row"] & {
  target_regions?: string[];
};

interface Seminar {
  id: string;
  title: string;
  description: string | null;
  date: string;
  location: string | null;
  capacity: number | null;
  status: "recruiting" | "closed";
  subject: string | null;
  target_grade: string | null;
  image_url?: string | null;
  academy?: {
    name: string;
    target_regions?: string[];
  };
}

const GRADE_ALL = "전체";
/** 떠 있는 하단 탭(72px + 아래 24px) 위로 시트를 올리는 높이 */
const BOTTOM_NAV_RESERVE_PX = 104;

interface MaskIconProps {
  src: string;
  className: string;
}

/** 단색 PNG 에셋을 마스크로 써서 배경색(bg-*)으로 칠한다. */
const MaskIcon = ({ src, className }: MaskIconProps) => (
  <span
    aria-hidden
    className={className}
    style={{
      WebkitMaskImage: `url(${src})`,
      maskImage: `url(${src})`,
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      maskPosition: "center",
    }}
  />
);

interface ViewToggleItemProps {
  label: string;
  icon: string;
  selected: boolean;
  onClick: () => void;
}

/** 앱 탐색의 목록/지도 토글 알약 */
const ViewToggleItem = ({ label, icon, selected, onClick }: ViewToggleItemProps) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={
      selected
        ? "flex items-center gap-1 rounded-full bg-app-mint px-3 py-1 text-body-md font-semibold text-app-green2"
        : "flex items-center gap-1 rounded-full bg-app-gray-50 px-3 py-1 text-body-md font-semibold text-app-gray-600"
    }
  >
    <MaskIcon
      src={icon}
      className={selected ? "block h-4 w-4 bg-app-green2" : "block h-4 w-4 bg-app-gray-600"}
    />
    {label}
  </button>
);

interface AcademyListTileProps {
  academy: Academy;
  isBookmarked: boolean;
  onClick: () => void;
  onBookmarkClick: () => void;
}

/** 앱 탐색의 학원 목록 행 (82px 썸네일 · 이름 · 과목 · 태그 · 주소 · 찜) */
const AcademyListTile = ({ academy, isBookmarked, onClick, onBookmarkClick }: AcademyListTileProps) => (
  <div onClick={onClick} className="flex cursor-pointer items-start px-5 py-3">
    <div className="flex h-[82px] w-[82px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-app-gray-100">
      {academy.profile_image ? (
        <img
          src={academy.profile_image}
          alt={academy.name}
          className="h-full w-full object-cover"
        />
      ) : (
        <School className="h-8 w-8 text-app-gray-400" strokeWidth={1.5} />
      )}
    </div>
    <div className="ml-2 min-w-0 flex-1">
      <div className="flex items-center">
        <h4 className="truncate text-title-md font-medium text-app-text">{academy.name}</h4>
        <span className="ml-1.5 shrink-0 text-body-sm text-app-gray-600">{academy.subject}</span>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1">
        {academy.is_mou && (
          <span className="rounded bg-app-mint px-2 py-0.5 text-body-sm font-medium text-app-primary-dark">
            MOU
          </span>
        )}
        {academy.tags &&
          academy.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800">
              {tag}
            </span>
          ))}
      </div>
      {academy.address && (
        <p className="mt-2.5 truncate text-body-sm text-app-gray-800">{academy.address}</p>
      )}
    </div>
    <button
      type="button"
      aria-label={isBookmarked ? "찜 해제" : "찜하기"}
      aria-pressed={isBookmarked}
      onClick={(e) => {
        e.stopPropagation();
        onBookmarkClick();
      }}
      className="ml-1 shrink-0 p-1"
    >
      {isBookmarked ? (
        <img src={likeFilledIcon} alt="" className="h-6 w-6 object-contain" />
      ) : (
        <MaskIcon src={likeIcon} className="block h-6 w-6 bg-app-gray-400" />
      )}
    </button>
  </div>
);

const LoadingView = () => (
  <div className="flex items-center justify-center py-16">
    <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-app-green2 border-t-transparent" />
  </div>
);

const EmptyMessage = () => (
  <p className="py-16 text-center text-body-md text-app-text-sub">검색 결과가 없습니다.</p>
);

// seminars.image_url 은 단일 URL 이거나 URL 배열을 담은 JSON 문자열이다. 첫 장을 썸네일로 쓴다.
const getSeminarThumbnail = (imageUrl?: string | null): string | null => {
  if (!imageUrl) return null;
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) return imageUrl;
  try {
    const parsed: unknown = JSON.parse(imageUrl);
    if (Array.isArray(parsed) && typeof parsed[0] === "string") return parsed[0];
  } catch {
    return imageUrl;
  }
  return imageUrl;
};

const ExplorePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedRegion } = useRegion();
  const prefix = useRoutePrefix();
  const initialTab = searchParams.get("tab") === "seminars" ? "seminars" : "academies";

  const [academies, setAcademies] = useState<Academy[]>([]);
  const [seminars, setSeminars] = useState<Seminar[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>(
    searchParams.get("subject") || "전체"
  );
  const [selectedGrade, setSelectedGrade] = useState<string>("전체");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState(initialTab);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [searchResultDrawerOpen, setSearchResultDrawerOpen] = useState(false);
  const aboveMapRef = useRef<HTMLDivElement>(null);
  const [aboveMapHeight, setAboveMapHeight] = useState(0);

  useEffect(() => {
    const el = aboveMapRef.current;
    if (!el) return;
    const update = () => setAboveMapHeight(el.getBoundingClientRect().height);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (mapExpanded) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [mapExpanded]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchBookmarks(session.user.id);
      }
    });
  }, []);

  useEffect(() => {
    fetchAcademies();
    fetchSeminars();
  }, [selectedRegion]);

  const fetchAcademies = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from("academies")
        .select("*")
        .order("is_mou", { ascending: false })
        .order("created_at", { ascending: false });

      // "전체"가 아니면 해당 지역 학원만 표시. target_regions가 비어 있거나 null인 학원(신규 등록)도 포함해 목록에 노출
      if (selectedRegion !== REGION_ALL) {
        query = query.or(
          `target_regions.cs.{"${selectedRegion}"},target_regions.is.null`
        );
      }

      const { data, error } = await query;

      if (error) throw error;
      setAcademies((data as Academy[]) || []);
    } catch (error) {
      console.error("Error fetching academies:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSeminars = async () => {
    try {
      const { data, error } = await supabase
        .from("seminars")
        .select(`
          *,
          academy:academies (
            name,
            target_regions
          )
        `)
        .order("status", { ascending: true })
        .order("date", { ascending: true });

      if (error) throw error;

      // 슈퍼관리자 설명회(academy_id 없음)는 지역과 무관하게 표시
      const filtered = ((data as any) || []).filter((seminar: any) => {
        if (!seminar.academy_id || selectedRegion === REGION_ALL) return true;
        const regions = seminar.academy?.target_regions || [];
        return regions.includes(selectedRegion);
      });

      setSeminars(filtered);
    } catch (error) {
      console.error("Error fetching seminars:", error);
    }
  };

  const fetchBookmarks = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("bookmarks")
        .select("academy_id")
        .eq("user_id", userId);

      if (error) throw error;
      setBookmarkedIds(new Set(data?.map(b => b.academy_id) || []));
    } catch (error) {
      console.error("Error fetching bookmarks:", error);
    }
  };

  const toggleBookmark = async (academyId: string) => {
    if (!user) {
      toast.error("로그인이 필요합니다");
      return;
    }

    const isBookmarked = bookmarkedIds.has(academyId);

    try {
      if (isBookmarked) {
        const { error } = await supabase
          .from("bookmarks")
          .delete()
          .eq("user_id", user.id)
          .eq("academy_id", academyId);

        if (error) throw error;

        setBookmarkedIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(academyId);
          return newSet;
        });
        toast.success("찜 목록에서 삭제되었습니다");
      } else {
        const { error } = await supabase
          .from("bookmarks")
          .insert({
            user_id: user.id,
            academy_id: academyId
          });

        if (error) throw error;

        setBookmarkedIds(prev => new Set(prev).add(academyId));
        toast.success("찜 목록에 추가되었습니다");
      }
    } catch (error) {
      console.error("Error toggling bookmark:", error);
      toast.error("오류가 발생했습니다");
    }
  };

  const subjects = ["전체", "수학", "영어", "국어", "과학", "코딩", "음악", "미술"];
  const grades = ["전체", "초등학생", "중학생", "고등학생"];

  const filteredAcademies = academies.filter(academy => {
    const matchesSubject = selectedSubject === "전체" || academy.subject === selectedSubject;
    const matchesSearch = searchQuery === "" ||
      academy.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      academy.subject.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSubject && matchesSearch;
  });

  const filteredSeminars = seminars.filter(seminar => {
    const matchesSubject = selectedSubject === "전체" || seminar.subject === selectedSubject;
    const matchesGrade = selectedGrade === "전체" || seminar.target_grade === selectedGrade;
    const matchesSearch = searchQuery === "" ||
      seminar.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSubject && matchesGrade && matchesSearch;
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const collapseMap = () => {
    setMapExpanded(false);
    setSearchResultDrawerOpen(false);
  };

  const contentTabs = [
    { value: "academies", label: "학원" },
    { value: "seminars", label: "설명회" },
  ];

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <div ref={aboveMapRef} className="bg-white">
        {/* 상단 "학원" / "설명회" 탭 + 우측 지역 선택 */}
        <header className="sticky top-0 z-40 bg-white">
          <div className="mx-auto flex h-14 max-w-lg items-center px-5">
            <div role="tablist" className="flex items-center">
              {contentTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={
                    activeTab === tab.value
                      ? "mr-3 text-headline font-semibold text-app-text"
                      : "mr-3 text-headline font-semibold text-app-gray-200"
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <AdminHeader />
              <GlobalRegionSelector />
              <Logo size="sm" showText={false} />
            </div>
          </div>
        </header>

        {/* 검색창 */}
        <div className="mx-auto max-w-lg px-5 pt-2">
          <div className="flex h-12 items-center rounded border border-app-gray-100 bg-white px-3">
            <Search className="h-6 w-6 shrink-0 text-app-gray-400" strokeWidth={1.75} />
            <input
              type="text"
              placeholder={activeTab === "academies" ? "어떤 학원을 찾으세요?" : "설명회 제목으로 검색해보세요!"}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab === "academies" && mapExpanded) {
                  setSearchResultDrawerOpen(false);
                }
              }}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  activeTab === "academies" &&
                  mapExpanded
                ) {
                  e.preventDefault();
                  setSearchResultDrawerOpen(true);
                }
              }}
              className="ml-2 h-full min-w-0 flex-1 bg-transparent text-title-md text-app-gray-900 placeholder:text-app-gray-400 focus:outline-none"
            />
          </div>
        </div>

        {/* 목록 / 지도 토글 (학원 탭) — 지도는 WEB 의 지도 확대 동작에 연결한다. */}
        {activeTab === "academies" ? (
          <div className="mx-auto flex max-w-lg items-center gap-1.5 px-5 py-2">
            <ViewToggleItem
              label="목록"
              icon={listViewIcon}
              selected={!mapExpanded}
              onClick={collapseMap}
            />
            <ViewToggleItem
              label="지도"
              icon={mapViewIcon}
              selected={mapExpanded}
              onClick={() => setMapExpanded(true)}
            />
          </div>
        ) : (
          <div className="h-1" />
        )}
      </div>

      {/* Map Area (Academies only) */}
      {activeTab === "academies" &&
        (mapExpanded ? (
          <div
            className="fixed left-1/2 -translate-x-1/2 bottom-0 w-full max-w-lg z-50 bg-white"
            style={{ top: aboveMapHeight }}
          >
            <div className="relative w-full h-full">
              <AcademyMap
                expanded
                focusedAcademy={
                  searchResultDrawerOpen &&
                  filteredAcademies.length > 0 &&
                  filteredAcademies[0].latitude != null &&
                  filteredAcademies[0].longitude != null
                    ? {
                        id: filteredAcademies[0].id,
                        latitude: filteredAcademies[0].latitude,
                        longitude: filteredAcademies[0].longitude,
                      }
                    : null
                }
                onAcademyInfoClick={(id) => navigate(`${prefix}/academy/${id}`)}
              />
              <button
                type="button"
                className="absolute right-3 top-3 z-[60] flex h-10 w-10 items-center justify-center rounded-full bg-white text-app-gray-800 shadow-[0_4px_12px_rgba(0,0,0,0.12)]"
                onClick={collapseMap}
                aria-label="지도 접기"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        ) : (
          <AcademyMap
            onMapClick={() => setMapExpanded(true)}
            onAcademyInfoClick={(id) => navigate(`${prefix}/academy/${id}`)}
          />
        ))}

      {/* 검색 결과 Drawer (확대된 지도에서만) */}
      {activeTab === "academies" && mapExpanded && (
        <Drawer open={searchResultDrawerOpen} onOpenChange={setSearchResultDrawerOpen}>
          <DrawerContent
            className="mx-auto flex max-h-[85vh] max-w-lg flex-col rounded-t-[24px] border-0 bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.12)]"
            overlayClassName="bg-transparent pointer-events-none"
            bottomOffset={BOTTOM_NAV_RESERVE_PX}
          >
            <DrawerHeader className="px-5 pb-2 pt-4 text-left">
              <DrawerTitle className="text-[18px] font-bold leading-[26px] tracking-[-0.4px] text-app-gray-900">
                검색 결과
              </DrawerTitle>
            </DrawerHeader>
            <div className="min-h-0 flex-1 overflow-y-auto pb-6">
              <p className="px-5 pb-1 text-body-sm text-app-gray-800">
                총 {filteredAcademies.length}개 학원
              </p>
              {loading ? (
                <LoadingView />
              ) : filteredAcademies.length === 0 ? (
                <EmptyMessage />
              ) : (
                <div className="divide-y divide-app-gray-100">
                  {filteredAcademies.map((academy) => (
                    <AcademyListTile
                      key={academy.id}
                      academy={academy}
                      isBookmarked={bookmarkedIds.has(academy.id)}
                      onClick={() => {
                        setSearchResultDrawerOpen(false);
                        navigate(`${prefix}/academy/${academy.id}`);
                      }}
                      onBookmarkClick={() => toggleBookmark(academy.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </DrawerContent>
        </Drawer>
      )}

      {/* 과목 칩 (밑줄 탭 형태) */}
      {!(activeTab === "academies" && mapExpanded) && (
      <div className="relative mx-auto h-10 max-w-lg bg-white">
        <div className="absolute inset-x-0 bottom-0 h-px bg-app-gray-200" />
        <div className="relative flex h-full gap-3 overflow-x-auto scrollbar-hide">
          {subjects.map((subject) => (
            <button
              key={subject}
              type="button"
              aria-pressed={selectedSubject === subject}
              onClick={() => setSelectedSubject(subject)}
              className={
                selectedSubject === subject
                  ? "h-full shrink-0 border-b-2 border-app-gray-900 px-[22px] text-body-md font-semibold text-app-gray-900"
                  : "h-full shrink-0 border-b-2 border-transparent px-[22px] text-body-md font-normal text-app-gray-900"
              }
            >
              {subject}
            </button>
          ))}
        </div>
      </div>
      )}

      {/* Results */}
      {!(activeTab === "academies" && mapExpanded) && (
      <main className="mx-auto max-w-lg bg-white pt-3">
        {activeTab === "academies" ? (
          <>
            <p className="px-5 pb-1 text-body-sm text-app-gray-800">
              총 {filteredAcademies.length}개 학원
            </p>

            {loading ? (
              <LoadingView />
            ) : filteredAcademies.length === 0 ? (
              <EmptyMessage />
            ) : (
              <div className="divide-y divide-app-gray-100">
                {filteredAcademies.map((academy) => (
                  <AcademyListTile
                    key={academy.id}
                    academy={academy}
                    isBookmarked={bookmarkedIds.has(academy.id)}
                    onClick={() => navigate(`${prefix}/academy/${academy.id}`)}
                    onBookmarkClick={() => toggleBookmark(academy.id)}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center px-5 pb-1">
              <p className="text-body-sm text-app-gray-800">
                총 {filteredSeminars.length}개 설명회
              </p>
              {/* 대상(학년) 필터 드롭다운 */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="ml-auto flex items-center gap-0.5 text-body-sm font-medium text-app-gray-900 [&[data-state=open]>svg]:rotate-180"
                  >
                    {selectedGrade === GRADE_ALL ? "대상" : selectedGrade}
                    <ChevronDown className="h-[18px] w-[18px]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={6}
                  className="w-[84px] min-w-0 rounded-2xl border-0 bg-white p-0 shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
                >
                  {grades.map((grade) => (
                    <DropdownMenuItem
                      key={grade}
                      onSelect={() => setSelectedGrade(grade)}
                      className={
                        selectedGrade === grade
                          ? "cursor-pointer rounded-none border-t border-app-gray-100 px-3 py-3 text-[12px] font-semibold leading-[18px] text-app-gray-900 first:border-t-0"
                          : "cursor-pointer rounded-none border-t border-app-gray-100 px-3 py-3 text-[12px] font-medium leading-[18px] text-app-gray-900 first:border-t-0"
                      }
                    >
                      {grade}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {loading ? (
              <LoadingView />
            ) : filteredSeminars.length === 0 ? (
              <EmptyMessage />
            ) : (
              <div className="divide-y divide-app-gray-100">
                {filteredSeminars.map((seminar) => (
                  <div
                    key={seminar.id}
                    onClick={() => navigate(`${prefix}/seminar/${seminar.id}`)}
                    className="flex cursor-pointer items-center px-5 py-4"
                  >
                    <div className="flex h-24 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-app-gray-100">
                      {getSeminarThumbnail(seminar.image_url) ? (
                        <img
                          src={getSeminarThumbnail(seminar.image_url) ?? undefined}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-7 w-7 text-app-gray-400" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="ml-3 min-w-0 flex-1">
                      <div className="flex flex-wrap gap-1">
                        <span className="rounded bg-app-blue-bg px-2 py-0.5 text-body-sm font-medium text-app-gray-800">
                          {seminar.status === "recruiting" ? "모집중" : "마감"}
                        </span>
                        {seminar.subject && (
                          <span className="rounded bg-app-gray-50 px-2 py-0.5 text-body-sm font-medium text-app-gray-800">
                            {seminar.subject}
                          </span>
                        )}
                      </div>
                      <h4 className="mt-1.5 line-clamp-2 text-title-md font-medium text-app-gray-900">
                        {seminar.title}
                      </h4>
                      <div className="mt-1 flex items-center gap-3 text-body-sm text-app-gray-700">
                        <span className="flex min-w-0 items-center gap-1">
                          <MaskIcon src={clockIcon} className="block h-3.5 w-3.5 shrink-0 bg-app-gray-500" />
                          <span className="truncate">
                            {formatDate(seminar.date)} {formatTime(seminar.date)}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-app-gray-500" />
                          {seminar.capacity || 30}명
                        </span>
                      </div>
                      {seminar.academy && (
                        <p className="mt-1 text-body-sm text-app-gray-700">
                          {seminar.academy.name}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      )}

      <BottomNavigation />
    </div>
  );
};

export default ExplorePage;
