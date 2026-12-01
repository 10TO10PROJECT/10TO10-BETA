import { getTagLabel } from "@/lib/tagDictionary";
import { cn } from "@/lib/utils";

const STRIP_PRIORITY = ["grade", "subject", "goal", "style", "budget", "class_size"];

interface ProfileTagStripProps {
  profileTags: string[];
}

export function ProfileTagStrip({ profileTags }: ProfileTagStripProps) {
  const chips = buildStripChips(profileTags);

  if (chips.length === 0) return null;

  return (
    <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-app-gray-100 bg-white px-4 py-2 scrollbar-hide">
      {chips.map((chip, index) => (
        <span
          key={`${chip}-${index}`}
          className={cn(
            "shrink-0 whitespace-nowrap rounded px-2 py-0.5 text-body-sm font-medium",
            index === 0
              ? "bg-app-mint text-app-primary-dark"
              : "bg-app-gray-50 text-app-gray-800",
          )}
        >
          {chip}
        </span>
      ))}
    </div>
  );
}

function buildStripChips(profileTags: string[]): string[] {
  if (profileTags.length === 0) {
    return [];
  }

  const byCategory: Record<string, string[]> = {};
  profileTags.forEach((tag) => {
    const category = tag.split(":")[0];
    if (!byCategory[category]) byCategory[category] = [];
    byCategory[category].push(getTagLabel(tag));
  });

  const chips: string[] = [];

  STRIP_PRIORITY.forEach((category) => {
    const labels = byCategory[category];
    if (!labels?.length) return;

    if (category === "subject") {
      chips.push(labels.slice(0, 2).join("·"));
    } else {
      chips.push(labels[0]);
    }
  });

  return chips.slice(0, 5);
}
