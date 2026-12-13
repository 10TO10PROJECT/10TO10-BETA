import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AppBottomBar from "@/components/app/AppBottomBar";
import { Button } from "@/components/ui/button";
import type { School } from "@/lib/api/auth";
import { apiErrorMessage } from "@/lib/api/client";
import { createChild, type ChildGradeOption, type ChildGradeValue } from "@/lib/api/users";
import { cn } from "@/lib/utils";
import ChildSchoolPicker from "./ChildSchoolPicker";
import { ALL_SELECTABLE_GRADES, childGradesForSchoolType } from "./childGrade";
import { MySubPage, myKeys } from "./parts";

const NAME_MAX_LENGTH = 20;

const FieldLabel = ({ text, required }: { text: string; required: boolean }) => (
  <p className="text-body-md text-app-text">
    {text}
    {required && <span className="text-app-error"> *</span>}
  </p>
);

interface GradeChipsProps {
  grades: ChildGradeOption[];
  selected: ChildGradeValue | null;
  onSelect: (grade: ChildGradeValue) => void;
}

const GradeChips = ({ grades, selected, onSelect }: GradeChipsProps) => (
  <div className="mt-2 flex flex-wrap gap-2">
    {grades.map((grade) => {
      const isSelected = grade.apiValue === selected;
      return (
        <button
          key={grade.apiValue}
          type="button"
          aria-pressed={isSelected}
          onClick={() => onSelect(grade.apiValue)}
          className={cn(
            "rounded-lg border px-3 py-1.5 text-body-md font-medium",
            isSelected
              ? "border-app-green2 bg-app-green2/[0.12] text-app-green2"
              : "border-transparent bg-app-gray-50 text-app-gray-800",
          )}
        >
          {grade.label}
        </button>
      );
    })}
  </div>
);

/** 앱 ChildAddPage: 자녀(학생) 추가. 이름·학년은 필수, 학교는 선택이다. */
const ApiChildAddPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [school, setSchool] = useState<School | null>(null);
  const [grade, setGrade] = useState<ChildGradeValue | null>(null);
  const [pickingSchool, setPickingSchool] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // 학교를 골랐으면 그 학교 학년만, 아니면 유아부터 고3·N수까지 보여 준다.
  const grades = school ? childGradesForSchoolType(school.type) : ALL_SELECTABLE_GRADES;
  const canSubmit = name.trim() !== "" && grade !== null;

  const handleSchoolSelect = (picked: School) => {
    setSchool(picked);
    // 학교 종류가 바뀌어 고를 수 없는 학년이면 다시 고르게 한다.
    const stillSelectable = childGradesForSchoolType(picked.type).some((option) => option.apiValue === grade);
    if (!stillSelectable) setGrade(null);
    setPickingSchool(false);
  };

  const handleSubmit = async () => {
    if (!canSubmit || grade === null || submitting) return;
    setSubmitting(true);
    try {
      await createChild({ name: name.trim(), grade, schoolId: school?.id });
      await queryClient.invalidateQueries({ queryKey: myKeys.children });
      navigate(-1);
    } catch (error) {
      toast(apiErrorMessage(error, "학생을 추가하지 못했어요. 다시 시도해주세요."));
    } finally {
      setSubmitting(false);
    }
  };

  if (pickingSchool) {
    return (
      <MySubPage title="자녀 학교 수정" onBack={() => setPickingSchool(false)}>
        <ChildSchoolPicker currentSchool={school?.name ?? ""} onSelect={handleSchoolSelect} />
      </MySubPage>
    );
  }

  return (
    <MySubPage title="학생 추가">
      <div className="px-5 pb-28 pt-6">
        <FieldLabel text="이름" required />
        <input
          value={name}
          maxLength={NAME_MAX_LENGTH}
          onChange={(event) => setName(event.target.value)}
          placeholder="학생 이름을 입력해주세요"
          className="mt-2 h-12 w-full rounded-lg border border-app-gray-100 bg-white px-3 text-body-md text-app-gray-900 outline-none placeholder:text-app-gray-300 focus:border-app-main"
        />
        <div className="mt-6">
          <FieldLabel text="학교" required={false} />
          <button
            type="button"
            onClick={() => setPickingSchool(true)}
            className="mt-2 flex h-12 w-full items-center rounded-lg border border-app-gray-100 px-3 text-left"
          >
            <span className={cn("min-w-0 flex-1 truncate text-body-md", school ? "text-app-gray-900" : "text-app-gray-300")}>
              {school?.name ?? "학교를 검색해주세요"}
            </span>
            <ChevronRight className="h-5 w-5 text-app-gray-400" />
          </button>
        </div>
        <div className="mt-6">
          <FieldLabel text="학년" required />
          <GradeChips grades={grades} selected={grade} onSelect={setGrade} />
        </div>
      </div>
      <AppBottomBar>
        <Button size="lg" className="w-full" disabled={!canSubmit || submitting} onClick={() => void handleSubmit()}>
          {submitting ? <Loader2 className="animate-spin" /> : "추가하기"}
        </Button>
      </AppBottomBar>
    </MySubPage>
  );
};

export default ApiChildAddPage;
