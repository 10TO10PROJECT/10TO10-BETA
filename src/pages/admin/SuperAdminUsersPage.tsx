import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { logError } from "@/lib/errorLogger";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Users,
  Search,
  Loader2,
  Shield,
  UserCheck,
  UserX,
  Trash2,
  Eye,
  KeyRound,
  Phone,
  Mail,
  Calendar
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface UserWithRole {
  id: string;
  user_id: string;
  role: 'parent' | 'admin' | 'student';
  is_super_admin: boolean;
  require_password_change: boolean;
  profile: {
    user_name: string | null;
    email: string | null;
    phone: string | null;
    learning_style: string | null;
    created_at: string;
    updated_at: string;
  } | null;
}

type UserRole = UserWithRole['role'];

const ROLE_TONE: Record<UserRole, "mint" | "upcoming" | "gray"> = {
  admin: "mint",
  student: "upcoming",
  parent: "gray",
};

const STAT_CARD_CLASS = "flex flex-col items-center rounded-xl px-1 py-4 text-center";
const STAT_VALUE_CLASS = "text-headline font-bold";
const STAT_LABEL_CLASS = "mt-0.5 text-body-sm font-medium text-app-text-sub";
const ICON_BUTTON_CLASS = "flex h-9 w-9 items-center justify-center rounded-lg text-app-gray-700 active:bg-app-gray-50";
const DETAIL_ROW_CLASS = "flex items-center gap-3 rounded-lg bg-app-gray-50 p-3";
const DETAIL_LABEL_CLASS = "text-body-sm text-app-gray-600";
const DETAIL_VALUE_CLASS = "text-title-md font-medium text-app-gray-900";
const DIALOG_TITLE_CLASS = "flex items-center gap-2 text-title-lg font-semibold text-app-gray-900";

