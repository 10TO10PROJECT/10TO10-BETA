import type { ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import TargetRegionSelector from "@/components/TargetRegionSelector";
import AcademyTargetTagsEditor from "@/components/AcademyTargetTagsEditor";
import AddressSearch from "@/components/AddressSearch";
import CurriculumEditor from "@/components/CurriculumEditor";
import ClassScheduleInput from "@/components/ClassScheduleInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ACADEMY_FIELD_CLASS,
  ACADEMY_SAVE_BUTTON_CLASS,
  ACADEMY_SECONDARY_BUTTON_CLASS,
  ACADEMY_SELECT_TRIGGER_CLASS,
  ACADEMY_TEXTAREA_CLASS,
  AcademyFormSection,
  AcademySectionDivider,
  AcademySectionTitle,
  AcademyStaticChip,
} from "@/components/app/academy-profile/AcademyFormParts";
import {
  AcademyCourseCard,
  AcademyEmptyMessage,
  AcademyTeacherItem,
} from "@/components/app/academy-profile/AcademyProfileParts";
import {
  CLASS_SUBJECT_OPTIONS,
  CLASS_SUBJECT_FILTER_ALL,
  CLASS_SUBJECT_FILTER_NONE,
  CLASS_SUBJECT_FILTER_TRIGGER_CLASS,
} from "@/lib/classSubjects";
import { cn } from "@/lib/utils";
import {
  B_SUPER_DANGER_ICON_BUTTON_CLASS,
  B_SUPER_DIALOG_CONTENT_CLASS,
  B_SUPER_DIALOG_TITLE_CLASS,
  B_SUPER_ICON_BUTTON_CLASS,
} from "@/components/app/super/BSuperParts";

/** 탭 본문: 선택된 탭만 세로 flex 로 펼친다 */
export const B_SUPER_TAB_CONTENT_CLASS = "mt-0 flex-1 flex-col data-[state=active]:flex";

interface BSuperCurriculumStep {
  title: string;
  description: string;
}

export interface BSuperTeacherLike {
  id: string;
  name: string;
  subject: string | null;
  image_url: string | null;
}

export interface BSuperClassLike {
  id: string;
  name: string;
  subject: string | null;
  target_grade: string | null;
  schedule: string | null;
  fee: number | null;
  is_recruiting: boolean | null;
}

interface BSuperProfileFieldsProps {
  profileImage: string;
  onProfileImageChange: (value: string) => void;
  name: string;
  onNameChange: (value: string) => void;
  subject: string;
  onSubjectChange: (value: string) => void;
  address: string;
  onAddressChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  tags: string[];
  newTag: string;
  onNewTagChange: (value: string) => void;
  onAddTag: () => void;
  onRemoveTag: (tag: string) => void;
  targetRegions: string[];
  onTargetRegionsChange: (regions: string[]) => void;
  targetTags: string[];
  onTargetTagsChange: (tags: string[]) => void;
}

