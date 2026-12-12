// 홈 글 목록 아래의 안내. 앱 research_feed.dart ResearchFeedPanel 하단 부분.
//  - 자녀가 없으면 "학교·학년 정보가 없으면 공통 정보를 보여드려요" + 자녀 정보 추가
//  - 새 학년도에 학년 확인이 필요하면 "N학년도 학년을 확인해 주세요" + 학년 확인 다이얼로그
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiErrorMessage } from "@/lib/api/client";
import {
  confirmResearchProfile,
  fetchChildCount,
  fetchResearchProfile,
  type ResearchProfile,
} from "@/lib/api/research";
import { logError } from "@/lib/errorLogger";
import { RESEARCH_GRADES, TextAction } from "./parts";

const CHILD_ADD_PATH = "/p/children/add";

type ChildrenState = "loading" | "error" | "empty" | "present";

interface ResearchProfileNoticeProps {
  /** 학년 확인을 저장한 뒤 글 목록을 다시 읽게 한다. */
  onChanged: () => void;
}

interface GradeConfirmDialogProps {
  year: number;
  initialGrade: string | null;
  onClose: () => void;
  onConfirm: (grade: string) => void;
}

const GradeConfirmDialog = ({ year, initialGrade, onClose, onConfirm }: GradeConfirmDialogProps) => {
  const knownInitial = RESEARCH_GRADES.some((grade) => grade.apiValue === initialGrade) ? initialGrade : null;
  const [grade, setGrade] = useState<string | null>(knownInitial);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader className="text-left">
          <DialogTitle>{`${year}학년도 현재 학년 확인`}</DialogTitle>
          <DialogDescription>현재 재학 학년을 선택해 주세요. 예비 학년으로 자동 진급하지 않아요.</DialogDescription>
        </DialogHeader>
        <Select value={grade ?? undefined} onValueChange={setGrade}>
          <SelectTrigger aria-label="현재 학년">
            <SelectValue placeholder="현재 학년 선택" />
          </SelectTrigger>
          <SelectContent>
            {RESEARCH_GRADES.map((item) => (
              <SelectItem key={item.apiValue} value={item.apiValue}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter className="flex-row justify-end gap-1">
          <TextAction onClick={onClose}>나중에</TextAction>
          <TextAction disabled={grade === null} onClick={() => grade !== null && onConfirm(grade)}>
            확인
          </TextAction>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/** 학년 확인이 필요한 프로필인지 (앱과 같은 조건) */
const needsConfirmation = (profile: ResearchProfile | null): profile is ResearchProfile & { currentAcademicYear: number } =>
  profile !== null &&
  profile.needsAcademicYearConfirmation &&
  (profile.childId !== null || (profile.grade ?? null) !== null) &&
  profile.currentAcademicYear !== null;

const ResearchProfileNotice = ({ onChanged }: ResearchProfileNoticeProps) => {
  const navigate = useNavigate();
  const [children, setChildren] = useState<ChildrenState>("loading");
  const [profile, setProfile] = useState<ResearchProfile | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async (isCancelled: () => boolean = () => false) => {
    const [childResult, profileResult] = await Promise.allSettled([fetchChildCount(), fetchResearchProfile()]);
    if (isCancelled()) return;
    if (childResult.status === "fulfilled") {
      setChildren(childResult.value === 0 ? "empty" : "present");
    } else {
      logError("ResearchProfileNotice.children", childResult.reason);
      setChildren("error");
    }
    if (profileResult.status === "fulfilled") {
      setProfile(profileResult.value);
    } else {
      // 프로필을 못 읽으면 앱처럼 학년 확인 안내를 숨긴다.
      logError("ResearchProfileNotice.profile", profileResult.reason);
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  const confirmGrade = async (target: ResearchProfile & { currentAcademicYear: number }, grade: string) => {
    setDialogOpen(false);
    try {
      await confirmResearchProfile({
        childId: target.childId,
        grade,
        gradeAcademicYear: target.currentAcademicYear,
      });
      await load();
      onChanged();
    } catch (error) {
      logError("ResearchProfileNotice.confirm", error);
      toast.error(apiErrorMessage(error, "학년 확인을 저장하지 못했어요."));
    }
  };

  return (
    <div className="px-5 pt-2 text-body-md text-app-text">
      {children === "empty" && (
        <div>
          <p className="py-3">학교·학년 정보가 없으면 공통 정보를 보여드려요.</p>
          <TextAction onClick={() => navigate(CHILD_ADD_PATH)}>자녀 정보 추가</TextAction>
        </div>
      )}
      {children === "error" && <p>자녀 정보를 확인하지 못했어요. 저장된 프로필 기준으로 조회해요.</p>}
      {needsConfirmation(profile) && (
        <>
          <div className="flex items-center py-2">
            <div className="min-w-0 flex-1">
              <p className="text-title-md text-app-text">{`${profile.currentAcademicYear}학년도 학년을 확인해 주세요`}</p>
              <p className="text-body-md text-app-gray-600">확인 전에는 공통 정보를 보여드려요.</p>
            </div>
            <TextAction onClick={() => setDialogOpen(true)}>학년 확인</TextAction>
          </div>
          {dialogOpen && (
            <GradeConfirmDialog
              year={profile.currentAcademicYear}
              initialGrade={profile.grade ?? null}
              onClose={() => setDialogOpen(false)}
              onConfirm={(grade) => void confirmGrade(profile, grade)}
            />
          )}
        </>
      )}
    </div>
  );
};

export default ResearchProfileNotice;
