import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import AppHeader from "@/components/app/AppHeader";
import { toast } from "sonner";
import BottomNavigation from "@/components/BottomNavigation";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import StudentBottomNavigation from "@/components/StudentBottomNavigation";
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";
import ImageUpload from "@/components/ImageUpload";

// 앱 EditableValueRow: 왼쪽 라벨(16px Medium) + 오른쪽 정렬 입력칸(14px Medium)
const INFO_ROW_CLASS = "flex items-center px-5 py-3.5";
const INFO_LABEL_CLASS = "shrink-0 text-title-md font-medium text-app-gray-600";
const INFO_INPUT_CLASS =
  "ml-3 min-w-0 flex-1 bg-transparent text-right text-base font-medium text-app-text outline-none placeholder:text-app-gray-300 disabled:text-app-gray-500 md:text-[14px]";

const MyProfilePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Determine which navigation to show based on current path
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isStudentRoute = location.pathname.startsWith("/s/");
  const isSuperRoute = location.pathname.startsWith("/super/");
  
  const [formData, setFormData] = useState({
    user_name: "",
    phone: "",
    email: "",
    image_url: "",
  });

  useEffect(() => {
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        const redirect = location.pathname + location.search;
        navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
        return;
      }
      
      setUser(session.user);
      setAuthEmail(session.user.email || "");
      
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();
      
      if (profile) {
        setFormData({
          user_name: profile.user_name || "",
          phone: profile.phone || "",
          email: profile.email || session.user.email || "",
          image_url: profile.image_url || "",
        });
      } else {
        setFormData(prev => ({
          ...prev,
          email: session.user.email || "",
        }));
      }
      
      setLoading(false);
    };

    fetchData();
  }, [navigate]);

  const handleSave = async () => {
    if (!user) return;

    // Validate
    if (formData.user_name && formData.user_name.length > 50) {
      toast.error("닉네임은 50자 이내로 입력해주세요");
      return;
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      toast.error("올바른 이메일 형식을 입력해주세요");
      return;
    }

    setSaving(true);
    try {
      const nextEmail = formData.email.trim();
      const shouldUpdateAuthEmail = !!nextEmail && nextEmail !== authEmail;

      if (shouldUpdateAuthEmail) {
        const { error: authError } = await supabase.auth.updateUser({ email: nextEmail });
        if (authError) throw authError;
      }

      const { error } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          user_name: formData.user_name || null,
          phone: formData.phone || null,
          email: nextEmail || null,
          image_url: formData.image_url || null,
        });

      if (error) throw error;
      if (shouldUpdateAuthEmail) {
        toast.success("프로필이 저장되었습니다. 변경한 이메일로 인증 메일을 확인해주세요.");
        setAuthEmail(nextEmail);
      } else {
        toast.success("프로필이 저장되었습니다");
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error("저장에 실패했습니다");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-green2" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="내 정보" />

      <main className="mx-auto max-w-lg px-5 pt-8">
        {/* Profile Avatar */}
        <div className="flex flex-col items-center">
          <div className="flex h-[95px] w-[95px] items-center justify-center overflow-hidden rounded-full bg-app-mint">
            {formData.image_url ? (
              <img
                src={formData.image_url}
                alt="프로필 사진"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-headline-main font-bold text-app-green2">
                {formData.user_name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || "U"}
              </span>
            )}
          </div>
          <p className="mt-2 text-title-lg font-medium text-app-gray-900">
            {formData.user_name || "닉네임을 설정해주세요"}
          </p>
          <div className="mt-6 w-full">
            <p className="text-body-sm text-app-text">프로필 사진 변경</p>
            <ImageUpload
              value={formData.image_url}
              onChange={(url) => setFormData(prev => ({ ...prev, image_url: url }))}
              folder="profiles"
              className="mt-2"
            />
          </div>
        </div>

        {/* Profile Form */}
        <div className="mt-8 rounded-xl border border-app-gray-100 bg-white">
          <div className={INFO_ROW_CLASS}>
            <label htmlFor="user_name" className={INFO_LABEL_CLASS}>닉네임</label>
            <input
              id="user_name"
              placeholder="닉네임을 입력해주세요"
              value={formData.user_name}
              onChange={(e) => setFormData(prev => ({ ...prev, user_name: e.target.value }))}
              maxLength={50}
              className={INFO_INPUT_CLASS}
            />
          </div>
          <div className="mx-4 h-px bg-app-gray-100" />
          <div className={INFO_ROW_CLASS}>
            <label htmlFor="phone" className={INFO_LABEL_CLASS}>전화번호</label>
            <input
              id="phone"
              placeholder="010-0000-0000"
              value={formData.phone}
              disabled
              maxLength={20}
              className={INFO_INPUT_CLASS}
            />
          </div>
          <div className="mx-4 h-px bg-app-gray-100" />
          <div className={INFO_ROW_CLASS}>
            <label htmlFor="email" className={INFO_LABEL_CLASS}>이메일</label>
            <input
              id="email"
              type="email"
              placeholder="이메일 주소"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              className={INFO_INPUT_CLASS}
            />
          </div>
        </div>

        {/* Save Button */}
        <Button
          className="mt-8 w-full"
          size="lg"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "저장 중..." : "저장하기"}
        </Button>
      </main>

      {isAdminRoute ? (
        <AdminBottomNavigation />
      ) : isSuperRoute ? (
        <SuperAdminBottomNavigation />
      ) : isStudentRoute ? (
        <StudentBottomNavigation />
      ) : (
        <BottomNavigation />
      )}
    </div>
  );
};

export default MyProfilePage;
