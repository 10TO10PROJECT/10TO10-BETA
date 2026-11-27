import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { X, GripVertical, FileText, ListChecks, ShieldCheck, Type } from "lucide-react";
import { toast } from "sonner";
import type { SurveyField, SurveyFieldType } from "@/types/surveyField";
import {
  ACADEMY_TEXTAREA_CLASS,
  AcademyDashedButton,
  AcademyFieldHint,
  AcademyTintedIcon,
} from "@/components/app/academy-seminar/AcademyUi";
import deleteIcon from "@/assets/app/academy/seminar_delete.png";

interface SurveyFormBuilderProps {
  fields: SurveyField[];
  onChange: (fields: SurveyField[]) => void;
  maxFields?: number;
}

const generateId = () => Math.random().toString(36).substring(2, 10);

const fieldTypeLabels: Record<SurveyFieldType, string> = {
  text: '주관식',
  multiple_choice: '객관식 (복수선택)',
  consent: '필수 동의',
  static_text: '안내 텍스트',
};

const fieldTypeIcons: Record<SurveyFieldType, React.ReactNode> = {
  text: <FileText className="h-[15px] w-[15px]" />,
  multiple_choice: <ListChecks className="h-[15px] w-[15px]" />,
  consent: <ShieldCheck className="h-[15px] w-[15px]" />,
  static_text: <Type className="h-[15px] w-[15px]" />,
};

const addButtonLabels: Record<SurveyFieldType, string> = {
  text: '주관식 추가',
  multiple_choice: '객관식 추가',
  consent: '동의 항목 추가',
  static_text: '안내 텍스트 추가',
};

const ADDABLE_TYPES: SurveyFieldType[] = ['text', 'multiple_choice', 'consent', 'static_text'];

// 앱 설문 시트의 항목 라벨(13px Medium, #6F7173)
const SHEET_LABEL_CLASS = "mb-2 block text-[13px] font-medium leading-[18px] text-app-gray-600";

