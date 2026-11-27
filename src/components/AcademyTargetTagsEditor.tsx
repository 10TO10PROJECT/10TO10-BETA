import { useState } from "react";
import { TAG_OPTIONS, TAG_CATEGORIES, getTagLabel, TagOption } from "@/lib/tagDictionary";
import {
  AcademyChip,
  AcademySectionTitle,
} from "@/components/app/academy-profile/AcademyFormParts";

interface AcademyTargetTagsEditorProps {
  selectedTags: string[];
  onChange: (tags: string[]) => void;
  disabled?: boolean;
}

const AcademyTargetTagsEditor = ({ 
  selectedTags, 
  onChange, 
  disabled = false 
}: AcademyTargetTagsEditorProps) => {
  // 기본으로 모든 카테고리의 칩을 펼쳐서 보여준다.
  const [expandedCategories, setExpandedCategories] = useState<string[]>([
    'subject',
    'goal',
    'style',
    'grade',
    'class_size',
    'mgmt',
    'delivery',
    'shuttle',
  ]);

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const toggleTag = (tagKey: string) => {
    if (disabled) return;
    
    if (selectedTags.includes(tagKey)) {
      onChange(selectedTags.filter(t => t !== tagKey));
    } else {
      onChange([...selectedTags, tagKey]);
    }
  };

  const isSelected = (tagKey: string) => selectedTags.includes(tagKey);

  // Categories to display (예산 제외). 수업 형태(delivery)는 셔틀 유무 위에 표시.
  const displayCategories = ['subject', 'goal', 'style', 'grade', 'class_size', 'mgmt', 'delivery', 'shuttle'];

  return (
    <section>
      <AcademySectionTitle
        title="타겟 학생 설정"
        hint="우리 학원에 맞는 학생 유형을 선택하면 맞춤 추천에 활용됩니다"
      />

      <div className="mt-3 space-y-5">
        {displayCategories.map(categoryKey => {
          const category = TAG_CATEGORIES[categoryKey];
          const options = TAG_OPTIONS[categoryKey] || [];
          const isExpanded = expandedCategories.includes(categoryKey);
          const selectedInCategory = selectedTags.filter(t => t.startsWith(`${categoryKey}:`));

          return (
            <div key={categoryKey}>
              <button
                type="button"
                onClick={() => toggleCategory(categoryKey)}
                className="flex w-full items-center gap-1.5 text-left"
                disabled={disabled}
              >
                <span className="text-[13px] font-semibold leading-[18px] text-app-text">
                  {category?.label || categoryKey}
                </span>
                {category?.required && (
                  <span className="text-caption-md font-medium text-app-error">필수</span>
                )}
                {selectedInCategory.length > 0 && (
                  <span className="text-caption-md font-medium text-app-primary-dark">
                    {selectedInCategory.length}개 선택
                  </span>
                )}
              </button>

              {isExpanded && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {options.map((option: TagOption) => (
                    <AcademyChip
                      key={option.key}
                      selected={isSelected(option.key)}
                      onClick={() => toggleTag(option.key)}
                      disabled={disabled}
                    >
                      {option.label}
                    </AcademyChip>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* 선택 요약 */}
        {selectedTags.length > 0 && (
          <div className="border-t border-app-gray-100 pt-3">
            <p className="mb-2 text-body-sm text-app-gray-600">
              선택된 타겟 태그 ({selectedTags.length}개)
            </p>
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              {selectedTags.map(tag => (
                <span
                  key={tag}
                  className="rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800"
                >
                  {getTagLabel(tag)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default AcademyTargetTagsEditor;
