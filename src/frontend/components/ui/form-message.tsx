import { CheckIcon, WarningIcon } from "./icons";

export function FormMessage({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  const failed = tone === "error";
  return (
    <p role={failed ? "alert" : "status"} className="flex items-start gap-2.5 text-[16px]/[1.46] text-pretty">
      {failed ? (
        <WarningIcon className="mt-px size-[22px] text-like" />
      ) : (
        <CheckIcon className="mt-px size-[22px] text-here" />
      )}
      <span>{children}</span>
    </p>
  );
}
