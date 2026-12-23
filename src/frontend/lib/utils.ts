import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The names globals.css adds to Tailwind's scales, so a later class replaces an earlier one of the same sort.
const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "badge",
        "tiny",
        "by",
        "small",
        "link",
        "bubble",
        "control",
        "name",
        "body",
        "lead",
        "nav",
        "intro",
        "idea",
        "section",
        "note",
        "headline",
        "title",
        "display",
      ],
      "font-weight": ["heavy"],
      radius: ["word", "bubble", "tail", "ground", "window"],
      spacing: ["touch", "control", "form", "gutter", "head", "bar", "menu", "side", "column", "page"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