/** 학원 프로필 입력 폼: 섹션 제목 + 입력 + 구분선 */
export const BSuperProfileFields = ({
  profileImage,
  onProfileImageChange,
  name,
  onNameChange,
  subject,
  onSubjectChange,
  address,
  onAddressChange,
  description,
  onDescriptionChange,
  tags,
  newTag,
  onNewTagChange,
  onAddTag,
  onRemoveTag,
  targetRegions,
  onTargetRegionsChange,
  targetTags,
  onTargetTagsChange,
}: BSuperProfileFieldsProps) => (
  <div className="flex-1 px-5 pb-6 pt-5">
    <section>
      <AcademySectionTitle title="학원 대표 사진" />
      <div className="mt-3">
        <ImageUpload value={profileImage} onChange={onProfileImageChange} folder="academies" />
      </div>
    </section>

    <AcademySectionDivider />

    <section>
      <AcademySectionTitle title="학원명" hint="필수" />
      <div className="mt-3">
        <Input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="학원명을 입력하세요"
          maxLength={100}
          className={ACADEMY_FIELD_CLASS}
        />
      </div>
    </section>

    <AcademySectionDivider />

    <section>
      <AcademySectionTitle title="과목" hint="필수" />
      <div className="mt-3">
        <Input
          value={subject}
          onChange={(e) => onSubjectChange(e.target.value)}
          placeholder="예: 수학, 영어, 국어"
          maxLength={50}
          className={ACADEMY_FIELD_CLASS}
        />
      </div>
    </section>

    <AcademySectionDivider />

    <section>
      <AcademySectionTitle title="학원 주소" />
      <div className="mt-3">
        <AddressSearch value={address} onChange={onAddressChange} placeholder="주소를 입력해주세요" />
      </div>
    </section>

    <AcademySectionDivider />

    <section>
      <AcademySectionTitle title="학원 소개글" />
      <div className="mt-3">
        <Textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          rows={4}
          placeholder="학원 소개를 입력하세요"
          maxLength={500}
          className={ACADEMY_TEXTAREA_CLASS}
        />
      </div>
    </section>

    <AcademySectionDivider />

    <section>
      <AcademySectionTitle title="특징 태그" />
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <AcademyStaticChip key={tag} onRemove={() => onRemoveTag(tag)} removeLabel={`${tag} 삭제`}>
              {tag}
            </AcademyStaticChip>
          ))}
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <Input
          placeholder="태그 입력"
          value={newTag}
          onChange={(e) => onNewTagChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), onAddTag())}
          className={ACADEMY_FIELD_CLASS}
        />
        <Button
          variant="outline"
          size="icon"
          className="h-11 w-11 shrink-0 rounded border-app-gray-100"
          onClick={onAddTag}
          aria-label="태그 추가"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </section>

    <AcademySectionDivider />

    <TargetRegionSelector selectedRegions={targetRegions} onChange={onTargetRegionsChange} />

    <AcademySectionDivider />

    <AcademyTargetTagsEditor selectedTags={targetTags} onChange={onTargetTagsChange} />
  </div>
);

interface BSuperTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "강사 추가" 버튼을 눌렀을 때 */
  onOpenNew: () => void;
  isEditing: boolean;
  name: string;
  onNameChange: (value: string) => void;
  subject: string;
  onSubjectChange: (value: string) => void;
  bio: string;
  onBioChange: (value: string) => void;
  image: string;
  onImageChange: (value: string) => void;
  onSave: () => void;
}

