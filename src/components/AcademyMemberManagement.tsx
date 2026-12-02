import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAcademyMembership, AcademyMember } from "@/hooks/useAcademyMembership";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, RefreshCw, Crown, Shield, Settings, GraduationCap, UserCog } from "lucide-react";
import { logError } from "@/lib/errorLogger";
import {
  AcademyEmptyText,
  AcademyLoading,
  AcademySectionDivider,
  AcademyStatusBadge,
  AcademyTintedIcon,
} from "@/components/app/academy-seminar/AcademyUi";
import deleteIcon from "@/assets/app/academy/seminar_delete.png";

interface AcademyMemberManagementProps {
  academyId: string;
}

interface MemberWithProfile {
  id: string;
  user_id: string;
  role: string;
  grade: string;
  status: string;
  permissions: AcademyMember['permissions'];
  created_at: string;
  profile: {
    user_name: string | null;
    email: string | null;
  } | null;
}

const GRADE_OPTIONS = [
  { value: 'admin', label: '원장', icon: Crown },
  { value: 'vice_owner', label: '부원장', icon: Shield },
  { value: 'staff', label: '상담실장', icon: UserCog },
  { value: 'teacher', label: '강사', icon: GraduationCap },
];

/** 원장·부원장·상담실장 등급에 부여하는 전체 권한 */
function createFullPermissions(): AcademyMember["permissions"] {
  return {
    manage_classes: true,
    manage_teachers: true,
    manage_posts: true,
    manage_seminars: true,
    manage_consultations: true,
    view_analytics: true,
    manage_settings: true,
    manage_members: true,
    edit_profile: true,
  };
}

const GRADES_WITH_FULL_PERMISSIONS = new Set(["admin", "vice_owner", "staff"]);

// 섹션 제목(앱 학원 화면 공통: 16px SemiBold)
const SECTION_TITLE_CLASS = "text-title-md font-semibold text-app-text";

// 앱 참여 코드 화면 _ActionChip: 높이 30 · radius 8 · gray50 배경 · gray200 테두리
const CODE_CHIP_CLASS =
  "inline-flex h-[30px] items-center gap-1.5 rounded-lg border border-app-gray-200 bg-app-gray-50 px-2.5 text-body-md text-app-gray-800 disabled:opacity-50";

// 앱 수강 신청 카드 _CardButton: 높이 40 · radius 4 · gray300 테두리 · 13.5px SemiBold
const CARD_BUTTON_CLASS =
  "flex h-10 flex-1 items-center justify-center rounded border border-app-gray-300 text-[13.5px] font-semibold text-app-gray-800";

function getMemberDisplayName(profile: MemberWithProfile["profile"]): string {
  if (!profile) return "이름 없음";
  const name = (profile.user_name || "").trim();
  if (name) return name;
  if (profile.email) return profile.email;
  return "이름 없음";
}

