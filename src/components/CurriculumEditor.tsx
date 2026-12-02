import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ACADEMY_FIELD_CLASS,
  AcademyDashedButton,
} from "@/components/app/academy-profile/AcademyFormParts";

interface CurriculumStep {
  title: string;
  description: string;
}

interface CurriculumEditorProps {
  curriculum: CurriculumStep[];
  onChange: (curriculum: CurriculumStep[]) => void;
  onSave?: () => void;
  saving?: boolean;
}

const CurriculumEditor = ({ curriculum, onChange, onSave, saving }: CurriculumEditorProps) => {
  const addStep = () => {
    onChange([...curriculum, { title: "", description: "" }]);
  };

  const removeStep = (index: number) => {
    onChange(curriculum.filter((_, i) => i !== index));
  };

  const updateStep = (index: number, field: keyof CurriculumStep, value: string) => {
    const updated = [...curriculum];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const moveStep = (from: number, to: number) => {
    if (to < 0 || to >= curriculum.length) return;
    const updated = [...curriculum];
    const [removed] = updated.splice(from, 1);
    updated.splice(to, 0, removed);
    onChange(updated);
  };

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-[13px] font-semibold leading-[18px] text-app-text">커리큘럼 편집</p>
        <button
          type="button"
          onClick={addStep}
          className="inline-flex h-5 items-center rounded border border-app-gray-200 bg-white px-2 text-[11px] font-medium leading-none text-app-text-sub"
        >
          + 단계 추가
        </button>
      </div>

      {curriculum.length === 0 ? (
        <AcademyDashedButton label="첫 단계 추가" onClick={addStep} />
      ) : (
        <div className="space-y-3">
          {curriculum.map((step, index) => (
            <div key={index} className="rounded-[10px] border border-app-gray-100 p-2.5">
              <div className="flex items-start gap-2">
                <div className="flex flex-col items-center gap-1 pt-2.5">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-app-main">
                    <span className="text-caption-md font-bold text-white">{index + 1}</span>
                  </div>
                  <div className="flex flex-col">
                    <button
                      type="button"
                      aria-label="위로 이동"
                      onClick={() => moveStep(index, index - 1)}
                      disabled={index === 0}
                      className={cn(
                        "rounded p-0.5 text-app-gray-500 transition-colors hover:bg-app-gray-50",
                        index === 0 && "cursor-not-allowed opacity-30"
                      )}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="아래로 이동"
                      onClick={() => moveStep(index, index + 1)}
                      disabled={index === curriculum.length - 1}
                      className={cn(
                        "rounded p-0.5 text-app-gray-500 transition-colors hover:bg-app-gray-50",
                        index === curriculum.length - 1 && "cursor-not-allowed opacity-30"
                      )}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <Input
                    value={step.title}
                    onChange={(e) => updateStep(index, "title", e.target.value)}
                    placeholder="단계 제목 (예: 기초 개념 학습)"
                    className={ACADEMY_FIELD_CLASS}
                  />
                  <Input
                    value={step.description}
                    onChange={(e) => updateStep(index, "description", e.target.value)}
                    placeholder="상세 설명 (선택)"
                    className={ACADEMY_FIELD_CLASS}
                  />
                </div>

                <button
                  type="button"
                  aria-label="단계 삭제"
                  className="flex h-6 w-6 shrink-0 items-center justify-center text-app-gray-500"
                  onClick={() => removeStep(index)}
                >
                  <Trash2 className="h-[18px] w-[18px]" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {onSave && (
        <Button
          onClick={onSave}
          disabled={saving}
          size="lg"
          className="mt-4 w-full"
        >
          {saving ? "저장 중..." : "커리큘럼 저장"}
        </Button>
      )}
    </div>
  );
};

export default CurriculumEditor;
