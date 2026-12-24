import { cn } from "@/lib/utils";

export type Icon = (props: { className?: string }) => React.ReactNode;

/** Drawn on a 24 grid with a 1.9 stroke. */
function line(drawing: React.ReactNode): Icon {
  return function LineIcon({ className }) {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn("size-6 shrink-0", className)}
      >
        {drawing}
      </svg>
    );
  };
}

export const HomeIcon = line(<path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />);
export const SearchIcon = line(
  <>
    <circle cx="10.6" cy="10.6" r="6.4" />
    <path d="m15.4 15.4 5 5" />
  </>,
);
export const BellIcon = line(<path d="M5 17.4h14l-1.7-3V10a5.3 5.3 0 0 0-10.6 0v4.4zM9.8 20.4h4.4" />);
export const ChatIcon = line(<path d="M3.6 4.6h12.8v9H9L5.6 16.6v-3h-2zM19 9.4h1.4v8.8h-1.8v2.6l-3-2.6H9.8v-1.6" />);
export const ClockIcon = line(
  <>
    <circle cx="12" cy="12" r="8.4" />
    <path d="M12 7.3V12l3.2 2.1" />
  </>,
);
export const ReplyIcon = line(<path d="M10 5.5 4.5 11 10 16.5M4.5 11h9a6 6 0 0 1 6 6v1.5" />);
export const PlusIcon = line(<path d="M12 5v14M5 12h14" />);
export const CloseIcon = line(<path d="m6 6 12 12M18 6 6 18" />);
export const BackIcon = line(<path d="M14.6 5.4 8 12l6.6 6.6" />);
export const ForwardIcon = line(<path d="M9.4 5.4 16 12l-6.6 6.6" />);
export const DownIcon = line(<path d="M18.6 9.4 12 16 5.4 9.4" />);
export const HeartIcon = line(
  <path d="M12 20.2C6.6 16.4 3 13.2 3 9.2 3 6.4 5.1 4.4 7.7 4.4c1.7 0 3.3.9 4.3 2.5 1-1.6 2.6-2.5 4.3-2.5 2.6 0 4.7 2 4.7 4.8 0 4-3.6 7.2-9 11z" />,
);
export const CommentIcon = line(<path d="M4 5.5h16v11h-8.4L7 20.4v-3.9H4z" />);
export const ShareIcon = line(<path d="M12 15V3.8M7.6 8 12 3.6 16.4 8M5 12.6v7.2h14v-7.2" />);
export const SendIcon = line(<path d="M12 19V5.5M6 11l6-6 6 6" />);
export const LinkIcon = line(
  <path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />,
);
export const BinIcon = line(<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10.2 11v5M13.8 11v5" />);
export const EditIcon = line(<path d="M12.5 5H4.5v14.5H19V11.5M9.5 14.5l.6-3L18.6 3l2.4 2.4-8.5 8.5z" />);
export const SettingsIcon = line(
  <>
    <path d="M4 7.5h9M17.5 7.5H20M4 16.5h2.5M11 16.5h9" />
    <circle cx="15.2" cy="7.5" r="2.3" />
    <circle cx="8.8" cy="16.5" r="2.3" />
  </>,
);
export const LockIcon = line(
  <>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </>,
);
export const PhoneIcon = line(<path d="M7 3h10v18H7zM10.8 18h2.4" />);
export const LaptopIcon = line(<path d="M5 5h14v10.5H5zM2.8 19.2h18.4" />);
export const SignInIcon = line(<path d="M13 4h6.5v16H13M4 12h10M10.5 8.5 14 12l-3.5 3.5" />);
export const SignOutIcon = line(<path d="M11 4H4.5v16H11M9.5 12H20M16.5 8.5 20 12l-3.5 3.5" />);
export const CheckIcon = line(<path d="M4.8 12.8 9.7 17.6 19.4 6.8" />);
export const WarningIcon = line(
  <>
    <circle cx="12" cy="12" r="8.8" />
    <path d="M12 7.4v5.4M12 16.3v.1" />
  </>,
);
export const SpinnerIcon = line(<path d="M20.4 12A8.4 8.4 0 1 1 14.6 4" />);
export const PersonAddIcon = line(
  <>
    <circle cx="9" cy="8.5" r="3.5" />
    <path d="M2.8 19.5c.6-3.6 3-5.5 6.2-5.5s5.6 1.9 6.2 5.5M18 8v6M15 11h6" />
  </>,
);
export const PictureIcon = line(
  <>
    <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
    <path d="m4 16 4.5-4.5 4 4 2.5-2.5 5 5" />
    <circle cx="15.5" cy="9.5" r="1.2" />
  </>,
);
export const BrushIcon = line(
  <path d="M20 4c-5 2-8.5 5.5-10.5 9.5l2 2C15.5 13.5 18.5 9.5 20 4zM9 14.5c-2.5 0-3.5 1.5-3.5 3.2 0 1.3-.8 2-2 2.3 3.5 1 7.5 0 7.5-3.5" />,
);
export const MoreIcon = line(
  <g fill="currentColor" stroke="none">
    <circle cx="5.5" cy="12" r="1.9" />
    <circle cx="12" cy="12" r="1.9" />
    <circle cx="18.5" cy="12" r="1.9" />
  </g>,
);

export function BoltIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="currentColor" className={cn("size-6 shrink-0", className)}>
      <path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" />
    </svg>
  );
}
