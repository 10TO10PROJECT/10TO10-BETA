import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import {
  ACADEMY_FIELD_CLASS,
  AcademyFormSection,
} from "@/components/app/academy-profile/AcademyFormParts";
import {
  B_SUPER_DANGER_ICON_BUTTON_CLASS,
  B_SUPER_DIALOG_CONTENT_CLASS,
  B_SUPER_DIALOG_TITLE_CLASS,
  B_SUPER_ICON_BUTTON_CLASS,
  BSuperAccessDenied,
  BSuperListSkeleton,
  BSuperLoading,
  BSuperSearchField,
  BSuperStatChip,
} from "@/components/app/super/BSuperParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Loader2,
  Building2,
  MapPin,
  Target,
  Lock,
  Eye,
  Pencil,
  Trash2,
  Plus
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ALL_REGIONS } from "@/contexts/RegionContext";
import { cn } from "@/lib/utils";

const ROW_ICON_BUTTON_CLASS = "h-8 w-8";
const DETAIL_HEADING_CLASS = "mb-2 flex items-center gap-1 text-[13px] font-semibold leading-[18px] text-app-text";
const DETAIL_EMPTY_CLASS = "text-body-sm text-app-gray-500";
const DIALOG_FOOTER_CLASS = "flex-row gap-2 space-x-0 sm:space-x-0";
const DIALOG_FOOTER_BUTTON_CLASS = "h-12 flex-1 rounded-lg text-title-md font-medium";

interface Academy {
  id: string;
  name: string;
  subject: string;
  profile_image: string | null;
  target_regions: string[] | null;
  target_tags: string[] | null;
  tags: string[] | null;
  is_profile_locked: boolean | null;
  locked_by: string | null;
  locked_at: string | null;
  address: string | null;
  description: string | null;
}

const SuperAdminAcademiesPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isSuperAdmin, loading } = useSuperAdmin();
  const [academies, setAcademies] = useState<Academy[]>([]);
  const [academiesLoading, setAcademiesLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAcademy, setSelectedAcademy] = useState<Academy | null>(null);
  const [editingAcademy, setEditingAcademy] = useState<Academy | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  
  // Edit form state
  const [editTargetRegions, setEditTargetRegions] = useState<string[]>([]);
  const [editTags, setEditTags] = useState<string>("");
  const [editTargetTags, setEditTargetTags] = useState<string>("");
  const [editName, setEditName] = useState<string>("");
  const [editSubject, setEditSubject] = useState<string>("");
  const [editAddress, setEditAddress] = useState<string>("");
  const [editDescription, setEditDescription] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [deletingAcademy, setDeletingAcademy] = useState<Academy | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!loading && isSuperAdmin) {
      fetchAcademies();
    }
  }, [loading, isSuperAdmin]);

  const fetchAcademies = async () => {
    try {
      const { data, error } = await supabase
        .from("academies")
        .select("id, name, subject, profile_image, target_regions, target_tags, tags, is_profile_locked, locked_by, locked_at, address, description")
        .order("name");

      if (error) throw error;
      setAcademies((data as Academy[]) || []);
    } catch (error) {
      console.error("Error fetching academies:", error);
    } finally {
      setAcademiesLoading(false);
    }
  };

  const handleToggleLock = async (academy: Academy) => {
    const newLockState = !academy.is_profile_locked;

    try {
      const { error } = await supabase
        .from("academies")
        .update({
          is_profile_locked: newLockState,
          locked_by: newLockState ? userId : null,
          locked_at: newLockState ? new Date().toISOString() : null,
        })
        .eq("id", academy.id);

      if (error) throw error;

      setAcademies(prev => prev.map(a => 
        a.id === academy.id 
          ? { ...a, is_profile_locked: newLockState, locked_by: newLockState ? userId : null, locked_at: newLockState ? new Date().toISOString() : null }
          : a
      ));

      toast({ 
        title: newLockState ? "프로필 잠금" : "프로필 잠금 해제", 
        description: newLockState 
          ? "이제 학원이 타겟 설정을 변경할 수 없습니다." 
          : "학원이 타겟 설정을 변경할 수 있습니다."
      });
    } catch (error) {
      console.error("Error toggling lock:", error);
      toast({ title: "오류", description: "변경에 실패했습니다.", variant: "destructive" });
    }
  };

  const handleStartEdit = (academy: Academy) => {
    setEditingAcademy(academy);
    setEditTargetRegions(academy.target_regions || []);
    setEditTags((academy.tags || []).join(", "));
    setEditTargetTags((academy.target_tags || []).join(", "));
    setEditName(academy.name);
    setEditSubject(academy.subject);
    setEditAddress(academy.address || "");
    setEditDescription(academy.description || "");
    setSelectedAcademy(null);
  };

  const handleSaveEdit = async () => {
    if (!editingAcademy) return;
    
    if (!editName.trim() || !editSubject.trim()) {
      toast({ title: "오류", description: "학원명과 과목은 필수입니다.", variant: "destructive" });
      return;
    }
    
    setSaving(true);
    try {
      const tagsArray = editTags.split(",").map(t => t.trim()).filter(t => t.length > 0);
      const targetTagsArray = editTargetTags.split(",").map(t => t.trim()).filter(t => t.length > 0);
      
      const { error } = await supabase
        .from("academies")
        .update({
          name: editName.trim(),
          subject: editSubject.trim(),
          address: editAddress.trim() || null,
          description: editDescription.trim() || null,
          target_regions: editTargetRegions,
          tags: tagsArray,
          target_tags: targetTagsArray,
        })
        .eq("id", editingAcademy.id);

      if (error) throw error;

      setAcademies(prev => prev.map(a => 
        a.id === editingAcademy.id 
          ? { 
              ...a, 
              name: editName.trim(),
              subject: editSubject.trim(),
              address: editAddress.trim() || null,
              description: editDescription.trim() || null,
              target_regions: editTargetRegions, 
              tags: tagsArray, 
              target_tags: targetTagsArray 
            }
          : a
      ));

      toast({ title: "저장 완료", description: "학원 정보가 수정되었습니다." });
      setEditingAcademy(null);
    } catch (error) {
      console.error("Error saving academy:", error);
      toast({ title: "오류", description: "저장에 실패했습니다.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAcademy = async () => {
    if (!deletingAcademy) return;
    
    setDeleting(true);
    try {
      const { error } = await supabase
        .from("academies")
        .delete()
        .eq("id", deletingAcademy.id);

      if (error) throw error;

      setAcademies(prev => prev.filter(a => a.id !== deletingAcademy.id));
      toast({ title: "삭제 완료", description: `${deletingAcademy.name} 학원이 삭제되었습니다.` });
      setDeletingAcademy(null);
    } catch (error) {
      console.error("Error deleting academy:", error);
      toast({ title: "오류", description: "삭제에 실패했습니다.", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };


  const handleRegionToggle = (regionId: string) => {
    setEditTargetRegions(prev => 
      prev.includes(regionId) 
        ? prev.filter(r => r !== regionId)
        : [...prev, regionId]
    );
  };

  const getRegionName = (regionId: string) => {
    return ALL_REGIONS.find(r => r.id === regionId)?.name || regionId;
  };

  const filteredAcademies = academies.filter(academy => 
    academy.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    academy.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return <BSuperLoading />;
  }

  if (!isSuperAdmin) {
    return (
      <BSuperAccessDenied
        description="이 페이지는 슈퍼관리자만 접근할 수 있습니다."
        actionLabel="관리자 홈으로 돌아가기"
        onAction={() => navigate('/admin/home')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-10">
      <AppHeader title="등록 학원 관리" onBack={() => navigate('/admin/super')} showLogo />

      <main className="mx-auto max-w-lg">
        <div className="space-y-3 px-5 pb-3 pt-4">
          {/* Info Card */}
          <div className="flex items-start gap-2.5 rounded-lg bg-app-mint px-4 py-3">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-app-primary-dark" />
            <div>
              <h3 className="text-body-md font-semibold text-app-text">학원 프로필 관리</h3>
              <p className="mt-1 text-body-sm text-app-gray-700">
                슈퍼관리자는 학원을 추가/수정/삭제하고 강사, 강좌 정보를 직접 관리할 수 있습니다.
                잠금을 활성화하면 학원이 타겟 설정을 변경할 수 없습니다.
              </p>
            </div>
          </div>

          {/* Search */}
          <BSuperSearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="학원명 또는 과목 검색..."
          />

          {/* Stats + Create Button */}
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <BSuperStatChip icon={<Building2 />}>전체 {academies.length}</BSuperStatChip>
              <BSuperStatChip icon={<Lock />}>
                잠금 {academies.filter(a => a.is_profile_locked).length}
              </BSuperStatChip>
            </div>
            <Button size="sm" onClick={() => navigate('/admin/super/academies/create')} className="gap-1">
              <Plus className="h-4 w-4" />
              학원 추가
            </Button>
          </div>
        </div>

        {/* Academies List */}
        {academiesLoading ? (
          <BSuperListSkeleton />
        ) : filteredAcademies.length === 0 ? (
          <EmptyState message="학원이 없습니다" className="py-[120px] [&>p]:text-title-md" />
        ) : (
          <div className="divide-y divide-app-gray-100 border-y border-app-gray-100">
            {filteredAcademies.map((academy) => (
              <div key={academy.id} className="flex items-start justify-between gap-2 py-3 pl-5 pr-3">
                <div className="flex min-w-0 flex-1 items-start">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-app-gray-100">
                    {academy.profile_image ? (
                      <img
                        src={academy.profile_image}
                        alt={academy.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-body-md font-bold text-app-gray-600">
                        {academy.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="ml-2 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-title-md font-medium text-app-text">
                        {academy.name}
                      </h3>
                      {academy.is_profile_locked && (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-app-coral" />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-body-sm text-app-gray-600">{academy.subject}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {academy.target_regions?.slice(0, 2).map(region => (
                        <AppTag key={region} className="text-caption-ss">
                          <MapPin className="mr-0.5 h-2.5 w-2.5" />
                          {getRegionName(region)}
                        </AppTag>
                      ))}
                      {(academy.target_regions?.length || 0) > 2 && (
                        <AppTag className="text-caption-ss">
                          +{(academy.target_regions?.length || 0) - 2}
                        </AppTag>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="학원 정보 보기"
                    className={cn(B_SUPER_ICON_BUTTON_CLASS, ROW_ICON_BUTTON_CLASS)}
                    onClick={() => setSelectedAcademy(academy)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="학원 수정"
                    className={cn(B_SUPER_ICON_BUTTON_CLASS, ROW_ICON_BUTTON_CLASS)}
                    onClick={() => navigate(`/admin/super/academies/${academy.id}/edit`)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="학원 삭제"
                    className={cn(B_SUPER_DANGER_ICON_BUTTON_CLASS, ROW_ICON_BUTTON_CLASS)}
                    onClick={() => setDeletingAcademy(academy)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Switch
                    aria-label="프로필 잠금"
                    className="ml-1"
                    checked={academy.is_profile_locked || false}
                    onCheckedChange={() => handleToggleLock(academy)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Academy Detail Dialog */}
      <Dialog open={!!selectedAcademy} onOpenChange={() => setSelectedAcademy(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="space-y-1 text-left">
            <DialogTitle className="flex items-center gap-2 pr-6 text-title-lg font-semibold text-app-text">
              {selectedAcademy?.name}
              {selectedAcademy?.is_profile_locked && <Lock className="h-4 w-4 text-app-coral" />}
            </DialogTitle>
            <DialogDescription className="text-body-md text-app-gray-600">
              {selectedAcademy?.subject}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <h4 className={DETAIL_HEADING_CLASS}>
                <MapPin className="h-4 w-4 text-app-gray-500" />
                타겟 지역
              </h4>
              <div className="flex flex-wrap gap-1">
                {selectedAcademy?.target_regions?.length ? (
                  selectedAcademy.target_regions.map(region => (
                    <AppTag key={region} tone="mint" className="text-body-sm">
                      {getRegionName(region)}
                    </AppTag>
                  ))
                ) : (
                  <p className={DETAIL_EMPTY_CLASS}>설정된 지역이 없습니다</p>
                )}
              </div>
            </div>
            
            <div>
              <h4 className={DETAIL_HEADING_CLASS}>
                <Target className="h-4 w-4 text-app-gray-500" />
                학원 태그
              </h4>
              <div className="flex flex-wrap gap-1">
                {selectedAcademy?.tags?.length ? (
                  selectedAcademy.tags.map(tag => (
                    <AppTag key={tag} className="text-body-sm">
                      {tag}
                    </AppTag>
                  ))
                ) : (
                  <p className={DETAIL_EMPTY_CLASS}>설정된 태그가 없습니다</p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className={DIALOG_FOOTER_CLASS}>
            <Button
              variant="outline"
              className={cn(DIALOG_FOOTER_BUTTON_CLASS, "border-0 bg-app-gray-50 text-app-gray-700")}
              onClick={() => setSelectedAcademy(null)}
            >
              닫기
            </Button>
            <Button
              className={DIALOG_FOOTER_BUTTON_CLASS}
              onClick={() => selectedAcademy && handleStartEdit(selectedAcademy)}
            >
              <Pencil className="h-4 w-4" />
              수정
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Academy Dialog */}
      <Dialog open={!!editingAcademy} onOpenChange={() => setEditingAcademy(null)}>
        <DialogContent className={cn(B_SUPER_DIALOG_CONTENT_CLASS, "max-h-[80vh] max-w-md")}>
          <DialogHeader className="space-y-1">
            <DialogTitle className={cn(B_SUPER_DIALOG_TITLE_CLASS, "px-6")}>
              {editingAcademy?.name} 수정
            </DialogTitle>
            <DialogDescription className="text-center text-body-sm text-app-gray-500">
              학원 정보를 수정합니다.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 pt-2">
            {/* Basic Info */}
            <AcademyFormSection title="학원명 *">
              <Input
                id="editName"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="학원명 입력"
                className={ACADEMY_FIELD_CLASS}
              />
            </AcademyFormSection>
            <AcademyFormSection title="과목 *">
              <Input
                id="editSubject"
                value={editSubject}
                onChange={(e) => setEditSubject(e.target.value)}
                placeholder="수학, 영어, 국어 등"
                className={ACADEMY_FIELD_CLASS}
              />
            </AcademyFormSection>
            <AcademyFormSection title="주소">
              <Input
                id="editAddress"
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
                placeholder="주소 입력"
                className={ACADEMY_FIELD_CLASS}
              />
            </AcademyFormSection>
            <AcademyFormSection title="설명">
              <Input
                id="editDescription"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="학원 설명"
                className={ACADEMY_FIELD_CLASS}
              />
            </AcademyFormSection>

            {/* Target Regions */}
            <AcademyFormSection title="타겟 지역" hint="여러 개 선택 가능">
              <div className="grid max-h-48 grid-cols-2 gap-2.5 overflow-y-auto rounded-lg border border-app-gray-100 bg-app-gray-50 p-3">
                {ALL_REGIONS.map(region => (
                  <div key={region.id} className="flex items-center gap-2">
                    <Checkbox 
                      id={`region-${region.id}`}
                      checked={editTargetRegions.includes(region.id)}
                      onCheckedChange={() => handleRegionToggle(region.id)}
                    />
                    <label 
                      htmlFor={`region-${region.id}`}
                      className="cursor-pointer text-body-md text-app-text"
                    >
                      {region.name}
                    </label>
                  </div>
                ))}
              </div>
              <p className="mt-1.5 text-body-sm text-app-gray-500">
                선택된 지역: {editTargetRegions.length}개
              </p>
            </AcademyFormSection>
            
            {/* Tags */}
            <AcademyFormSection title="학원 태그" hint="쉼표로 구분">
              <Input
                id="tags"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                placeholder="입시전문, 소수정예, 1:1 맞춤"
                className={ACADEMY_FIELD_CLASS}
              />
              <p className="mt-1.5 text-body-sm text-app-gray-500">
                예: 입시전문, 소수정예, 내신대비
              </p>
            </AcademyFormSection>

            {/* Target Tags */}
            <AcademyFormSection title="타겟 태그" hint="추천 알고리즘용">
              <Input
                id="targetTags"
                value={editTargetTags}
                onChange={(e) => setEditTargetTags(e.target.value)}
                placeholder="집중력부족, 수학약점, 내신대비"
                className={ACADEMY_FIELD_CLASS}
              />
              <p className="mt-1.5 text-body-sm text-app-gray-500">
                학부모 테스트 결과와 매칭되는 태그 (예: 집중력부족, 수학약점)
              </p>
            </AcademyFormSection>
          </div>

          <DialogFooter className={cn(DIALOG_FOOTER_CLASS, "pt-2")}>
            <Button
              variant="outline"
              className={cn(DIALOG_FOOTER_BUTTON_CLASS, "border-0 bg-app-gray-50 text-app-gray-700")}
              onClick={() => setEditingAcademy(null)}
              disabled={saving}
            >
              취소
            </Button>
            <Button className={DIALOG_FOOTER_BUTTON_CLASS} onClick={handleSaveEdit} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingAcademy} onOpenChange={() => setDeletingAcademy(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>학원 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              <strong className="font-medium text-app-text">{deletingAcademy?.name}</strong> 학원을 정말 삭제하시겠습니까?
              <br />
              <span className="text-app-error">이 작업은 되돌릴 수 없으며, 관련된 모든 데이터(강좌, 게시물 등)가 함께 삭제됩니다.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAcademy}
              disabled={deleting}
              className="bg-app-error-bg text-app-error"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminAcademiesPage;
