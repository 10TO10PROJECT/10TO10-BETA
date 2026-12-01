import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  UserPlus, 
  Trash2, 
  User, 
  School, 
  GraduationCap,
  Link2,
  Check,
  Smartphone
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import BottomNavigation from "@/components/BottomNavigation";

interface StudentProfile {
  id: string;
  user_id: string | null;
  name: string;
  school_name: string | null;
  grade: string | null;
  is_virtual: boolean;
  created_at: string;
}

interface ParentChildRelation {
  id: string;
  parent_user_id: string;
  student_profile_id: string;
  is_primary: boolean;
  created_at: string;
  student_profile?: StudentProfile;
}

interface ConnectionCodeData {
  student_name: string;
  student_grade: string | null;
  student_school: string | null;
  student_profile_id: string;
  code_id: string;
}

const CHILD_ROW_CLASS = "flex items-center gap-3 px-5 py-4";
const CHILD_NAME_CLASS = "truncate text-title-md font-medium text-app-gray-900";
const CHILD_META_CLASS = "mt-0.5 flex items-center gap-3 text-body-sm text-app-gray-500";
const DIALOG_TITLE_CLASS = "text-title-lg font-semibold text-app-gray-900";
const DIALOG_DESCRIPTION_CLASS = "text-body-md text-app-gray-600";
const FIELD_LABEL_CLASS = "text-body-md font-medium text-app-gray-900";