const SuperAdminUsersPage = () => {
  const navigate = useNavigate();
  const { isSuperAdmin, loading: authLoading } = useSuperAdmin();
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<UserWithRole | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [tempPwDialogOpen, setTempPwDialogOpen] = useState(false);
  const [targetUserForReset, setTargetUserForReset] = useState<UserWithRole | null>(null);
  const [tempPassword, setTempPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);

  useEffect(() => {
    if (!authLoading && isSuperAdmin) {
      fetchUsers();
    }
  }, [authLoading, isSuperAdmin]);

  const fetchUsers = async () => {
    try {
      // Fetch user_roles with profile data
      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('*');

      if (rolesError) throw rolesError;

      // Fetch all profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, user_name, email, phone, learning_style, created_at, updated_at');

      if (profilesError) throw profilesError;

      // Combine data
      const combinedUsers = rolesData?.map(role => {
        const profile = profilesData?.find(p => p.id === role.user_id);
        return {
          ...role,
          profile: profile || null
        };
      }) || [];

      setUsers(combinedUsers);
    } catch (error) {
      logError('SuperAdminUsers Fetch', error);
      toast.error("사용자 목록을 불러오는데 실패했습니다");
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: 'parent' | 'admin' | 'student') => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .update({ role: newRole })
        .eq('user_id', userId);

      if (error) throw error;
      
      const roleLabel = newRole === 'admin' ? '학원' : newRole === 'student' ? '학생' : '학부모';
      toast.success(`역할이 ${roleLabel}로 변경되었습니다`);
      fetchUsers();
    } catch (error) {
      logError('SuperAdminUsers RoleChange', error);
      toast.error("역할 변경에 실패했습니다");
    }
  };

  const toggleSuperAdmin = async (userId: string, currentStatus: boolean) => {
    if (!confirm(currentStatus 
      ? "슈퍼관리자 권한을 해제하시겠습니까?" 
      : "슈퍼관리자 권한을 부여하시겠습니까?")) {
      return;
    }

    try {
      const { error } = await supabase
        .from('user_roles')
        .update({ is_super_admin: !currentStatus })
        .eq('user_id', userId);

      if (error) throw error;
      
      toast.success(currentStatus 
        ? "슈퍼관리자 권한이 해제되었습니다" 
        : "슈퍼관리자 권한이 부여되었습니다");
      fetchUsers();
    } catch (error) {
      logError('SuperAdminUsers ToggleSuperAdmin', error);
      toast.error("권한 변경에 실패했습니다");
    }
  };

  const handleDeleteUser = async (userId: string, userName: string | null) => {
    if (!confirm(`정말 "${userName || '이름 없음'}" 사용자를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`)) {
      return;
    }

    try {
      // Delete from user_roles first (this will cascade delete related data)
      const { error: roleError } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId);

      if (roleError) throw roleError;

      // Delete from profiles
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (profileError) throw profileError;
      
      toast.success("사용자가 삭제되었습니다");
      fetchUsers();
    } catch (error) {
      logError('SuperAdminUsers Delete', error);
      toast.error("사용자 삭제에 실패했습니다");
    }
  };

  const handleViewDetail = (user: UserWithRole) => {
    setSelectedUser(user);
    setDetailDialogOpen(true);
  };

  /** Auth 정책에 따라 특수문자가 거절되는 경우가 있어 영문+숫자만 사용 */
  const generateTemporaryPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    let result = "";
    for (let i = 0; i < 16; i += 1) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
    return result;
  };

  const openTempPasswordDialog = (user: UserWithRole) => {
    setTargetUserForReset(user);
    setTempPassword(generateTemporaryPassword());
    setTempPwDialogOpen(true);
  };

  const handleResetPassword = async () => {
    if (!targetUserForReset) return;
    const trimmed = tempPassword.trim();
    if (trimmed.length < 8) {
      toast.error("임시 비밀번호는 8자 이상이어야 합니다");
      return;
    }

    setResettingPassword(true);
    try {
      const baseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "") ?? "";
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";
      const url = `${baseUrl}/functions/v1/admin-reset-user-password`;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      };
      if (import.meta.env.DEV && import.meta.env.VITE_DEV_BYPASS_KEY) {
        headers["x-dev-bypass-key"] = import.meta.env.VITE_DEV_BYPASS_KEY;
      }

      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          userId: targetUserForReset.user_id.trim().toLowerCase(),
          tempPassword: trimmed,
          email: (targetUserForReset.profile?.email ?? "").trim(),
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        ok?: boolean;
        mode?: string;
        new_user_id?: string;
        login_email?: string;
      };
      if (!res.ok) {
        const msg =
          typeof json.error === "string" && json.error.length > 0
            ? json.error
            : `요청 실패 (${res.status})`;
        toast.error(msg);
        logError("SuperAdminUsers ResetPassword", new Error(msg));
        return;
      }

      await navigator.clipboard.writeText(trimmed).catch(() => undefined);
      if (json.mode === "recreated" && json.new_user_id) {
        toast.success(
          `Auth 계정을 재생성했습니다. 임시 비밀번호가 클립보드에 복사되었습니다. (아이디: ${json.login_email ?? "확인 필요"})`
        );
      } else {
        toast.success("임시 비밀번호가 발급되었습니다. 클립보드에 복사되었습니다.");
      }
      setTempPwDialogOpen(false);
      setTargetUserForReset(null);
      setTempPassword("");
      fetchUsers();
    } catch (error) {
      logError("SuperAdminUsers ResetPassword", error);
      toast.error("임시 비밀번호 발급에 실패했습니다");
    } finally {
      setResettingPassword(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.profile?.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.profile?.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = filterRole === "all" || user.role === filterRole;
    
    return matchesSearch && matchesRole;
  });

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-app-green2" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-app-shell flex flex-col items-center justify-center px-10">
        <Shield className="mb-4 h-14 w-14 text-app-gray-300" strokeWidth={1.5} />
        <h1 className="mb-6 text-title-lg font-semibold text-app-gray-900">접근 권한이 없습니다</h1>
        <Button size="lg" className="px-6" onClick={() => navigate('/admin/home')}>돌아가기</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-10">
      <AppHeader title="사용자 관리" showLogo onBack={() => navigate('/admin/super')} />

      <main className="mx-auto max-w-lg">
        <div className="px-5 pt-5">
          {/* Stats */}
          <div className="grid grid-cols-4 gap-2">
            <div className={`${STAT_CARD_CLASS} bg-app-gray-50`}>
              <p className={`${STAT_VALUE_CLASS} text-app-text`}>{users.length}</p>
              <p className={STAT_LABEL_CLASS}>전체</p>
            </div>
            <div className={`${STAT_CARD_CLASS} bg-app-yellow-bg`}>
              <p className={`${STAT_VALUE_CLASS} text-app-coral`}>
                {users.filter(u => u.role === 'parent').length}
              </p>
              <p className={STAT_LABEL_CLASS}>학부모</p>
            </div>
            <div className={`${STAT_CARD_CLASS} bg-app-blue-bg`}>
              <p className={`${STAT_VALUE_CLASS} text-app-purple`}>
                {users.filter(u => u.role === 'student').length}
              </p>
              <p className={STAT_LABEL_CLASS}>학생</p>
            </div>
            <div className={`${STAT_CARD_CLASS} bg-app-mint`}>
              <p className={`${STAT_VALUE_CLASS} text-app-primary-deep`}>
                {users.filter(u => u.role === 'admin').length}
              </p>
              <p className={STAT_LABEL_CLASS}>학원</p>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="mt-4 flex gap-2">
            <div className="flex h-11 min-w-0 flex-1 items-center rounded-lg border border-app-gray-100 bg-white px-3">
              <Search className="h-5 w-5 shrink-0 text-app-gray-400" strokeWidth={1.75} />
              <input
                type="text"
                placeholder="이름 또는 이메일로 검색"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ml-2 h-full min-w-0 flex-1 bg-transparent text-body-md text-app-gray-900 placeholder:text-app-gray-400 focus:outline-none"
              />
            </div>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-28">
                <SelectValue placeholder="역할" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="parent">학부모</SelectItem>
                <SelectItem value="student">학생</SelectItem>
                <SelectItem value="admin">학원</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Users List */}
          <h2 className="mt-6 flex items-center gap-1.5 text-title-md font-semibold text-app-gray-900">
            <Users className="h-[18px] w-[18px] text-app-green2" />
            사용자 목록 ({filteredUsers.length})
          </h2>
        </div>

        {filteredUsers.length === 0 ? (
          <p className="py-16 text-center text-body-md text-app-text-sub">
            {searchQuery || filterRole !== "all"
              ? "검색 결과가 없습니다"
              : "등록된 사용자가 없습니다"}
          </p>
        ) : (
          <div className="mt-1 divide-y divide-app-gray-100">
            {filteredUsers.map((user) => (
              <div key={user.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 cursor-pointer" onClick={() => handleViewDetail(user)}>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-title-md font-semibold text-app-text">
                        {user.profile?.user_name || "이름 없음"}
                      </h4>
                      <AppTag tone={ROLE_TONE[user.role] ?? "gray"}>
                        {user.role === 'admin' ? '학원' : user.role === 'student' ? '학생' : '학부모'}
                      </AppTag>
                      {user.is_super_admin && (
                        <AppTag tone="purple">
                          <Shield className="w-3 h-3 mr-1" />
                          슈퍼
                        </AppTag>
                      )}
                      {user.require_password_change && (
                        <AppTag tone="waiting">첫 로그인 비번 변경 대기</AppTag>
                      )}
                    </div>
                    <p className="mt-1 truncate text-body-md text-app-gray-700">
                      {user.profile?.email || "이메일 없음"}
                    </p>
                    <p className="mt-0.5 text-body-sm text-app-gray-500">
                      가입일: {user.profile?.created_at
                        ? new Date(user.profile.created_at).toLocaleDateString('ko-KR')
                        : "알 수 없음"}
                    </p>
                  </div>
                  <div className="flex shrink-0">
                    <button
                      type="button"
                      aria-label="상세 보기"
                      className={ICON_BUTTON_CLASS}
                      onClick={() => handleViewDetail(user)}
                    >
                      <Eye className="w-[18px] h-[18px]" />
                    </button>
                    <button
                      type="button"
                      aria-label="임시 비밀번호 발급"
                      className={ICON_BUTTON_CLASS}
                      onClick={() => openTempPasswordDialog(user)}
                      title="임시 비밀번호 발급"
                    >
                      <KeyRound className="w-[18px] h-[18px]" />
                    </button>
                    <button
                      type="button"
                      aria-label="사용자 삭제"
                      className={ICON_BUTTON_CLASS}
                      onClick={() => handleDeleteUser(user.user_id, user.profile?.user_name)}
                    >
                      <Trash2 className="w-[18px] h-[18px] text-app-error" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <Select
                    value={user.role}
                    onValueChange={(value) => handleRoleChange(user.user_id, value as 'parent' | 'admin' | 'student')}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="parent">
                        <div className="flex items-center gap-2">
                          <UserCheck className="w-4 h-4" />
                          학부모
                        </div>
                      </SelectItem>
                      <SelectItem value="student">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          학생
                        </div>
                      </SelectItem>
                      <SelectItem value="admin">
                        <div className="flex items-center gap-2">
                          <UserX className="w-4 h-4" />
                          학원
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <button
                    type="button"
                    className={
                      user.is_super_admin
                        ? "flex h-11 shrink-0 items-center rounded-lg bg-app-error-bg px-3.5 text-body-md font-semibold text-app-error"
                        : "flex h-11 shrink-0 items-center rounded-lg border border-app-gray-200 bg-white px-3.5 text-body-md font-semibold text-app-gray-800"
                    }
                    onClick={() => toggleSuperAdmin(user.user_id, user.is_super_admin || false)}
                  >
                    <Shield className="w-4 h-4 mr-1" />
                    {user.is_super_admin ? "슈퍼 해제" : "슈퍼 부여"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* User Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="w-[calc(100%-2.5rem)] max-w-sm">
          <DialogHeader>
            <DialogTitle className={DIALOG_TITLE_CLASS}>
              <Users className="w-5 h-5 text-app-green2" />
              사용자 상세 정보
            </DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 flex-wrap">
                <AppTag tone={ROLE_TONE[selectedUser.role] ?? "gray"}>
                  {selectedUser.role === 'admin' ? '학원' : selectedUser.role === 'student' ? '학생' : '학부모'}
                </AppTag>
                {selectedUser.is_super_admin && (
                  <AppTag tone="purple">
                    <Shield className="w-3 h-3 mr-1" />
                    슈퍼관리자
                  </AppTag>
                )}
              </div>

              <div className="space-y-2">
                <div className={DETAIL_ROW_CLASS}>
                  <Users className="w-5 h-5 text-app-gray-500" />
                  <div>
                    <p className={DETAIL_LABEL_CLASS}>이름</p>
                    <p className={DETAIL_VALUE_CLASS}>{selectedUser.profile?.user_name || "이름 없음"}</p>
                  </div>
                </div>

                <div className={DETAIL_ROW_CLASS}>
                  <Mail className="w-5 h-5 text-app-gray-500" />
                  <div className="min-w-0">
                    <p className={DETAIL_LABEL_CLASS}>이메일</p>
                    <p className={`${DETAIL_VALUE_CLASS} break-all`}>{selectedUser.profile?.email || "이메일 없음"}</p>
                  </div>
                </div>

                <div className={DETAIL_ROW_CLASS}>
                  <Phone className="w-5 h-5 text-app-gray-500" />
                  <div>
                    <p className={DETAIL_LABEL_CLASS}>전화번호</p>
                    <p className={DETAIL_VALUE_CLASS}>{selectedUser.profile?.phone || "미등록"}</p>
                  </div>
                </div>

                <div className={DETAIL_ROW_CLASS}>
                  <Calendar className="w-5 h-5 text-app-gray-500" />
                  <div>
                    <p className={DETAIL_LABEL_CLASS}>가입일</p>
                    <p className={DETAIL_VALUE_CLASS}>
                      {selectedUser.profile?.created_at
                        ? new Date(selectedUser.profile.created_at).toLocaleDateString('ko-KR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })
                        : "알 수 없음"}
                    </p>
                  </div>
                </div>

                {selectedUser.profile?.learning_style && (
                  <div className={DETAIL_ROW_CLASS}>
                    <div className="w-5 h-5 text-center">🎯</div>
                    <div>
                      <p className={DETAIL_LABEL_CLASS}>학습 성향</p>
                      <p className={DETAIL_VALUE_CLASS}>{selectedUser.profile.learning_style}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setDetailDialogOpen(false)}
                >
                  닫기
                </Button>
                <Button
                  size="lg"
                  className="bg-app-error-bg px-5 text-app-error hover:bg-app-error-bg"
                  onClick={() => {
                    setDetailDialogOpen(false);
                    handleDeleteUser(selectedUser.user_id, selectedUser.profile?.user_name);
                  }}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  삭제
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={tempPwDialogOpen} onOpenChange={setTempPwDialogOpen}>
        <DialogContent className="w-[calc(100%-2.5rem)] max-w-sm">
          <DialogHeader>
            <DialogTitle className={DIALOG_TITLE_CLASS}>
              <KeyRound className="w-5 h-5 text-app-green2" />
              임시 비밀번호 발급
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-body-md text-app-text-sub">
              대상: <span className="font-medium text-app-gray-900">{targetUserForReset?.profile?.user_name || "이름 없음"}</span>
            </p>
            <Input
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
              placeholder="임시 비밀번호 (8자 이상)"
            />
            <p className="text-body-sm text-app-gray-600">
              발급 후 해당 사용자는 첫 로그인 시 비밀번호를 반드시 변경해야 합니다.
            </p>
            <div className="flex gap-2">
              <Button
                size="lg"
                variant="outline"
                className="flex-1"
                onClick={() => setTempPwDialogOpen(false)}
                disabled={resettingPassword}
              >
                취소
              </Button>
              <Button
                size="lg"
                className="flex-1"
                onClick={handleResetPassword}
                disabled={resettingPassword}
              >
                {resettingPassword ? "발급 중..." : "발급하기"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminUsersPage;
