import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type { School } from "@/lib/api/auth";
import { apiErrorMessage } from "@/lib/api/client";
import { childGradeFromLabel, updateChildInfo } from "@/lib/api/users";
import ChildSchoolPicker from "./ChildSchoolPicker";
import { childProfileOf, remapChildGrade, schoolTypeFromName, useMe } from "./childGrade";
import { ErrorRetryView, LoadingView, MySubPage, myKeys } from "./parts";

/** 앱 ChildSchoolEditPage + MyInfoPage._editSchool: 학교를 고르면 학년을 새 학교 유형에 맞춰 함께 저장한다. */
const ApiChildSchoolEditPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const meQuery = useMe();
  const [saving, setSaving] = useState(false);

  const handleSelect = async (school: School, currentGrade: string) => {
    if (saving) return;
    const schoolType = school.type !== "" ? school.type : schoolTypeFromName(school.name);
    const grade = childGradeFromLabel(remapChildGrade(currentGrade, schoolType));
    if (!grade) return;

    setSaving(true);
    try {
      await updateChildInfo(grade.apiValue, school.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: myKeys.me }),
        queryClient.invalidateQueries({ queryKey: myKeys.children }),
      ]);
    } catch (error) {
      toast(apiErrorMessage(error, "자녀 학교를 저장하지 못했어요."));
    }
    navigate(-1);
  };

  const renderBody = () => {
    if (meQuery.isPending || saving) return <LoadingView />;
    if (meQuery.isError) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(meQuery.error, "내 정보를 불러오지 못했어요.")}
          onRetry={() => void meQuery.refetch()}
        />
      );
    }
    const child = childProfileOf(meQuery.data);
    return (
      <ChildSchoolPicker
        currentSchool={child.schoolLabel}
        onSelect={(school) => void handleSelect(school, child.gradeLabel)}
      />
    );
  };

  return <MySubPage title="자녀 학교 수정">{renderBody()}</MySubPage>;
};

export default ApiChildSchoolEditPage;