const SurveyFormBuilder = ({ fields, onChange, maxFields = 20 }: SurveyFormBuilderProps) => {
  const [addingType, setAddingType] = useState<SurveyFieldType | ''>('');

  const addField = (type: SurveyFieldType) => {
    if (fields.length >= maxFields) {
      toast.error(`설문 항목은 최대 ${maxFields}개까지 추가할 수 있습니다`);
      return;
    }

    const newField: SurveyField = {
      id: generateId(),
      type,
      label: '',
      required: type === 'consent',
      ...(type === 'multiple_choice' ? { options: ['', ''] } : {}),
      ...(type === 'consent' ? { consentText: '', consentLink: '' } : {}),
      ...(type === 'static_text' ? { required: false } : {}),
    };

    onChange([...fields, newField]);
    setAddingType('');
  };

  const updateField = (id: string, updates: Partial<SurveyField>) => {
    onChange(fields.map(f => f.id === id ? { ...f, ...updates } : f));
  };

  const removeField = (id: string) => {
    onChange(fields.filter(f => f.id !== id));
  };

  const addOption = (fieldId: string) => {
    const field = fields.find(f => f.id === fieldId);
    if (!field || !field.options) return;
    if (field.options.length >= 10) {
      toast.error('선택지는 최대 10개까지 추가할 수 있습니다');
      return;
    }
    updateField(fieldId, { options: [...field.options, ''] });
  };

  const updateOption = (fieldId: string, optionIndex: number, value: string) => {
    const field = fields.find(f => f.id === fieldId);
    if (!field || !field.options) return;
    const newOptions = [...field.options];
    newOptions[optionIndex] = value;
    updateField(fieldId, { options: newOptions });
  };

  const removeOption = (fieldId: string, optionIndex: number) => {
    const field = fields.find(f => f.id === fieldId);
    if (!field || !field.options || field.options.length <= 2) {
      toast.error('최소 2개의 선택지가 필요합니다');
      return;
    }
    updateField(fieldId, { options: field.options.filter((_, i) => i !== optionIndex) });
  };

  const renderRequiredRow = (field: SurveyField, requiredLabel: string) => (
    <div className="flex items-center">
      <span className="flex-1 text-[13px] font-medium leading-[18px] text-app-gray-600">
        필수 항목
        <span className="ml-1.5 text-[12px] font-normal text-app-gray-500">
          {field.required ? requiredLabel : '선택'}
        </span>
      </span>
      <Switch
        checked={field.required}
        onCheckedChange={(checked) => updateField(field.id, { required: checked })}
      />
    </div>
  );

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[13px] font-semibold leading-[18px] text-app-text">
          커스텀 항목 ({fields.length}/{maxFields})
        </span>
      </div>

      {fields.length === 0 && (
        <AcademyFieldHint className="pb-2.5">
          아래 버튼으로 설문 항목을 추가하세요.
        </AcademyFieldHint>
      )}

      <div className="space-y-2">
        {fields.map((field, index) => (
          <div key={field.id} className="rounded-[10px] border border-app-gray-100 bg-white">
            {/* Header */}
            <div className="flex h-12 items-center px-3">
              <GripVertical className="h-5 w-5 shrink-0 text-app-gray-800" />
              <span className="ml-2 min-w-0 flex-1 truncate text-[14px] font-medium leading-5 text-app-text">
                {index + 1}. {field.label || field.consentText || '새 항목'}
              </span>
              <span className="ml-1.5 shrink-0 text-[12px] leading-[18px] text-app-gray-500">
                {[fieldTypeLabels[field.type], field.required ? '필수' : null].filter(Boolean).join(' · ')}
              </span>
              <button
                type="button"
                aria-label="삭제"
                className="shrink-0 p-1.5 text-app-gray-700"
                onClick={() => removeField(field.id)}
              >
                <AcademyTintedIcon src={deleteIcon} size={18} />
              </button>
            </div>

            <div className="space-y-[18px] border-t border-app-gray-100 px-3 pb-3.5 pt-3.5">
              {/* Text field */}
              {field.type === 'text' && (
                <>
                  <div>
                    <label className={SHEET_LABEL_CLASS}>질문</label>
                    <Textarea
                      placeholder="예: 궁금한 점을 자유롭게 적어주세요"
                      value={field.label}
                      onChange={(e) => updateField(field.id, { label: e.target.value })}
                      rows={2}
                      maxLength={200}
                      className={ACADEMY_TEXTAREA_CLASS}
                    />
                  </div>
                  {renderRequiredRow(field, '필수')}
                </>
              )}

              {/* Multiple choice field */}
              {field.type === 'multiple_choice' && (
                <>
                  <div>
                    <label className={SHEET_LABEL_CLASS}>질문</label>
                    <Textarea
                      placeholder="예: 관심 있는 과목을 선택해주세요"
                      value={field.label}
                      onChange={(e) => updateField(field.id, { label: e.target.value })}
                      rows={2}
                      maxLength={200}
                      className={ACADEMY_TEXTAREA_CLASS}
                    />
                  </div>
                  <div>
                    <label className={SHEET_LABEL_CLASS}>옵션</label>
                    <div className="space-y-2">
                      {field.options?.map((option, optIdx) => (
                        <div
                          key={optIdx}
                          className="flex h-[46px] items-center rounded-[10px] border border-app-gray-100 px-3"
                        >
                          <span className="h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] border-app-gray-800" />
                          <Input
                            placeholder={`선택지 ${optIdx + 1}`}
                            value={option}
                            onChange={(e) => updateOption(field.id, optIdx, e.target.value)}
                            maxLength={100}
                            className="h-full flex-1 border-0 bg-transparent px-2.5 text-[14px] text-app-text placeholder:text-app-gray-500"
                          />
                          {(field.options?.length || 0) > 2 && (
                            <button
                              type="button"
                              aria-label="선택지 삭제"
                              className="shrink-0 p-1 text-app-gray-500"
                              onClick={() => removeOption(field.id, optIdx)}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <AcademyDashedButton
                      label="옵션 추가"
                      className="mt-2.5"
                      onClick={() => addOption(field.id)}
                      disabled={(field.options?.length || 0) >= 10}
                    />
                  </div>
                  {renderRequiredRow(field, '필수 (최소 1개 선택)')}
                </>
              )}

              {/* Consent field */}
              {field.type === 'consent' && (
                <div>
                  <label className={SHEET_LABEL_CLASS}>동의 항목 텍스트</label>
                  <Textarea
                    placeholder="예: 개인정보 처리방침에 동의합니다"
                    value={field.consentText || ''}
                    onChange={(e) => updateField(field.id, { consentText: e.target.value, label: e.target.value })}
                    maxLength={500}
                    rows={3}
                    className={ACADEMY_TEXTAREA_CLASS}
                  />
                  <AcademyFieldHint className="mt-1.5">
                    ※ 동의 항목은 항상 필수입니다. 체크해야만 제출 가능합니다. **텍스트**로 볼드 처리 가능
                  </AcademyFieldHint>
                </div>
              )}
              {/* Static text field */}
              {field.type === 'static_text' && (
                <div>
                  <label className={SHEET_LABEL_CLASS}>안내 텍스트</label>
                  <Textarea
                    placeholder="예: 아래 내용을 확인 후 신청해주세요"
                    value={field.label}
                    onChange={(e) => updateField(field.id, { label: e.target.value })}
                    rows={3}
                    maxLength={500}
                    className={ACADEMY_TEXTAREA_CLASS}
                  />
                  <AcademyFieldHint className="mt-1.5">
                    ※ 입력란 없이 안내 문구만 표시됩니다. **텍스트**로 볼드 처리 가능
                  </AcademyFieldHint>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add field buttons */}
      <div className={fields.length > 0 ? "mt-2.5 grid grid-cols-2 gap-2" : "grid grid-cols-2 gap-2"}>
        {ADDABLE_TYPES.map((type) => (
          <AcademyDashedButton
            key={type}
            label={addButtonLabels[type]}
            icon={fieldTypeIcons[type]}
            onClick={() => addField(type)}
            disabled={fields.length >= maxFields}
          />
        ))}
      </div>
    </div>
  );
};

export default SurveyFormBuilder;
