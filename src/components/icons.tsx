import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 22, children, strokeWidth = 1.6, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const HomeIcon = (p: IconProps) => <Svg {...p}><path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z" /></Svg>;
export const AttendanceIcon = (p: IconProps) => <Svg {...p}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="m8.5 12 2.5 2.5 4.5-5" /></Svg>;
export const UsersIcon = (p: IconProps) => <Svg {...p}><circle cx="9" cy="8" r="3.5" /><circle cx="17" cy="9" r="2.5" /><path d="M3 19c.6-3 3-4.5 6-4.5s5.4 1.5 6 4.5M15.5 14.5c2.6 0 4.6 1.3 5.5 4" /></Svg>;
export const BellIcon = (p: IconProps) => <Svg {...p}><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" /><path d="M10 20a2 2 0 0 0 4 0" /></Svg>;
export const ServerIcon = (p: IconProps) => <Svg {...p}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5" /></Svg>;
export const SettingsIcon = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" /></Svg>;
export const SearchIcon = (p: IconProps) => <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>;
export const CheckIcon = (p: IconProps) => <Svg strokeWidth={2.1} {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
export const XIcon = (p: IconProps) => <Svg strokeWidth={1.9} {...p}><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></Svg>;
export const PlusIcon = (p: IconProps) => <Svg strokeWidth={2} {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const ChevronRight = (p: IconProps) => <Svg {...p}><path d="m9 6 6 6-6 6" /></Svg>;
export const ChevronLeft = (p: IconProps) => <Svg strokeWidth={1.8} {...p}><path d="m15 6-6 6 6 6" /></Svg>;
export const ChevronDown = (p: IconProps) => <Svg strokeWidth={1.8} {...p}><path d="m6 9 6 6 6-6" /></Svg>;
export const PhoneIcon = (p: IconProps) => <Svg {...p}><path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4Z" /></Svg>;
export const ChatIcon = (p: IconProps) => <Svg {...p}><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" /><path d="M9 9.5c.3 2.3 2.2 4.2 4.5 4.5l1-1.2 1.8.8" /></Svg>;
export const PinIcon = (p: IconProps) => <Svg {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></Svg>;
export const LockIcon = (p: IconProps) => <Svg strokeWidth={1.8} {...p}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></Svg>;
export const NoteIcon = (p: IconProps) => <Svg {...p}><path d="M5 4h10l4 4v12H5z" /><path d="M9 12h6M9 16h4" /></Svg>;
export const UserPlusIcon = (p: IconProps) => <Svg {...p}><circle cx="10" cy="8" r="4" /><path d="M3 20c.8-3.5 3.6-5.5 7-5.5M18 14v6M15 17h6" /></Svg>;
export const MailIcon = (p: IconProps) => <Svg {...p}><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m4 7 8 6 8-6" /></Svg>;
export const CameraIcon = (p: IconProps) => <Svg strokeWidth={1.4} {...p}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></Svg>;
export const ShareIcon = (p: IconProps) => <Svg {...p}><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1" /></Svg>;
export const AddBoxIcon = (p: IconProps) => <Svg {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8v8M8 12h8" /></Svg>;
export const DotsIcon = (p: IconProps) => <Svg strokeWidth={2.4} {...p}><path d="M12 5h.01M12 12h.01M12 19h.01" /></Svg>;
export const CompassIcon = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></Svg>;
