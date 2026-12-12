import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import { childGradeFromLabel, updateChildInfo } from "@/lib/api/users";
import { cn } from "@/lib/utils";
import {
  childProfileOf,
  clampGradeYear,
  formatChildGrade,
  gradeYearsForSchoolType,
  useMe,
  type ChildProfile,
} from "./childGrade";
import { ErrorRetryView, LoadingView, MySubPage, myKeys } from "./parts";

interface GradeOptionsProps {
  child: ChildProfile;
  disabled: boolean;
  onSelect: (year: number) => void;
}

const GradeOptions = ({ child, disabled, onSelect }: GradeOptionsProps) => {
  const [selectedYear, setSelectedYear] = useState(() => clampGradeYear(child.gradeLabel, child.schoolType));

  return (
    <div className="px-4 pb-6 pt-5">
      <p className="text-body-md text-app-gray-800">자녀의 학년을 선택해주세요</p>
      <span className="mt-3 inline-flex rounded-[20px] bg-app-gray-800 px-3 py-1.5 text-body-sm font-medium text-white">
        {child.schoolType}
      </span>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {gradeYearsForSchoolType(child.schoolType).map((year) => {
          const selected = year === selectedYear;
          return (
            <button
              key={year}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => {
                setSelectedYear(year);
                onSelect(year);
              }}
              className={cn(
                "h-12 rounded-lg border text-body-md font-medium",
                selected
                  ? "border-app-green2 bg-app-mint text-app-green2"
                  : "border-transparent bg-app-gray-50 text-app-gray-900",
              )}
            >
              {year}학년
            </button>
          );
        })}
      </div>
    </div>
  );
};

/** 앱 ChildGradeEditPage + MyInfoPage._editGrade: 학년을 고르면 바로 저장하고 돌아간다. */
const ApiChildGradeEditPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const meQuery = useMe();
  const [saving, setSaving] = useState(false);

  const handleSelect = async (child: ChildProfile, year: number) => {
    const grade = childGradeFromLabel(formatChildGrade(child.schoolType, year));
    if (!grade || saving) return;
    setSaving(true);
    try {
      await updateChildInfo(grade.apiValue, child.schoolId);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: myKeys.me }),
        queryClient.invalidateQueries({ queryKey: myKeys.children }),
      ]);
    } catch (error) {
      toast(apiErrorMessage(error, "자녀 학년을 저장하지 못했어요."));
    }
    navigate(-1);
  };

  const renderBody = () => {
    if (meQuery.isPending) return <LoadingView />;
    if (meQuery.isError) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(meQuery.error, "내 정보를 불러오지 못했어요.")}
          onRetry={() => void meQuery.refetch()}
        />
      );
    }
    const child = childProfileOf(meQuery.data);
    return <GradeOptions child={child} disabled={saving} onSelect={(year) => void handleSelect(child, year)} />;
  };

  return <MySubPage title="자녀 학년 수정">{renderBody()}</MySubPage>;
};

export default ApiChildGradeEditPage;
