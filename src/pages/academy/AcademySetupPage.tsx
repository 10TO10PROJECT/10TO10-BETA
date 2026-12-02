import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useBusinessVerification } from "@/hooks/useBusinessVerification";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import ImageUpload from "@/components/ImageUpload";
import AddressSearch from "@/components/AddressSearch";
import AppHeader from "@/components/app/AppHeader";
import {
  AccountNotice,
  SIGNUP_FIELD_CLASS,
  SignupFieldLabel,
  SignupStepHeading,
} from "@/components/app/academy-seminar/AcademyUi";
import { loadNaverMapScript, geocodeAddress } from "@/utils/naverMap";
import { ShieldAlert } from "lucide-react";

const SUBJECTS = ["수학", "영어", "국어", "과학", "사회", "음악", "미술", "체육", "코딩", "기타"];

const TARGET_GRADES = [
  { id: "kindergarten", label: "유아" },
  { id: "elementary", label: "초등" },
  { id: "middle", label: "중등" },
  { id: "high", label: "고등" },
];

const AcademySetupPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isVerified, loading: verificationLoading } = useBusinessVerification();
  const [loading, setLoading] = useState(false);
  const [checkingAcademy, setCheckingAcademy] = useState(true);
  const [user, setUser] = useState<any>(null);

  // Form state
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [subject, setSubject] = useState("");
  const [targetGrades, setTargetGrades] = useState<string[]>([]);
  const [profileImage, setProfileImage] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        const redirect = location.pathname + location.search;
        navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
        return;
      }

      setUser(session.user);

      // Check if user already has an academy
      const { data: existingAcademy } = await supabase
        .from("academies")
        .select("id")
        .eq("owner_id", session.user.id)
        .maybeSingle();

      if (existingAcademy) {
        // "/" 는 AuthPage(로그인)라 학원 계정이 로그아웃된 것처럼 보임 → 관리자 메인 홈으로 이동
        navigate("/admin/home", { replace: true });
        return;
      }

      setCheckingAcademy(false);
    };

    checkAuth();
  }, [navigate]);

  const handleTargetGradeChange = (gradeId: string, checked: boolean) => {
    if (checked) {
      setTargetGrades([...targetGrades, gradeId]);
    } else {
      setTargetGrades(targetGrades.filter(g => g !== gradeId));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast({ title: "학원명을 입력해주세요", variant: "destructive" });
      return;
    }
    if (!address.trim()) {
      toast({ title: "학원 주소를 입력해주세요", variant: "destructive" });
      return;
    }
    if (!subject) {
      toast({ title: "대표 과목을 선택해주세요", variant: "destructive" });
      return;
    }
    if (targetGrades.length === 0) {
      toast({ title: "대상 학년을 선택해주세요", variant: "destructive" });
      return;
    }

    setLoading(true);

    try {
      const targetGradeStr = targetGrades
        .map(id => TARGET_GRADES.find(g => g.id === id)?.label)
        .join("/");

      let latitude: number | null = null;
      let longitude: number | null = null;
      const trimmedAddress = address.trim();
      if (trimmedAddress) {
        const clientId = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;
        if (clientId) {
          try {
            await loadNaverMapScript(clientId);
            const coords = await geocodeAddress(trimmedAddress);
            if (coords) {
              latitude = coords.lat;
              longitude = coords.lng;
            }
          } catch {
            // 지오코딩 실패 시 주소만 저장
          }
        }
      }

      // Create academy
      const { data: academyData, error: academyError } = await supabase
        .from("academies")
        .insert({
          name: name.trim(),
          address: trimmedAddress,
          subject,
          target_grade: targetGradeStr,
          profile_image: profileImage || null,
          banner_image: bannerImage || null,
          description: description.trim() || null,
          owner_id: user.id,
          tags: [],
          ...(latitude != null && longitude != null ? { latitude, longitude } : {}),
        })
        .select('id')
        .single();

      if (academyError) throw academyError;

      // Add user as owner in academy_members (is_academy_owner now includes academies.owner_id so this succeeds)
      const { error: memberError } = await supabase
        .from("academy_members")
        .insert({
          academy_id: academyData.id,
          user_id: user.id,
          role: 'owner',
          status: 'approved',
          permissions: {
            manage_classes: true,
            manage_teachers: true,
            manage_posts: true,
            manage_seminars: true,
            manage_consultations: true,
            view_analytics: true,
            manage_settings: true,
            manage_members: true,
            edit_profile: true,
          },
        });

      if (memberError) {
        console.error("Error adding owner to academy_members:", memberError);
        toast({ title: "학원은 등록되었으나 멤버 등록에 실패했습니다. 관리자에게 문의하세요.", variant: "destructive" });
      }

      toast({ title: "학원이 성공적으로 등록되었습니다!" });
      navigate("/admin/home", { replace: true });
    } catch (error: any) {
      console.error("Error creating academy:", error);
      toast({
        title: "학원 등록 중 오류가 발생했습니다",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (checkingAcademy || verificationLoading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-pulse text-body-md text-app-gray-600">확인 중...</div>
      </div>
    );
  }

  // Show verification required message if not verified
  if (!isVerified) {
    return (
      <div className="min-h-screen bg-app-shell">
        <AppHeader title="내 학원 등록" divider={false} showLogo />

        <main className="max-w-lg mx-auto px-6 pb-6 pt-24">
          <AccountNotice
            icon={<ShieldAlert strokeWidth={1.75} />}
            title="사업자 인증이 필요합니다"
            message={"학원 프로필을 등록하려면 먼저\n사업자등록증 인증을 완료해야 합니다."}
          >
            <Button
              onClick={() => navigate('/admin/verification')}
              className="w-full"
              size="lg"
            >
              사업자 인증하러 가기
            </Button>
          </AccountNotice>
        </main>
      </div>
    );
  }



  return (
    <div className="min-h-screen bg-app-shell">
      <AppHeader title="내 학원 등록" divider={false} showLogo />

      {/* Main Content */}
      <main className="max-w-lg mx-auto px-6 pb-9 pt-10">
        <SignupStepHeading
          title="학원 정보를 등록해주세요"
          description="등록하신 정보는 학부모님들에게 노출됩니다"
        />

        <form onSubmit={handleSubmit} className="mt-8">
          {/* Academy Name */}
          <div>
            <SignupFieldLabel htmlFor="name">학원명</SignupFieldLabel>
            <Input
              id="name"
              placeholder="학원명을 입력해주세요."
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
              className={SIGNUP_FIELD_CLASS}
            />
          </div>

          <div className="mt-5">
            <SignupFieldLabel required={false}>학원 로고 이미지 (정사각형)</SignupFieldLabel>
            <ImageUpload
              value={profileImage}
              onChange={setProfileImage}
              folder="academy-profiles"
            />
          </div>

          <div className="mt-5">
            <SignupFieldLabel required={false}>학원 배너 이미지 (직사각형)</SignupFieldLabel>
            <ImageUpload
              value={bannerImage}
              onChange={setBannerImage}
              folder="academy-profiles"
            />
          </div>

          <div className="mt-5">
            <SignupFieldLabel htmlFor="description" required={false}>학원 소개</SignupFieldLabel>
            <Textarea
              id="description"
              placeholder="학원의 특장점, 교육 철학 등을 소개해주세요"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              className="min-h-[100px] rounded-lg border-app-gray-100 px-3 py-3 text-[14px] text-app-gray-900 placeholder:text-app-gray-300"
            />
            <p className="mt-1 text-right text-caption-md text-app-gray-500">
              {description.length}/500자
            </p>
          </div>

          {/* Location */}
          <div className="mt-5">
            <SignupFieldLabel>학원 위치</SignupFieldLabel>
            <AddressSearch
              value={address}
              onChange={setAddress}
              placeholder="주소를 검색해주세요"
            />
          </div>

          {/* Subject & Target */}
          <div className="mt-5">
            <SignupFieldLabel>대표 과목</SignupFieldLabel>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger className={SIGNUP_FIELD_CLASS}>
                <SelectValue placeholder="과목을 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {SUBJECTS.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-5">
            <SignupFieldLabel>대상 학년</SignupFieldLabel>
            <div className="grid grid-cols-2 gap-3">
              {TARGET_GRADES.map((grade) => (
                <div
                  key={grade.id}
                  className="flex h-11 items-center gap-2 rounded-lg border border-app-gray-100 px-3"
                >
                  <Checkbox
                    id={grade.id}
                    checked={targetGrades.includes(grade.id)}
                    onCheckedChange={(checked) =>
                      handleTargetGradeChange(grade.id, checked as boolean)
                    }
                  />
                  <label htmlFor={grade.id} className="flex-1 cursor-pointer text-body-md text-app-gray-900">
                    {grade.label}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            className="mt-10 w-full rounded-lg"
            size="lg"
            disabled={loading}
          >
            {loading ? "등록 중..." : "학원 등록하기"}
          </Button>
        </form>
      </main>
    </div>
  );
};

export default AcademySetupPage;
