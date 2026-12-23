import { SendIcon } from "./icons";

/** Submits the line it stands at the end of. It isn't there until there's something to send. */
export function SendButton({ disabled }: { disabled: boolean }) {
  return (
    <button
      type="submit"
      aria-label="Send"
      disabled={disabled}
      className="grid size-touch shrink-0 place-items-center rounded-full transition duration-200 ease-[cubic-bezier(.3,1.5,.5,1)] disabled:scale-50 disabled:opacity-0"
    >
      <SendIcon className="size-8 rounded-full bg-blue stroke-[2.8] p-1.5 text-on-blue" />
    </button>
  );
}
