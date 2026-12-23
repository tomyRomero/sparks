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
        "fine",
        "label",
        "small",
        "link",
        "bubble",
        "script",
        "control",
        "name",
        "body",
        "lead",
        "nav",
        "intro",
        "idea",
        "section",
        "note",
        "statement",
        "headline",
        "title",
        "display",
      ],
      "font-weight": ["heavy"],
      radius: ["mark", "word", "bubble", "tail", "ground", "field", "window"],
      spacing: ["touch", "control", "form", "gutter", "head", "bar", "menu", "side", "column", "page"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
