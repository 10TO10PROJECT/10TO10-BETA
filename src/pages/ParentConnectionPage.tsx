import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, RefreshCw, Check, User, Clock, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import StudentBottomNavigation from "@/components/StudentBottomNavigation";

interface StudentProfile {
  id: string;
  name: string;
  school_name: string | null;
  grade: string | null;
}

interface ConnectionCode {
  id: string;
  code: string;
  status: string;
  expires_at: string;
  created_at: string;
}

interface ConnectedParent {
  id: string;
  parent_user_id: string;
  created_at: string;
}

const ACTION_CHIP_CLASS =
  "flex h-[30px] items-center gap-1.5 rounded-lg border border-app-gray-200 bg-app-gray-50 px-2.5 text-body-md text-app-gray-800";

const ParentConnectionPage = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [activeCode, setActiveCode] = useState<ConnectionCode | null>(null);
  const [connectedParents, setConnectedParents] = useState<ConnectedParent[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  const fetchData = useCallback(async (uid: string) => {
    // 1. 자신의 student_profile 조회 (없으면 생성)
    let { data: profileData, error: profileError } = await supabase
      .from("student_profiles")
      .select("*")
      .eq("user_id", uid)
      .maybeSingle();

    if (profileError && profileError.code !== "PGRST116") {
      console.error("Error fetching profile:", profileError);
    }

    // 프로필이 없으면 생성
    if (!profileData) {
      const { data: userData } = await supabase
        .from("profiles")
        .select("user_name")
        .eq("id", uid)
        .maybeSingle();

      const { data: newProfile, error: createError } = await supabase
        .from("student_profiles")
        .insert({
          user_id: uid,
          name: userData?.user_name || "학생",
        })
        .select()
        .single();

      if (createError) {
        console.error("Error creating profile:", createError);
      } else {
        profileData = newProfile;
      }
    }

    setProfile(profileData);

    // 2. 활성 코드 조회
    const { data: codeData } = await supabase
      .from("connection_codes")
      .select("*")
      .eq("issuer_user_id", uid)
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    setActiveCode(codeData);

    // 3. 연결된 부모 조회
    if (profileData) {
      const { data: parentsData } = await supabase
        .from("parent_child_relations")
        .select("*")
        .eq("student_profile_id", profileData.id);

      setConnectedParents(parentsData || []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        fetchData(session.user.id);
      } else {
        setLoading(false);
      }
    };

    fetchUser();
  }, [fetchData]);

  // 실시간 코드 갱신 구독
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel("connection_codes_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "connection_codes",
          filter: `issuer_user_id=eq.${userId}`,
        },
        () => {
          fetchData(userId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchData]);

  // 타이머 업데이트
  useEffect(() => {
    if (!activeCode) {
      setTimeRemaining("");
      return;
    }

    const updateTimer = () => {
      const expiry = new Date(activeCode.expires_at);
      const now = new Date();
      const diff = expiry.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeRemaining("만료됨");
        setActiveCode(null);
        return;
      }

      const minutes = Math.floor(diff / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeRemaining(`${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [activeCode]);

  const handleGenerateCode = async () => {
    if (!userId || !profile) return;

    setGeneratingCode(true);
    try {
      // 기존 pending 코드 만료 처리
      await supabase
        .from("connection_codes")
        .update({ status: "expired" })
        .eq("issuer_user_id", userId)
        .eq("status", "pending");

      // 새 코드 생성
      const { data: codeValue, error: codeError } = await supabase.rpc("generate_student_connection_code");
      if (codeError) throw codeError;

      const { data: newCode, error: insertError } = await supabase
        .from("connection_codes")
        .insert({
          code: codeValue,
          issuer_user_id: userId,
          student_profile_id: profile.id,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setActiveCode(newCode);
      toast.success("연결 코드가 생성되었습니다");
    } catch (error) {
      console.error("Error generating code:", error);
      toast.error("코드 생성에 실패했습니다");
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleCopyCode = async () => {
    if (!activeCode) return;
    try {
      await navigator.clipboard.writeText(activeCode.code);
      toast.success("코드가 복사되었습니다");
    } catch {
      toast.error("코드 복사에 실패했습니다");
    }
  };

  const handleShare = async () => {
    if (!activeCode) return;
    
    const shareText = `부모님 앱의 [자녀 관리] 화면에서 이 코드를 입력해주세요: ${activeCode.code}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: "부모님 연결 코드",
          text: shareText,
        });
      } catch (error) {
        // 사용자가 취소한 경우 무시
        if ((error as Error).name !== "AbortError") {
          handleCopyCode();
        }
      }
    } else {
      handleCopyCode();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-app-green2" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* Header */}
      <AppHeader title="부모님 연결" />

      <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-lg bg-white">
        {/* 코드 발급 섹션 */}
        <section className="px-5 pb-8 pt-10 sm:px-12">
          <h2 className="text-center text-title-lg font-bold text-app-primary-deep">
            부모님께 전달할 코드
          </h2>
          <p className="mt-2 text-center text-body-md text-app-gray-600">
            부모님 앱의 [자녀 관리] 화면에 입력하세요
          </p>

          {activeCode ? (
            <>
              {/* 코드 표시 */}
              <div className="mt-7 flex h-[94px] w-full items-center justify-evenly rounded-lg border border-app-green2 bg-white px-4">
                {activeCode.code.split("").map((char, index) => (
                  <span
                    key={`${char}-${index}`}
                    className="text-[44px] font-bold leading-none text-app-gray-900"
                  >
                    {char}
                  </span>
                ))}
              </div>

              {/* 버튼들 */}
              <div className="mt-5 flex items-center gap-2">
                <button type="button" onClick={handleCopyCode} className={ACTION_CHIP_CLASS}>
                  <Copy className="h-4 w-4" />
                  복사
                </button>
                <button type="button" onClick={handleShare} className={ACTION_CHIP_CLASS}>
                  <Share2 className="h-4 w-4" />
                  공유
                </button>
                <div className="ml-auto flex h-[30px] items-center gap-1 rounded-lg bg-app-mint px-3 text-body-md tabular-nums text-app-gray-900">
                  <Clock className="h-3.5 w-3.5 text-app-gray-600" />
                  <span>유효시간 {timeRemaining}</span>
                </div>
              </div>

              {/* 새 코드 생성 */}
              <Button
                variant="ghost"
                onClick={handleGenerateCode}
                disabled={generatingCode}
                className="mt-4 w-full gap-2 text-app-gray-600"
              >
                <RefreshCw className={`w-4 h-4 ${generatingCode ? "animate-spin" : ""}`} />
                새 코드 생성
              </Button>
            </>
          ) : (
            <Button
              onClick={handleGenerateCode}
              disabled={generatingCode}
              size="lg"
              className="mt-7 w-full gap-2 font-medium"
            >
              {generatingCode ? (
                <RefreshCw className="animate-spin" />
              ) : (
                <Copy />
              )}
              연결 코드 생성
            </Button>
          )}
        </section>

        <div className="h-2 bg-app-gray-50" />

        {/* 연결된 부모님 */}
        <section className="pt-6">
          <h2 className="px-5 text-title-lg font-semibold text-app-gray-900">연결된 부모님</h2>

          {connectedParents.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-body-md text-app-gray-600">
                아직 연결된 부모님이 없습니다.
              </p>
              <p className="mt-1 text-body-sm text-app-gray-500">
                위에서 코드를 생성하여 부모님께 전달하세요.
              </p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-app-gray-100">
              {connectedParents.map((parent) => (
                <li key={parent.id} className="flex items-center gap-3 px-5 py-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-gray-50">
                    <User className="h-5 w-5 text-app-gray-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-title-md font-medium text-app-gray-900">부모님</p>
                    <p className="mt-0.5 text-body-sm text-app-gray-500">
                      {new Date(parent.created_at).toLocaleDateString("ko-KR")} 연결됨
                    </p>
                  </div>
                  <AppTag tone="mint" className="gap-1">
                    <Check className="h-3 w-3" />
                    연결됨
                  </AppTag>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 안내 */}
        <div className="px-5 pb-6 pt-4">
          <p className="rounded-lg bg-app-gray-50 px-4 py-3.5 text-body-sm text-app-gray-600">
            • 연결 코드는 10분간 유효합니다.<br />
            • 부모님이 코드를 입력하면 자동으로 연결됩니다.<br />
            • 연결되면 부모님이 시간표, 수업 정보 등을 함께 확인할 수 있습니다.
          </p>
        </div>
      </main>

      <StudentBottomNavigation />
    </div>
  );
};

export default ParentConnectionPage;
