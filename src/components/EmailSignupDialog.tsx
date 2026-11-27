import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { logError } from "@/lib/errorLogger";
import type { AuthRole } from "@/lib/sendIdTokenToBackend";

// 앱 SignupOptionTile: 선택 시 green2 테두리 · 연한 green2 배경
const ROLE_TILE_CLASS =
  "h-11 rounded-lg border border-app-gray-100 bg-white px-1 text-body-md text-app-gray-300 transition-colors";
const ROLE_TILE_SELECTED_CLASS =
  "h-11 rounded-lg border border-app-green2 bg-app-green2/[0.12] px-1 text-body-md text-app-green2 transition-colors";

interface EmailSignupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  defaultRole?: AuthRole;
}

const EmailSignupDialog = ({ open, onOpenChange, onSuccess, defaultRole = "parent" }: EmailSignupDialogProps) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // 학생 가입은 아직 열지 않아, 기본값이 학생이면 학부모로 바꾼다.
  const initialRole: AuthRole = defaultRole === "student" ? "parent" : defaultRole;
  const [selectedRole, setSelectedRole] = useState<AuthRole>(initialRole);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setSelectedRole(initialRole);
  }, [open, initialRole]);

  const handleSignup = async () => {
    if (!email.trim() || !password.trim() || !confirmPassword.trim()) {
      toast.error("모든 항목을 입력해주세요");
      return;
    }
    if (password.length < 6) {
      toast.error("비밀번호는 6자 이상이어야 합니다");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("비밀번호가 일치하지 않습니다");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password.trim(),
        options: {
          data: { role: selectedRole },
        },
      });
      if (error) {
        const msg = error.message?.toLowerCase() ?? "";
        if (error.status === 429 || msg.includes("rate limit")) {
          toast.error("가입 요청이 많아 잠시 처리할 수 없습니다. 잠시 후 다시 시도해주세요.");
        } else if (msg.includes("invalid email") || msg.includes("unable to validate email")) {
          toast.error("유효하지 않은 이메일 형식입니다");
        } else if (msg.includes("already registered") || msg.includes("already in use") || msg.includes("user already exists")) {
          toast.error("이미 가입된 이메일입니다");
        } else if (msg.includes("password")) {
          toast.error("비밀번호는 6자 이상이어야 합니다");
        } else if (msg.includes("email address") && msg.includes("not authorized")) {
          toast.error("가입이 허용되지 않은 이메일입니다");
        } else {
          toast.error(error.message || "회원가입에 실패했습니다");
        }
        return;
      }
      if (data?.user?.id) {
        // 트리거가 role을 넣지만, student 등 선택 역할이 확실히 반영되도록 upsert
        const { error: roleError } = await supabase.from("user_roles").upsert(
          { user_id: data.user.id, role: selectedRole },
          { onConflict: "user_id" }
        );
        if (roleError) {
          logError("email-signup-dialog-role", roleError);
        }
        toast.success(
          data.session
            ? "회원가입이 완료되었습니다. 로그인해주세요."
            : "인증 메일을 보냈습니다. 메일의 링크로 인증한 뒤 로그인해주세요."
        );
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        onOpenChange(false);
        onSuccess();
      }
    } catch (error) {
      logError("email-signup-dialog", error);
      toast.error("회원가입에 실패했습니다");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-4rem)] max-w-sm gap-0 rounded-[20px] border-0 p-5 sm:rounded-[20px]">
        <DialogHeader className="text-left">
          <DialogTitle className="text-[18px] font-semibold leading-[26px] tracking-normal text-app-text">
            회원가입
          </DialogTitle>
        </DialogHeader>
        <div className="pt-4">
          <p className="text-body-sm text-app-text">가입 유형</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              aria-pressed={selectedRole === "parent"}
              className={selectedRole === "parent" ? ROLE_TILE_SELECTED_CLASS : ROLE_TILE_CLASS}
              onClick={() => setSelectedRole("parent")}
            >
              학부모
            </button>
            <button
              type="button"
              disabled
              aria-disabled
              title="학생 가입은 준비 중이에요"
              className={`${ROLE_TILE_CLASS} cursor-not-allowed bg-app-gray-50 text-app-gray-400`}
            >
              학생 (준비 중)
            </button>
            <button
              type="button"
              aria-pressed={selectedRole === "admin"}
              className={selectedRole === "admin" ? ROLE_TILE_SELECTED_CLASS : ROLE_TILE_CLASS}
              onClick={() => setSelectedRole("admin")}
            >
              학원 관리자
            </button>
          </div>
          <Input
            type="email"
            placeholder="이메일"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-5 h-12 px-3.5"
          />
          <Input
            type="password"
            placeholder="비밀번호"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2.5 h-12 px-3.5"
          />
          <Input
            type="password"
            placeholder="비밀번호 재입력"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-2.5 h-12 px-3.5"
          />
          <Button
            onClick={handleSignup}
            disabled={loading}
            size="lg"
            className="mt-6 w-full"
          >
            {loading ? "처리 중..." : "회원가입"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EmailSignupDialog;
