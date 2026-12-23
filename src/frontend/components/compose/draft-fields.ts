import type { Fields } from "@/components/objects/spark";
import type { Field } from "@/components/objects/printed";
import type { SparkKind } from "@/lib/api/types";
import type { SparkText } from "@/lib/spark-text";

type Write = (words: Partial<SparkText>) => void;

/** What to say beside a thing that carries its title. */
const stories: Partial<Record<SparkKind, string>> = {
  movieScript: "Who wants what, and what stands in the way.",
  bookPlot: "The words on the back of the cover.",
  artwork: "What it shows, and how it’s made.",
  fashion: "The pieces, the colours, the feeling.",
  photography: "The light, the lens, the moment.",
};

const haiku = ["Five beats to begin", "seven more to turn the thought", "five to let it go"];
const places = ["First", "Second", "Third", "Fourth", "Fifth"];

export function titleField({ title }: SparkText, write: Write): Field {
  return {
    label: "Title",
    placeholder: "Title",
    value: title ?? "",
    onChange: (next) => write({ title: next }),
    oneLine: true,
  };
}

/** The words that stand beside the thing; null when it carries them all. */
export function storyField(kind: SparkKind, { text }: SparkText, write: Write): Field | null {
  const placeholder = stories[kind];
  return placeholder
    ? { label: "Description", placeholder, value: text, onChange: (next) => write({ text: next }) }
    : null;
}

export function noteField({ text }: SparkText, write: Write): Field {
  return {
    label: "Your note",
    placeholder: "What’s on your mind?",
    value: text,
    onChange: (next) => write({ text: next }),
  };
}

/** The words written on the thing itself. */
export function fieldsOn(kind: SparkKind, words: SparkText, write: Write): Fields {
  const text = (label: string, placeholder: string): Field => ({
    label,
    placeholder,
    value: words.text,
    onChange: (next) => write({ text: next }),
  });
  switch (kind) {
    case "movieScript":
    case "bookPlot":
      return { title: titleField(words, write) };
    case "haiku":
      return { lines: haikuFields(words.text, write) };
    case "quote":
      return { text: text("Your quote", "Words worth repeating") };
    case "aphorism":
      return { text: { ...text("Your aphorism", "One line. Make it count."), oneLine: true } };
    case "joke":
      return {
        text: text("The setup", "The setup goes here."),
        punchline: {
          label: "The punchline",
          placeholder: "And here’s the punchline.",
          value: words.punchline ?? "",
          onChange: (next) => write({ punchline: next }),
        },
      };
    default:
      return {};
  }
}

/** Three lines, or as many as there are. Lines pasted into one spread over the next. */
function haikuFields(text: string, write: Write): Field[] {
  const lines = text.split("\n");
  while (lines.length > haiku.length && !lines.at(-1)) lines.pop();
  while (lines.length < haiku.length) lines.push("");
  return lines.map((line, index) => ({
    label: `${places[index] ?? "Next"} line`,
    placeholder: haiku[index] ?? "",
    value: line,
    onChange: (next) => write({ text: lines.with(index, next).join("\n").replace(/\n+$/, "") }),
    onEnter: (from) => (from.nextElementSibling as HTMLElement | null)?.focus(),
    oneLine: true,
  }));
}
