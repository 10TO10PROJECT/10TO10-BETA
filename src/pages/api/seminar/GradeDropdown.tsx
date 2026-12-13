// 앱 `features/explore/presentation/widgets/grade_dropdown.dart`: 학년 선택 드롭다운.
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface GradeDropdownProps {
  value: string | null;
  options: readonly string[];
  onChange: (grade: string) => void;
}

const GradeDropdown = ({ value, options, onChange }: GradeDropdownProps) => {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;

  const select = (option: string) => {
    onChange(option);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex h-11 w-full items-center rounded border border-app-gray-100 bg-white px-3 text-left"
      >
        <span className={cn("flex-1 text-body-md", value === null ? "text-app-gray-400" : "text-app-gray-900")}>
          {value ?? "학년을 선택해주세요."}
        </span>
        <Chevron className="h-6 w-6 text-app-gray-300" />
      </button>
      {open && (
        <>
          {/* 바깥을 누르면 닫는다 */}
          <div className="fixed inset-0 z-40" aria-hidden onClick={() => setOpen(false)} />
          <ul
            role="listbox"
            className="absolute left-0 right-0 top-full z-50 mt-1 max-h-[280px] overflow-y-auto rounded-lg border border-app-gray-100 bg-white shadow-[0_4px_12px_rgba(0,0,0,0.08)]"
          >
            {options.map((option) => {
              const selected = option === value;
              return (
                <li key={option} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => select(option)}
                    className={cn(
                      "w-full px-3.5 py-3 text-left text-body-md text-app-gray-900",
                      selected ? "bg-app-mint/50 font-semibold" : "bg-white font-normal",
                    )}
                  >
                    {option}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
};

export default GradeDropdown;
