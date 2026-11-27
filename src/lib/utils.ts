import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind.config.ts 에 추가한 글자 크기 토큰. 등록하지 않으면 tailwind-merge 가
// `text-body-md` 를 글자색으로 보고 뒤에 오는 `text-white` 등과 합치면서 지워 버린다.
const APP_FONT_SIZES = [
  "headnumber",
  "headline-main",
  "headline",
  "title-lg",
  "title-md",
  "body-md",
  "body-sm",
  "caption-lg",
  "caption-md",
  "caption-ss",
];

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: APP_FONT_SIZES }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
