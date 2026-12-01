import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Logo from "@/components/Logo";
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";
import GlobalRegionSelector from "@/components/GlobalRegionSelector";
import { useRegion } from "@/contexts/RegionContext";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { 
  Search, 
  MapPin, 
  Building2, 
  School,
  BookOpen,
  Calculator,
  Languages,
  TestTube,
  Music,
  Palette,
  Dumbbell
} from "lucide-react";

interface Academy {
  id: string;
  name: string;
  subject: string;
  address: string | null;
  profile_image: string | null;
  target_grade: string | null;
  tags: string[] | null;
  is_mou: boolean | null;
  description: string | null;
}

const subjectCategories = [
  { id: "all", name: "전체", icon: Building2 },
  { id: "math", name: "수학", icon: Calculator },
  { id: "english", name: "영어", icon: Languages },
  { id: "korean", name: "국어", icon: BookOpen },
  { id: "science", name: "과학", icon: TestTube },
  { id: "music", name: "음악", icon: Music },
  { id: "art", name: "미술", icon: Palette },
  { id: "sports", name: "체육", icon: Dumbbell },
];

const SuperAdminExplorePage = () => {
  const navigate = useNavigate();
  const { selectedRegionName } = useRegion();
  const [academies, setAcademies] = useState<Academy[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    fetchAcademies();
  }, [selectedRegionName, selectedCategory]);

  const fetchAcademies = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('academies')
        .select('id, name, subject, address, profile_image, target_grade, tags, is_mou, description');

      if (selectedRegionName && selectedRegionName !== '전체') {
        query = query.ilike('address', `%${selectedRegionName}%`);
      }

      if (selectedCategory !== "all") {
        const categoryMap: Record<string, string> = {
          math: '수학',
          english: '영어',
          korean: '국어',
          science: '과학',
          music: '음악',
          art: '미술',
          sports: '체육'
        };
        query = query.ilike('subject', `%${categoryMap[selectedCategory]}%`);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setAcademies(data || []);
    } catch (error) {
      console.error('Error fetching academies:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAcademies = academies.filter(academy =>
    academy.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    academy.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <div className="sticky top-0 z-40 bg-white">
        {/* 탐색 탭과 같은 제목 줄: 왼쪽 제목, 오른쪽 지역 선택 + 로고 */}
        <header className="mx-auto flex h-14 max-w-lg items-center px-5">
          <h1 className="text-headline font-semibold text-app-text">학원 탐색</h1>
          <div className="ml-auto flex items-center gap-2">
            <GlobalRegionSelector />
            <Logo size="sm" showText={false} />
          </div>
        </header>

        {/* 검색창 */}
        <div className="mx-auto max-w-lg px-5 pb-2 pt-2">
          <div className="flex h-12 items-center rounded border border-app-gray-100 bg-white px-3">
            <Search className="h-6 w-6 shrink-0 text-app-gray-400" strokeWidth={1.75} />
            <input
              type="text"
              placeholder="학원명, 과목으로 검색"
              className="ml-2 h-full min-w-0 flex-1 bg-transparent text-title-md text-app-gray-900 placeholder:text-app-gray-400 focus:outline-none"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* 과목 칩 (밑줄 탭 형태) */}
      <div className="relative mx-auto h-10 max-w-lg bg-white">
        <div className="absolute inset-x-0 bottom-0 h-px bg-app-gray-200" />
        <div className="relative flex h-full gap-3 overflow-x-auto scrollbar-hide">
          {subjectCategories.map((category) => {
            const Icon = category.icon;
            const selected = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedCategory(category.id)}
                className={
                  selected
                    ? "flex h-full shrink-0 items-center gap-1.5 border-b-2 border-app-gray-900 px-4 text-body-md font-semibold text-app-gray-900"
                    : "flex h-full shrink-0 items-center gap-1.5 border-b-2 border-transparent px-4 text-body-md font-normal text-app-gray-900"
                }
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
                {category.name}
              </button>
            );
          })}
        </div>
      </div>

      <main className="mx-auto min-h-[60vh] max-w-lg bg-white pt-3">
        {/* Location Info */}
        {selectedRegionName && (
          <div className="flex items-center gap-1 px-5 pb-1 text-body-sm text-app-gray-800">
            <MapPin className="h-3.5 w-3.5 text-app-gray-500" />
            <span>{selectedRegionName}</span>
            <span className="ml-auto">총 {filteredAcademies.length}개 학원</span>
          </div>
        )}

        {/* Academy List */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-app-green2 border-t-transparent" />
          </div>
        ) : filteredAcademies.length === 0 ? (
          <p className="py-16 text-center text-body-md text-app-text-sub">
            {searchQuery ? '검색 결과가 없습니다' : '등록된 학원이 없습니다'}
          </p>
        ) : (
          <div className="divide-y divide-app-gray-100">
            {filteredAcademies.map((academy) => (
              <div
                key={academy.id}
                className="flex cursor-pointer items-start px-5 py-3"
                onClick={() => navigate(`/super/academy/${academy.id}`)}
              >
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
                    {academy.tags?.slice(0, 2).map((tag) => (
                      <span key={tag} className="rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800">
                        {tag}
                      </span>
                    ))}
                  </div>
                  {academy.address && (
                    <p className="mt-2.5 truncate text-body-sm text-app-gray-800">{academy.address}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <SuperAdminBottomNavigation />
    </div>
  );
};

export default SuperAdminExplorePage;