const AcademyMemberManagement = ({ academyId }: AcademyMemberManagementProps) => {
  const { isOwner, generateJoinCode, primaryAcademy, refetch, memberships } = useAcademyMembership();
  const [members, setMembers] = useState<MemberWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [joinCode, setJoinCode] = useState<string | null>(null);
  
  // Permission editing
  const [editingMember, setEditingMember] = useState<MemberWithProfile | null>(null);
  const [editedPermissions, setEditedPermissions] = useState<AcademyMember['permissions'] | null>(null);
  const [saving, setSaving] = useState(false);

  const isAcademyOwner = isOwner(academyId);
  
  // Check if user is an approved member of this academy (not just owner)
  const isApprovedMember = memberships.some(
    m => m.membership.academy_id === academyId && m.membership.status === 'approved'
  );
  
  // Check if user has manage_members permission
  const currentMembership = memberships.find(
    m => m.membership.academy_id === academyId && m.membership.status === 'approved'
  );
  const hasManageMembersPermission = isAcademyOwner || 
    (currentMembership?.membership.permissions as Record<string, boolean>)?.manage_members === true;

  useEffect(() => {
    fetchMembers();
    fetchJoinCode();
  }, [academyId]);

  const fetchJoinCode = async () => {
    const { data } = await supabase
      .from('academies')
      .select('join_code')
      .eq('id', academyId)
      .single();
    
    if (data) {
      setJoinCode(data.join_code);
    }
  };

  const fetchMembers = async () => {
    try {
      const { data: memberData, error } = await supabase
        .from('academy_members')
        .select('*')
        .eq('academy_id', academyId)
        .order('created_at');

      if (error) throw error;

      // Fetch profiles for each member
      if (memberData && memberData.length > 0) {
        const userIds = memberData.map(m => m.user_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, user_name, email')
          .in('id', userIds);

        const membersWithProfiles = memberData.map(member => ({
          ...member,
          grade: (member as any).grade || 'staff',
          permissions: member.permissions as AcademyMember['permissions'],
          profile: profiles?.find(p => p.id === member.user_id) || null,
        }));

        setMembers(membersWithProfiles);
      } else {
        setMembers([]);
      }
    } catch (error) {
      logError('Fetch Members', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCode = async () => {
    setGenerating(true);
    const result = await generateJoinCode(academyId);
    setGenerating(false);

    if (result.success) {
      setJoinCode(result.code || null);
      toast.success("새 참여 코드가 생성되었습니다");
    } else {
      toast.error(result.error || "코드 생성에 실패했습니다");
    }
  };

  const copyCode = () => {
    if (joinCode) {
      navigator.clipboard.writeText(joinCode);
      toast.success("참여 코드가 복사되었습니다");
    }
  };

  const openPermissionDialog = (member: MemberWithProfile) => {
    setEditingMember(member);
    setEditedPermissions({ ...member.permissions });
  };

  const handlePermissionChange = (key: keyof AcademyMember['permissions'], value: boolean) => {
    if (editedPermissions) {
      setEditedPermissions({ ...editedPermissions, [key]: value });
    }
  };

  const savePermissions = async () => {
    if (!editingMember || !editedPermissions) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('academy_members')
        .update({ permissions: editedPermissions as any })
        .eq('id', editingMember.id);

      if (error) throw error;

      toast.success("권한이 수정되었습니다");
      setEditingMember(null);
      fetchMembers();
    } catch (error) {
      logError('Save Permissions', error);
      toast.error("권한 저장에 실패했습니다");
    } finally {
      setSaving(false);
    }
  };

  const removeMember = async (memberId: string) => {
    if (!confirm("정말로 이 관리자를 제거하시겠습니까?")) return;

    try {
      const { error } = await supabase
        .from('academy_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      toast.success("관리자가 제거되었습니다");
      fetchMembers();
    } catch (error) {
      logError('Remove Member', error);
      toast.error("관리자 제거에 실패했습니다");
    }
  };

  const permissionLabels: Record<keyof AcademyMember['permissions'], string> = {
    manage_classes: "수업 관리",
    manage_teachers: "강사 관리",
    manage_posts: "게시물 관리",
    manage_seminars: "설명회 관리",
    manage_consultations: "상담 관리",
    view_analytics: "통계 조회",
    manage_settings: "설정 관리",
    manage_members: "멤버 관리",
    edit_profile: "학원 프로필 편집",
  };

  const approveMember = async (memberId: string) => {
    try {
      const { error } = await supabase
        .from('academy_members')
        .update({ status: 'approved' })
        .eq('id', memberId);

      if (error) throw error;

      toast.success("관리자가 승인되었습니다");
      fetchMembers();
    } catch (error) {
      logError('Approve Member', error);
      toast.error("승인에 실패했습니다");
    }
  };

  const rejectMember = async (memberId: string) => {
    if (!confirm("정말로 이 참여 요청을 거절하시겠습니까?")) return;

    try {
      const { error } = await supabase
        .from('academy_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      toast.success("참여 요청이 거절되었습니다");
      fetchMembers();
    } catch (error) {
      logError('Reject Member', error);
      toast.error("거절에 실패했습니다");
    }
  };

  const handleGradeChange = async (memberId: string, newGrade: string) => {
    const approvedAdminGradeMembers = members.filter(
      (m) => m.status === "approved" && m.role !== "owner" && (m.grade || "staff") === "admin"
    );
    const targetMember = members.find((m) => m.id === memberId);
    const isTargetCurrentAdminGrade = targetMember && (targetMember.grade || "staff") === "admin";
    const isDowngradeFromLastAdminGrade =
      Boolean(isTargetCurrentAdminGrade) &&
      newGrade !== "admin" &&
      approvedAdminGradeMembers.length <= 1;

    if (isDowngradeFromLastAdminGrade) {
      toast.error("최소 1명의 원장 직급(원장)이 필요하여 변경할 수 없습니다");
      return;
    }

    try {
      const payload: { grade: string; permissions?: AcademyMember["permissions"] } = {
        grade: newGrade,
      };
      if (GRADES_WITH_FULL_PERMISSIONS.has(newGrade)) {
        payload.permissions = createFullPermissions();
      }

      const { error } = await supabase
        .from("academy_members")
        .update(payload as Record<string, unknown>)
        .eq("id", memberId);

      if (error) throw error;

      toast.success(
        GRADES_WITH_FULL_PERMISSIONS.has(newGrade)
          ? "등급이 변경되었고, 모든 권한이 켜졌습니다"
          : "등급이 변경되었습니다"
      );
      fetchMembers();
      refetch();
    } catch (error) {
      logError('Change Grade', error);
      toast.error("등급 변경에 실패했습니다");
    }
  };

  const getGradeLabel = (role: string, grade?: string) => {
    if (role === 'owner') return '원장';
    switch (grade) {
      case 'admin':
        return '원장';
      case 'vice_owner':
        return '부원장';
      case 'staff':
        return '상담실장';
      case 'teacher':
        return '강사';
      default:
        return '상담실장';
    }
  };

  const getGradeIcon = (role: string, grade?: string) => {
    if (role === 'owner') return Crown;
    switch (grade) {
      case 'admin':
        return Crown;
      case 'vice_owner':
        return Shield;
      case 'staff':
        return UserCog;
      case 'teacher':
        return GraduationCap;
      default:
        return UserCog;
    }
  };

  // If not an approved member, don't show anything
  if (!isApprovedMember) {
    return null;
  }

  const pendingMembers = members.filter(m => m.status === 'pending');
  const approvedMembers = members.filter(m => m.status === 'approved');

  return (
    <div>
      {/* 제목 · 안내 */}
      <div className="px-5 pb-4 pt-5">
        <h2 className="text-title-lg font-semibold text-app-text">
          {isAcademyOwner ? '멤버 관리' : '멤버 목록'}
        </h2>
        <p className="mt-0.5 text-body-md text-app-gray-600">
          {isAcademyOwner ? '학원 멤버를 초대하고 권한을 설정하세요' : '학원에 등록된 멤버 목록입니다'}
        </p>
      </div>

      {/* Join Code Section - Only show to owner */}
      {isAcademyOwner && (
        <>
          <AcademySectionDivider />
          <div className="px-5 py-5">
            <p className={SECTION_TITLE_CLASS}>참여 코드</p>
            {joinCode ? (
              <div className="mt-3 flex h-[94px] items-center justify-evenly rounded-lg border border-app-green2 bg-white px-4">
                {joinCode.split('').map((char, index) => (
                  <span key={index} className="text-[36px] font-bold leading-none text-app-gray-900">
                    {char}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-lg border border-app-gray-100 px-4 py-6 text-center text-body-md text-app-gray-500">
                참여 코드를 생성하면 다른 관리자가 이 학원에 참여할 수 있습니다
              </p>
            )}
            <div className="mt-5 flex items-center gap-2">
              {joinCode && (
                <button type="button" className={CODE_CHIP_CLASS} onClick={copyCode}>
                  <Copy className="h-4 w-4" />
                  복사
                </button>
              )}
              <button
                type="button"
                className={CODE_CHIP_CLASS}
                onClick={handleGenerateCode}
                disabled={generating}
              >
                <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
                {joinCode ? '코드 재생성' : '코드 생성'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Pending Members List - Only show to owner */}
      {isAcademyOwner && pendingMembers.length > 0 && (
        <>
          <AcademySectionDivider />
          <div className="px-5 py-5">
            <p className={SECTION_TITLE_CLASS}>승인 대기 중</p>
            <div className="mt-3 space-y-3">
              {pendingMembers.map((member) => (
                <div key={member.id} className="rounded-xl border border-app-gray-100 bg-white p-4">
                  <AcademyStatusBadge size="md" tone="waiting">대기중</AcademyStatusBadge>
                  <p className="mt-2.5 break-all text-[15px] font-bold leading-[21px] text-app-text">
                    {getMemberDisplayName(member.profile)}
                  </p>
                  {member.profile?.email && (
                    <p className="mt-1 break-all text-[13px] leading-[18px] text-app-gray-600">
                      {member.profile.email}
                    </p>
                  )}
                  <div className="mt-3.5 flex gap-2">
                    <button
                      type="button"
                      className={`${CARD_BUTTON_CLASS} bg-app-mint`}
                      onClick={() => approveMember(member.id)}
                    >
                      승인
                    </button>
                    <button
                      type="button"
                      className={`${CARD_BUTTON_CLASS} bg-app-coral-bg`}
                      onClick={() => rejectMember(member.id)}
                    >
                      거절
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Approved Members List */}
      <AcademySectionDivider />
      <div className="py-5">
        <p className={`${SECTION_TITLE_CLASS} px-5`}>현재 학원 멤버</p>
        {loading ? (
          <AcademyLoading className="py-[60px]" />
        ) : approvedMembers.length === 0 ? (
          <AcademyEmptyText className="py-[60px] font-normal">등록된 관리자가 없습니다</AcademyEmptyText>
        ) : (
          <div className="mt-1">
            {approvedMembers.map((member) => {
              const GradeIcon = getGradeIcon(member.role, member.grade);
              const isOwnerMember = member.role === 'owner';
              const approvedAdminGradeCount = members.filter(
                (m) => m.status === "approved" && m.role !== "owner" && (m.grade || "staff") === "admin"
              ).length;
              const isLastAdminGradeMember =
                !isOwnerMember &&
                (member.grade || "staff") === "admin" &&
                approvedAdminGradeCount <= 1;
              return (
                <div key={member.id} className="flex items-center px-5 py-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-app-gray-50 text-app-gray-800">
                    <GradeIcon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div className="ml-3 min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold leading-[22px] text-app-text">
                      {getMemberDisplayName(member.profile)}
                    </p>
                    {member.profile?.email && (
                      <p className="truncate text-[12px] leading-[18px] text-app-gray-500">
                        {member.profile.email}
                      </p>
                    )}
                  </div>
                  <div className="ml-2.5 flex shrink-0 items-center gap-1">
                    {/* Grade selector - available to those with manage_members permission, but not for owner */}
                    {hasManageMembersPermission && !isOwnerMember ? (
                      <Select
                        value={member.grade || 'staff'}
                        onValueChange={(value) => {
                          if (isLastAdminGradeMember && value !== "admin") {
                            toast.error("현재 학원의 마지막 원장 직급은 다른 직급으로 변경할 수 없습니다");
                            return;
                          }
                          void handleGradeChange(member.id, value);
                        }}
                      >
                        <SelectTrigger className="h-[34px] w-[92px] rounded border-app-gray-100 px-2.5 text-[12px] font-medium text-app-gray-800">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {GRADE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <span className="flex items-center gap-2">
                                <option.icon className="w-3 h-3" />
                                {option.label}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <AcademyStatusBadge size="md" tone={isOwnerMember ? 'upcoming' : 'closed'}>
                        {getGradeLabel(member.role, member.grade)}
                      </AcademyStatusBadge>
                    )}
                    {/* Only show management buttons to owner */}
                    {isAcademyOwner && member.role !== 'owner' && (
                      <>
                        <button
                          type="button"
                          aria-label="권한 설정"
                          className="flex h-[34px] w-[30px] items-center justify-center text-app-gray-700"
                          onClick={() => openPermissionDialog(member)}
                        >
                          <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          aria-label="멤버 제거"
                          className="flex h-[34px] w-[30px] items-center justify-center text-app-gray-700"
                          onClick={() => removeMember(member.id)}
                        >
                          <AcademyTintedIcon src={deleteIcon} size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Permission Edit Dialog */}
      <Dialog open={!!editingMember} onOpenChange={() => setEditingMember(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-left text-[16px] font-bold leading-[22px] text-app-text">
              권한 설정
            </DialogTitle>
            <DialogDescription className="text-left text-body-md text-app-gray-600">
              {editingMember ? (getMemberDisplayName(editingMember.profile) === "이름 없음" ? "관리자" : getMemberDisplayName(editingMember.profile)) : "관리자"}의 권한을 설정합니다
            </DialogDescription>
          </DialogHeader>

          <div className="divide-y divide-app-gray-100">
            {editedPermissions && Object.entries(permissionLabels).map(([key, label]) => (
              <div key={key} className="flex h-12 items-center justify-between">
                <Label htmlFor={key} className="text-body-md font-medium text-app-text">{label}</Label>
                <Switch
                  id={key}
                  checked={editedPermissions[key as keyof AcademyMember['permissions']]}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(key as keyof AcademyMember['permissions'], checked)
                  }
                />
              </div>
            ))}
          </div>

          <DialogFooter className="flex-row gap-2 space-x-0 sm:space-x-0">
            <Button
              variant="ghost"
              size="lg"
              className="flex-1 bg-app-gray-50 text-app-gray-800 hover:bg-app-gray-100"
              onClick={() => setEditingMember(null)}
            >
              취소
            </Button>
            <Button size="lg" className="flex-1" onClick={savePermissions} disabled={saving}>
              {saving ? '저장 중...' : '저장'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AcademyMemberManagement;