const ChildConnectionPage = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [relations, setRelations] = useState<ParentChildRelation[]>([]);
  const [loading, setLoading] = useState(true);
  
  // 수동 등록 다이얼로그
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newChildName, setNewChildName] = useState("");
  const [newChildGrade, setNewChildGrade] = useState("");
  const [newChildSchool, setNewChildSchool] = useState("");
  
  // 코드 연결 다이얼로그
  const [connectionCode, setConnectionCode] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [foundStudent, setFoundStudent] = useState<ConnectionCodeData | null>(null);
  
  // 병합 다이얼로그
  const [showMergeDialog, setShowMergeDialog] = useState(false);
  const [similarProfile, setSimilarProfile] = useState<StudentProfile | null>(null);

  useEffect(() => {
    const fetchUserAndData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        await fetchData(session.user.id);
      }
      setLoading(false);
    };

    fetchUserAndData();
  }, []);

  const fetchData = async (uid: string) => {
    const { data, error } = await supabase
      .from("parent_child_relations")
      .select(`
        *,
        student_profile:student_profiles(*)
      `)
      .eq("parent_user_id", uid)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching relations:", error);
      return;
    }

    const formattedRelations = (data || []).map((r: any) => ({
      ...r,
      student_profile: r.student_profile ? {
        ...r.student_profile,
        is_virtual: r.student_profile.user_id === null,
      } : undefined,
    }));

    setRelations(formattedRelations);
  };

  const handleAddManualChild = async () => {
    if (!userId || !newChildName.trim()) {
      toast.error("자녀 이름을 입력해주세요");
      return;
    }

    try {
      // 1. 가상 프로필 생성
      const { data: profile, error: profileError } = await supabase
        .from("student_profiles")
        .insert({
          name: newChildName.trim(),
          grade: newChildGrade.trim() || null,
          school_name: newChildSchool.trim() || null,
          user_id: null, // 가상 프로필
        })
        .select()
        .single();

      if (profileError) throw profileError;

      // 2. 부모-자녀 관계 생성
      const { error: relationError } = await supabase
        .from("parent_child_relations")
        .insert({
          parent_user_id: userId,
          student_profile_id: profile.id,
          is_primary: relations.length === 0,
        });

      if (relationError) throw relationError;

      await fetchData(userId);
      setShowAddDialog(false);
      setNewChildName("");
      setNewChildGrade("");
      setNewChildSchool("");
      toast.success("자녀 프로필이 추가되었습니다");
    } catch (error) {
      console.error("Error adding child:", error);
      toast.error("자녀 추가에 실패했습니다");
    }
  };

  const handleDeleteProfile = async (profileId: string, isVirtual: boolean) => {
    if (!isVirtual) {
      toast.error("실제 학생 계정과 연결된 프로필은 삭제할 수 없습니다");
      return;
    }

    if (!confirm("이 자녀 프로필을 삭제하시겠습니까? 관련된 수업 등록 정보도 함께 삭제됩니다.")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("student_profiles")
        .delete()
        .eq("id", profileId);

      if (error) throw error;

      if (userId) await fetchData(userId);
      toast.success("자녀 프로필이 삭제되었습니다");
    } catch (error) {
      console.error("Error deleting profile:", error);
      toast.error("삭제에 실패했습니다");
    }
  };

  const handleSearchCode = async () => {
    if (!connectionCode.trim() || connectionCode.length !== 6) {
      toast.error("6자리 연결 코드를 입력해주세요");
      return;
    }

    setCodeLoading(true);
    try {
      // 코드로 학생 정보 조회
      const { data: codeData, error } = await supabase
        .from("connection_codes")
        .select(`
          id,
          student_profile_id,
          student_profile:student_profiles(id, name, grade, school_name)
        `)
        .eq("code", connectionCode.toUpperCase().trim())
        .eq("status", "pending")
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (error) throw error;

      if (!codeData || !codeData.student_profile) {
        toast.error("유효하지 않거나 만료된 코드입니다");
        return;
      }

      const profile = codeData.student_profile as any;
      setFoundStudent({
        student_name: profile.name,
        student_grade: profile.grade,
        student_school: profile.school_name,
        student_profile_id: profile.id,
        code_id: codeData.id,
      });

      // 비슷한 이름의 기존 프로필이 있는지 확인
      const existingProfile = relations.find(
        r => r.student_profile?.name === profile.name && r.student_profile?.is_virtual
      );

      if (existingProfile?.student_profile) {
        setSimilarProfile(existingProfile.student_profile);
        setShowMergeDialog(true);
      } else {
        setShowConfirmDialog(true);
      }
    } catch (error) {
      console.error("Error searching code:", error);
      toast.error("코드 조회에 실패했습니다");
    } finally {
      setCodeLoading(false);
    }
  };

  const handleConfirmConnection = async (mergeWithProfileId?: string) => {
    if (!userId || !foundStudent) return;

    try {
      if (mergeWithProfileId) {
        // 병합: 기존 가상 프로필을 실제 프로필로 업데이트
        // 먼저 기존 관계 삭제
        await supabase
          .from("parent_child_relations")
          .delete()
          .eq("student_profile_id", mergeWithProfileId);

        // 기존 가상 프로필 삭제
        await supabase
          .from("student_profiles")
          .delete()
          .eq("id", mergeWithProfileId);
      }

      // 새 관계 생성
      const { error: relationError } = await supabase
        .from("parent_child_relations")
        .insert({
          parent_user_id: userId,
          student_profile_id: foundStudent.student_profile_id,
          is_primary: relations.length === 0,
        });

      if (relationError) throw relationError;

      // 코드 사용 처리
      const { error: codeError } = await supabase
        .from("connection_codes")
        .update({
          status: "used",
          used_by_parent_id: userId,
        })
        .eq("id", foundStudent.code_id);

      if (codeError) throw codeError;

      await fetchData(userId);
      setShowConfirmDialog(false);
      setShowMergeDialog(false);
      setFoundStudent(null);
      setSimilarProfile(null);
      setConnectionCode("");
      toast.success("자녀와 연결되었습니다!");
    } catch (error) {
      console.error("Error connecting:", error);
      toast.error("연결에 실패했습니다");
    }
  };

  // 가상 자녀 (수동 등록)
  const virtualChildren = relations.filter(r => r.student_profile?.is_virtual);
  // 실제 연결된 자녀
  const connectedChildren = relations.filter(r => !r.student_profile?.is_virtual);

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
      <AppHeader title="자녀 관리" />

      <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-lg bg-white pb-6">
        {/* 자녀 추가 탭 */}
        <Tabs defaultValue="code" className="w-full px-5 pt-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="code" className="gap-1.5">
              <Link2 className="w-4 h-4" />
              코드로 연결
            </TabsTrigger>
            <TabsTrigger value="manual" className="gap-1.5">
              <UserPlus className="w-4 h-4" />
              직접 입력
            </TabsTrigger>
          </TabsList>

          <TabsContent value="code" className="mt-6">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 shrink-0 text-app-green2" />
              <h3 className="text-title-md font-semibold text-app-gray-900">자녀 앱과 연결</h3>
            </div>
            <p className="mt-1 text-body-md text-app-gray-600">
              자녀가 발급한 6자리 코드를 입력하세요
            </p>

            <Input
              value={connectionCode}
              onChange={(e) => setConnectionCode(e.target.value.toUpperCase())}
              placeholder="예: 7K2L9M"
              className="mt-4 h-14 text-center text-[24px] font-bold uppercase leading-none tracking-[0.4em] text-app-gray-900 placeholder:font-normal placeholder:text-app-gray-300"
              maxLength={6}
            />
            <Button
              onClick={handleSearchCode}
              disabled={codeLoading || connectionCode.length !== 6}
              size="lg"
              className="mt-3 w-full font-medium"
            >
              {codeLoading ? "조회 중..." : "연결하기"}
            </Button>
          </TabsContent>

          <TabsContent value="manual" className="mt-6">
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 shrink-0 text-app-gray-600" />
              <h3 className="text-title-md font-semibold text-app-gray-900">자녀 정보 직접 입력</h3>
            </div>
            <p className="mt-1 text-body-md text-app-gray-600">
              자녀가 앱을 사용하지 않는 경우
            </p>

            <Button
              variant="secondary"
              size="lg"
              onClick={() => setShowAddDialog(true)}
              className="mt-4 w-full gap-2 font-medium"
            >
              <UserPlus className="w-4 h-4" />
              자녀 프로필 추가
            </Button>
          </TabsContent>
        </Tabs>

        {(connectedChildren.length > 0 || virtualChildren.length > 0) && (
          <div className="mt-8 h-2 bg-app-gray-50" />
        )}

        {/* 연결된 자녀 (실제 계정) */}
        {connectedChildren.length > 0 && (
          <section className="pt-6">
            <h2 className="flex items-center gap-1.5 px-5 text-title-lg font-semibold text-app-gray-900">
              <Check className="h-4 w-4 text-app-green2" />
              연결된 자녀
            </h2>
            <ul className="mt-1 divide-y divide-app-gray-100">
              {connectedChildren.map((relation) => (
                <li key={relation.id} className={CHILD_ROW_CLASS}>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-mint">
                    <User className="h-5 w-5 text-app-green2" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={CHILD_NAME_CLASS}>{relation.student_profile?.name}</p>
                      <AppTag tone="mint">연결됨</AppTag>
                    </div>
                    <div className={CHILD_META_CLASS}>
                      {relation.student_profile?.school_name && (
                        <span className="flex items-center gap-1">
                          <School className="w-3 h-3" />
                          {relation.student_profile.school_name}
                        </span>
                      )}
                      {relation.student_profile?.grade && (
                        <span className="flex items-center gap-1">
                          <GraduationCap className="w-3 h-3" />
                          {relation.student_profile.grade}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 수동 등록 자녀 (가상 프로필) */}
        {virtualChildren.length > 0 && (
          <section className="pt-6">
            <h2 className="px-5 text-title-lg font-semibold text-app-gray-900">
              수동 등록 자녀
            </h2>
            <ul className="mt-1 divide-y divide-app-gray-100">
              {virtualChildren.map((relation) => (
                <li key={relation.id} className={CHILD_ROW_CLASS}>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-gray-50">
                    <User className="h-5 w-5 text-app-gray-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={CHILD_NAME_CLASS}>{relation.student_profile?.name}</p>
                    <div className={CHILD_META_CLASS}>
                      {relation.student_profile?.school_name && (
                        <span className="flex items-center gap-1">
                          <School className="w-3 h-3" />
                          {relation.student_profile.school_name}
                        </span>
                      )}
                      {relation.student_profile?.grade && (
                        <span className="flex items-center gap-1">
                          <GraduationCap className="w-3 h-3" />
                          {relation.student_profile.grade}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="자녀 프로필 삭제"
                    className="-mr-2 h-10 w-10 shrink-0 text-app-gray-500 hover:bg-app-error-bg hover:text-app-error"
                    onClick={() => relation.student_profile && handleDeleteProfile(
                      relation.student_profile.id, 
                      relation.student_profile.is_virtual
                    )}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 안내 */}
        <div className="px-5 pt-6">
          <p className="rounded-lg bg-app-gray-50 px-4 py-3.5 text-body-sm text-app-gray-600">
            <strong className="font-semibold text-app-gray-800">• 코드로 연결:</strong> 자녀가 앱에서 발급한 코드를 입력하면 데이터가 연동됩니다.<br />
            <strong className="font-semibold text-app-gray-800">• 직접 입력:</strong> 자녀가 앱을 사용하지 않을 때 수동으로 관리할 수 있습니다.<br />
            <strong className="font-semibold text-app-gray-800">• 병합:</strong> 나중에 자녀가 앱을 설치하면 기존 데이터를 자녀 계정에 연결할 수 있습니다.
          </p>
        </div>
      </main>

      {/* 수동 자녀 추가 다이얼로그 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm">
          <DialogHeader>
            <DialogTitle className={DIALOG_TITLE_CLASS}>자녀 정보 입력</DialogTitle>
            <DialogDescription className={DIALOG_DESCRIPTION_CLASS}>
              자녀의 정보를 직접 입력해주세요.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label className={FIELD_LABEL_CLASS}>
                이름 <span className="text-app-error">*</span>
              </Label>
              <Input
                value={newChildName}
                onChange={(e) => setNewChildName(e.target.value)}
                placeholder="예: 김민수"
              />
            </div>
            <div className="space-y-2">
              <Label className={FIELD_LABEL_CLASS}>학교 (선택)</Label>
              <Input
                value={newChildSchool}
                onChange={(e) => setNewChildSchool(e.target.value)}
                placeholder="예: 동탄중학교"
              />
            </div>
            <div className="space-y-2">
              <Label className={FIELD_LABEL_CLASS}>학년 (선택)</Label>
              <Input
                value={newChildGrade}
                onChange={(e) => setNewChildGrade(e.target.value)}
                placeholder="예: 중2"
              />
            </div>
          </div>
          <DialogFooter className="flex-row gap-2 sm:space-x-0">
            <Button
              variant="ghost"
              size="lg"
              className="flex-1 bg-app-gray-50 px-0 font-medium text-app-gray-800"
              onClick={() => setShowAddDialog(false)}
            >
              취소
            </Button>
            <Button
              size="lg"
              className="flex-1 px-0 font-medium"
              onClick={handleAddManualChild}
              disabled={!newChildName.trim()}
            >
              추가
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 학생 연결 확인 다이얼로그 */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm">
          <DialogHeader>
            <DialogTitle className={DIALOG_TITLE_CLASS}>자녀 확인</DialogTitle>
            <DialogDescription className={DIALOG_DESCRIPTION_CLASS}>
              찾으시는 자녀가 맞나요?
            </DialogDescription>
          </DialogHeader>
          {foundStudent && (
            <div className="flex items-center gap-3 rounded-lg border border-app-green2 bg-app-mint px-4 py-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white">
                <User className="h-5 w-5 text-app-green2" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-title-lg font-semibold text-app-gray-900">{foundStudent.student_name}</p>
                <p className="text-body-md text-app-gray-600">
                  {foundStudent.student_school && `${foundStudent.student_school} `}
                  {foundStudent.student_grade && foundStudent.student_grade}
                </p>
              </div>
            </div>
          )}
          <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
            <Button onClick={() => handleConfirmConnection()} size="lg" className="w-full font-medium">
              네, 맞습니다
            </Button>
            <Button variant="ghost" size="lg" onClick={() => {
              setShowConfirmDialog(false);
              setFoundStudent(null);
              setConnectionCode("");
            }} className="w-full bg-app-gray-50 font-medium text-app-gray-800">
              아니요, 다시 입력할게요
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 병합 다이얼로그 */}
      <Dialog open={showMergeDialog} onOpenChange={setShowMergeDialog}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm">
          <DialogHeader>
            <DialogTitle className={DIALOG_TITLE_CLASS}>기존 프로필과 합치기</DialogTitle>
            <DialogDescription className={DIALOG_DESCRIPTION_CLASS}>
              기존에 등록하신 '{similarProfile?.name}' 프로필과 합치시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="rounded-lg bg-app-gray-50 px-4 py-3">
              <p className="text-body-md font-medium text-app-gray-900">기존 수동 프로필</p>
              <p className="mt-0.5 text-body-sm text-app-gray-600">{similarProfile?.name}</p>
            </div>
            <div className="text-center text-body-md text-app-gray-400">↓</div>
            <div className="rounded-lg border border-app-green2 bg-app-mint px-4 py-3">
              <p className="text-body-md font-medium text-app-green2">실제 학생 계정</p>
              <p className="mt-0.5 text-body-sm text-app-gray-600">{foundStudent?.student_name}</p>
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
            <Button onClick={() => handleConfirmConnection(similarProfile?.id)} size="lg" className="w-full font-medium">
              합치기
            </Button>
            <Button variant="ghost" size="lg" onClick={() => {
              setShowMergeDialog(false);
              setShowConfirmDialog(true);
            }} className="w-full bg-app-gray-50 font-medium text-app-gray-800">
              새로 추가
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BottomNavigation />
    </div>
  );
};

export default ChildConnectionPage;
