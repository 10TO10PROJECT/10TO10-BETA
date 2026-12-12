// 강사 추가·수정 화면 (앱 academy_teacher_form_page.dart).
// 사진 업로드 API 가 없어 사진 선택은 두지 않는다. 직책은 `tags[0]`, 이력은 `bio`(줄 단위)에 저장한다.
import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  createAcademyTeacher,
  deleteAcademyTeacher,
  updateAcademyTeacher,
  type AcademyTeacher,
  type UpdateTeacherRequest,
} from "@/lib/api/academyProfile";
import {
  AcademyActionChip,
  AcademyCompactInput,
  AcademyFieldBoxCompact,
  AcademyFormChip,
  AcademyFormSection,
  AcademyPalette,
  AppColors,
} from "@/pages/api/academy/shared";
import { AcademyItemFormPage, AcademyItemLoader, useAcademyItemForm } from "./itemForm";
import { academyProfileKeys, parseProfileRouteId, useAcademyTeachersQuery } from "./profileQueries";

const DEFAULT_ROLE_OPTIONS: readonly string[] = ["원장", "부원장", "강사"];
const BIO_LINE_HEIGHT = 1.55;
const BIO_MIN_LINES = 4;
const BIO_HINT = "한 줄에 하나씩 입력해주세요\n예) 서울대학교 국문과 졸업\n(전) 대단한학원 원장";

/** 이력 줄 목록을 앞뒤 공백·빈 줄을 뺀 `bio` 문자열로 만든다. */
function normalizeBio(value: string): string {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .join("\n");
}

const withOption = (options: readonly string[], option: string): readonly string[] =>
  options.includes(option) ? options : [...options, option];

interface TeacherFormValues {
  name: string;
  role: string;
  bio: string;
}

/** 수정이면 바뀐 필드만 담은 요청. 바뀐 게 없으면 null. */
function teacherChanges(values: TeacherFormValues, initial: AcademyTeacher): UpdateTeacherRequest | null {
  const initialRole = initial.tags.length === 0 ? null : initial.tags[0];
  const isNameChanged = values.name !== initial.name.trim();
  const isRoleChanged = values.role !== initialRole;
  const isBioChanged = values.bio !== normalizeBio(initial.bio ?? "");
  if (!isNameChanged && !isRoleChanged && !isBioChanged) return null;
  return {
    ...(isNameChanged ? { name: values.name } : {}),
    // 직책만 tags[0] 에서 교체하고 나머지 태그는 그대로 둔다.
    ...(isRoleChanged
      ? { tags: [values.role, ...initial.tags.slice(1).filter((tag) => tag !== values.role)] }
      : {}),
    ...(isBioChanged ? { bio: values.bio } : {}),
  };
}

/** initial 이 null 이면 새 강사를 추가한다. */
const TeacherForm = ({ initial: initialProp }: { initial: AcademyTeacher | null }) => {
  // 목록이 다시 불러와져도 처음 받은 값을 기준으로 비교한다.
  const [initial] = useState(initialProp);
  const initialRole = initial && initial.tags.length > 0 ? initial.tags[0] : null;
  const form = useAcademyItemForm(academyProfileKeys.teachers);

  const [roleOptions, setRoleOptions] = useState<readonly string[]>(() =>
    initialRole === null ? DEFAULT_ROLE_OPTIONS : withOption(DEFAULT_ROLE_OPTIONS, initialRole),
  );
  const [selectedRole, setSelectedRole] = useState<string | null>(initialRole);
  const [name, setName] = useState(initial?.name ?? "");
  const [career, setCareer] = useState(initial?.bio ?? "");

  const isEdit = initial !== null;
  // 직책·이름이 있어야 저장할 수 있다. 이력은 선택 사항이다.
  const canSave = !form.isSaving && selectedRole !== null && name.trim() !== "";

  /** 새 강사면 추가(POST), 수정이면 바뀐 필드만 보낸다(PATCH). */
  const save = async () => {
    if (!canSave || selectedRole === null) return;
    const values: TeacherFormValues = { name: name.trim(), role: selectedRole, bio: normalizeBio(career) };
    if (initial === null) {
      await form.submitAndPop(() =>
        createAcademyTeacher({
          name: values.name,
          tags: [values.role],
          ...(values.bio === "" ? {} : { bio: values.bio }),
        }),
      );
      return;
    }
    const changes = teacherChanges(values, initial);
    if (changes === null) {
      form.close();
      return;
    }
    await form.submitAndPop(() => updateAcademyTeacher(initial.id, changes));
  };

  const remove = async () => {
    if (initial === null) return;
    await form.confirmDeleteAndPop({
      title: "강사 삭제",
      message: "삭제한 강사 정보는 되돌릴 수 없어요.",
      request: () => deleteAcademyTeacher(initial.id),
    });
  };

  const showRoleInputDialog = async () => {
    const role = await form.overlays.showAcademyTextInputDialog({ title: "직책 직접 입력", hint: "예) 입시 컨설턴트" });
    if (role === null || role === "") return;
    setRoleOptions((options) => withOption(options, role));
    setSelectedRole(role);
  };

  return (
    <AcademyItemFormPage
      title={isEdit ? "강사 수정" : "강사 추가"}
      isEdit={isEdit}
      isSaving={form.isSaving}
      canSave={canSave}
      onSave={() => void save()}
      onDelete={() => void remove()}
      overlays={form.overlays.overlays}
    >
      <AcademyFormSection title="직책">
        <div className="flex flex-wrap gap-2">
          {roleOptions.map((role) => (
            <AcademyFormChip
              key={role}
              label={role}
              isSelected={selectedRole === role}
              onTap={() => setSelectedRole(role)}
              selectedBorderColor={AppColors.main}
              selectedLabelColor={AcademyPalette.text}
            />
          ))}
          <AcademyActionChip label="+ 직접 입력" onTap={() => void showRoleInputDialog()} />
        </div>
      </AcademyFormSection>
      <AcademyFormSection title="이름">
        <AcademyFieldBoxCompact borderColor={AppColors.gray100}>
          <AcademyCompactInput value={name} onChange={setName} hintText="강사 이름을 입력해주세요" />
        </AcademyFieldBoxCompact>
      </AcademyFormSection>
      <AcademyFormSection title="이력">
        {/* 앱은 46px 상자 안에서 줄이 넘치지만, 웹은 입력한 줄 수만큼 상자가 늘어나게 한다. */}
        <div className="rounded border border-app-gray-100 px-3.5 py-3">
          <AcademyCompactInput
            value={career}
            onChange={setCareer}
            maxLines={null}
            minLines={BIO_MIN_LINES}
            height={BIO_LINE_HEIGHT}
            hintText={BIO_HINT}
          />
        </div>
      </AcademyFormSection>
    </AcademyItemFormPage>
  );
};

const ApiAcademyTeacherFormPage = () => {
  const { teacherId } = useParams();
  if (teacherId === undefined) return <TeacherForm initial={null} />;
  return <TeacherEditLoader teacherId={parseProfileRouteId(teacherId)} />;
};

const TeacherEditLoader = ({ teacherId }: { teacherId: number | null }) => {
  const query = useAcademyTeachersQuery();
  return (
    <AcademyItemLoader query={query} itemId={teacherId} title="강사 수정" errorMessage="강사 정보를 불러오지 못했어요.">
      {(teacher) => <TeacherForm key={teacher.id} initial={teacher} />}
    </AcademyItemLoader>
  );
};

export default ApiAcademyTeacherFormPage;