/** 강사 추가 버튼 + 강사 입력 팝업 */
export const BSuperTeacherDialog = ({
  open,
  onOpenChange,
  onOpenNew,
  isEditing,
  name,
  onNameChange,
  subject,
  onSubjectChange,
  bio,
  onBioChange,
  image,
  onImageChange,
  onSave,
}: BSuperTeacherDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogTrigger asChild>
      <Button variant="secondary" className={ACADEMY_SECONDARY_BUTTON_CLASS} onClick={onOpenNew}>
        <Plus className="h-4 w-4" />
        강사 추가
      </Button>
    </DialogTrigger>
    <DialogContent className={cn(B_SUPER_DIALOG_CONTENT_CLASS, "max-w-sm")}>
      <DialogHeader>
        <DialogTitle className={B_SUPER_DIALOG_TITLE_CLASS}>{isEditing ? "강사 수정" : "강사 추가"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-6 pt-2">
        <AcademyFormSection title="이름 *">
          <Input value={name} onChange={(e) => onNameChange(e.target.value)} className={ACADEMY_FIELD_CLASS} />
        </AcademyFormSection>
        <AcademyFormSection title="담당 과목">
          <Input value={subject} onChange={(e) => onSubjectChange(e.target.value)} className={ACADEMY_FIELD_CLASS} />
        </AcademyFormSection>
        <AcademyFormSection title="약력">
          <Textarea
            value={bio}
            onChange={(e) => onBioChange(e.target.value)}
            rows={3}
            className={cn(ACADEMY_TEXTAREA_CLASS, "min-h-[88px]")}
          />
        </AcademyFormSection>
        <AcademyFormSection title="프로필 사진">
          <ImageUpload value={image} onChange={onImageChange} folder="teachers" />
        </AcademyFormSection>
        <Button className={ACADEMY_SAVE_BUTTON_CLASS} onClick={onSave}>
          저장
        </Button>
      </div>
    </DialogContent>
  </Dialog>
);

interface BSuperTeacherListProps<T extends BSuperTeacherLike> {
  teachers: T[];
  /** 빈 상태 문구 아래 보조 안내(선택) */
  emptyHint?: string;
  onEdit: (teacher: T) => void;
  onDelete: (id: string) => void;
}

/** 강사 목록: 48px 원형 사진 · 이름 · 담당 과목 · 수정/삭제 */
export const BSuperTeacherList = <T extends BSuperTeacherLike>({
  teachers,
  emptyHint,
  onEdit,
  onDelete,
}: BSuperTeacherListProps<T>) => {
  if (teachers.length === 0) {
    return <BSuperEmptyBlock message="등록된 강사가 없습니다" hint={emptyHint} />;
  }

  return (
    <div className="border-t border-app-gray-100">
      {teachers.map((teacher) => (
        <AcademyTeacherItem
          key={teacher.id}
          className="border-b border-app-gray-100"
          imageUrl={teacher.image_url}
          name={teacher.name}
          caption={teacher.subject || "과목 미지정"}
          trailing={
            <>
              <Button
                variant="ghost"
                size="icon"
                className={B_SUPER_ICON_BUTTON_CLASS}
                aria-label="강사 수정"
                onClick={() => onEdit(teacher)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={B_SUPER_DANGER_ICON_BUTTON_CLASS}
                aria-label="강사 삭제"
                onClick={() => onDelete(teacher.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          }
        />
      ))}
    </div>
  );
};

interface BSuperClassDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "강좌 추가" 버튼을 눌렀을 때 */
  onOpenNew: () => void;
  isEditing: boolean;
  name: string;
  onNameChange: (value: string) => void;
  courseSubject: string;
  onCourseSubjectChange: (value: string) => void;
  grade: string;
  onGradeChange: (value: string) => void;
  schedule: string;
  onScheduleChange: (value: string) => void;
  fee: string;
  onFeeChange: (value: string) => void;
  teacherId: string;
  onTeacherIdChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  curriculum: BSuperCurriculumStep[];
  onCurriculumChange: (curriculum: BSuperCurriculumStep[]) => void;
  teachers: BSuperTeacherLike[];
  onSave: () => void;
}

const CLASS_SUBJECT_NONE_VALUE = "__none__";

/** 강좌 추가 버튼 + 강좌 입력 팝업 */
export const BSuperClassDialog = ({
  open,
  onOpenChange,
  onOpenNew,
  isEditing,
  name,
  onNameChange,
  courseSubject,
  onCourseSubjectChange,
  grade,
  onGradeChange,
  schedule,
  onScheduleChange,
  fee,
  onFeeChange,
  teacherId,
  onTeacherIdChange,
  description,
  onDescriptionChange,
  curriculum,
  onCurriculumChange,
  teachers,
  onSave,
}: BSuperClassDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogTrigger asChild>
      <Button variant="secondary" className={ACADEMY_SECONDARY_BUTTON_CLASS} onClick={onOpenNew}>
        <Plus className="h-4 w-4" />
        강좌 추가
      </Button>
    </DialogTrigger>
    <DialogContent className={cn(B_SUPER_DIALOG_CONTENT_CLASS, "max-w-md")}>
      <DialogHeader>
        <DialogTitle className={B_SUPER_DIALOG_TITLE_CLASS}>{isEditing ? "강좌 수정" : "강좌 추가"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-6 pt-2">
        <AcademyFormSection title="강좌명 *">
          <Input value={name} onChange={(e) => onNameChange(e.target.value)} className={ACADEMY_FIELD_CLASS} />
        </AcademyFormSection>
        <AcademyFormSection title="과목">
          <Select
            value={courseSubject || CLASS_SUBJECT_NONE_VALUE}
            onValueChange={(v) => onCourseSubjectChange(v === CLASS_SUBJECT_NONE_VALUE ? "" : v)}
          >
            <SelectTrigger className={ACADEMY_SELECT_TRIGGER_CLASS}>
              <SelectValue placeholder="과목을 선택하세요" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CLASS_SUBJECT_NONE_VALUE}>선택 안 함</SelectItem>
              {CLASS_SUBJECT_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </AcademyFormSection>
        <AcademyFormSection title="대상 학년">
          <Select value={grade} onValueChange={onGradeChange}>
            <SelectTrigger className={ACADEMY_SELECT_TRIGGER_CLASS}>
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="초등 저학년">초등 저학년</SelectItem>
              <SelectItem value="초등 고학년">초등 고학년</SelectItem>
              <SelectItem value="중학생">중학생</SelectItem>
              <SelectItem value="고등학생">고등학생</SelectItem>
            </SelectContent>
          </Select>
        </AcademyFormSection>
        <div>
          <ClassScheduleInput value={schedule} onChange={onScheduleChange} />
        </div>
        <AcademyFormSection title="수강료 (원)">
          <Input
            type="number"
            value={fee}
            onChange={(e) => onFeeChange(e.target.value)}
            className={ACADEMY_FIELD_CLASS}
          />
        </AcademyFormSection>
        <AcademyFormSection title="담당 강사">
          <Select value={teacherId} onValueChange={onTeacherIdChange}>
            <SelectTrigger className={ACADEMY_SELECT_TRIGGER_CLASS}>
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              {teachers.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </AcademyFormSection>
        <AcademyFormSection title="설명">
          <Textarea
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            rows={3}
            className={cn(ACADEMY_TEXTAREA_CLASS, "min-h-[88px]")}
          />
        </AcademyFormSection>

        <div className="border-t border-app-gray-100 pt-5">
          <CurriculumEditor curriculum={curriculum} onChange={onCurriculumChange} />
        </div>

        <Button className={ACADEMY_SAVE_BUTTON_CLASS} onClick={onSave}>
          저장
        </Button>
      </div>
    </DialogContent>
  </Dialog>
);

interface BSuperClassListProps<T extends BSuperClassLike> {
  /** 전체 강좌 수(필터 전). 0이면 빈 상태만 보인다. */
  totalCount: number;
  filteredClasses: T[];
  subjectFilter: string;
  onSubjectFilterChange: (value: string) => void;
  emptyHint?: string;
  onEdit: (cls: T) => void;
  onDelete: (id: string) => void;
}

/** 강좌 목록: 과목별 보기 필터 + 강좌 카드 */
export const BSuperClassList = <T extends BSuperClassLike>({
  totalCount,
  filteredClasses,
  subjectFilter,
  onSubjectFilterChange,
  emptyHint,
  onEdit,
  onDelete,
}: BSuperClassListProps<T>) => {
  if (totalCount === 0) {
    return <BSuperEmptyBlock message="등록된 강좌가 없습니다" hint={emptyHint} />;
  }

  return (
    <div className="px-5 pb-6">
      <div className="flex items-center gap-2">
        <span className="text-[13px] font-semibold text-app-text">과목별 보기</span>
        <Select value={subjectFilter} onValueChange={onSubjectFilterChange}>
          <SelectTrigger
            className={cn(
              CLASS_SUBJECT_FILTER_TRIGGER_CLASS,
              "h-9 w-32 max-w-[42vw] shrink-0 rounded border-app-gray-100 text-body-md text-app-text",
            )}
          >
            <SelectValue placeholder="전체" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={CLASS_SUBJECT_FILTER_ALL}>전체</SelectItem>
            <SelectItem value={CLASS_SUBJECT_FILTER_NONE}>과목 미지정</SelectItem>
            {CLASS_SUBJECT_OPTIONS.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filteredClasses.length === 0 ? (
        <AcademyEmptyMessage>선택한 조건에 맞는 강좌가 없습니다</AcademyEmptyMessage>
      ) : (
        <div className="mt-4 space-y-4">
          {filteredClasses.map((cls) => (
            <AcademyCourseCard
              key={cls.id}
              status={cls.is_recruiting ? "모집중" : "마감"}
              tags={cls.subject ? [cls.subject] : []}
              title={cls.name}
              target={cls.target_grade}
              schedule={cls.schedule}
              price={cls.fee ? `${cls.fee.toLocaleString()}원` : null}
              actions={
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={B_SUPER_ICON_BUTTON_CLASS}
                    aria-label="강좌 수정"
                    onClick={() => onEdit(cls)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={B_SUPER_DANGER_ICON_BUTTON_CLASS}
                    aria-label="강좌 삭제"
                    onClick={() => onDelete(cls.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface BSuperEmptyBlockProps {
  message: string;
  hint?: string;
}

const BSuperEmptyBlock = ({ message, hint }: BSuperEmptyBlockProps) => (
  <div className="flex flex-1 flex-col items-center justify-center px-5 py-20 text-center">
    <p className="text-title-md text-app-gray-600">{message}</p>
    {hint && <p className="mt-2 text-body-sm text-app-gray-500">{hint}</p>}
  </div>
);

interface BSuperAddBarProps {
  children: ReactNode;
}

/** 탭 맨 위의 추가 버튼 자리(좌우 20px) */
export const BSuperAddBar = ({ children }: BSuperAddBarProps) => (
  <div className="px-5 pb-4 pt-5">{children}</div>
);
