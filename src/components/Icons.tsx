import type { SVGProps } from 'react';

/**
 * VinylMode line icons — 24px grid, 1.5 stroke, drawn from record-store objects.
 * Decorative by default (aria-hidden); pair with a visible label.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 24, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** Record spines standing on a shelf. */
export function ShelfIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M3 19.5h18" />
      <rect x="5" y="6" width="2.6" height="13.5" rx="0.4" />
      <rect x="8.6" y="4.5" width="2.6" height="15" rx="0.4" />
      <rect x="12.2" y="7.5" width="2.2" height="12" rx="0.4" />
      <path d="M16.2 8.2l2.4-.7 2.2 11.9" />
    </Base>
  );
}

/** A browse crate with sleeves. */
export function CrateIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M6.5 11.5V5.2h11v6.3" />
      <path d="M8.5 11.5V3.5h7v8" />
      <path d="M3.5 11.5h17v8a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" />
      <path d="M9.5 15h5" />
    </Base>
  );
}

/** A record: groove rings and label. */
export function DiscIcon(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.75" />
      <circle cx="12" cy="12" r="5.6" opacity="0.55" />
      <circle cx="12" cy="12" r="2.6" />
      <circle cx="12" cy="12" r="0.5" fill="currentColor" />
    </Base>
  );
}

export function ProfileIcon(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="12" cy="8.5" r="3.75" />
      <path d="M4.75 20c.9-3.6 3.8-5.75 7.25-5.75S18.35 16.4 19.25 20" />
    </Base>
  );
}

export function DashboardIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3.75" y="3.75" width="7" height="8.5" rx="1" />
      <rect x="13.25" y="3.75" width="7" height="5" rx="1" />
      <rect x="13.25" y="11.25" width="7" height="9" rx="1" />
      <rect x="3.75" y="14.75" width="7" height="5.5" rx="1" />
    </Base>
  );
}

/** Stacked sleeves. */
export function ReleasesIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3.75" y="7.25" width="13" height="13" rx="0.8" />
      <path d="M7.25 4.25h12.5v12.5" />
      <circle cx="10.25" cy="13.75" r="3" />
    </Base>
  );
}

export function UploadIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 15V4.5" />
      <path d="M7.75 8.5L12 4.25l4.25 4.25" />
      <path d="M4.25 14.5v4.25a1 1 0 0 0 1 1h13.5a1 1 0 0 0 1-1V14.5" />
    </Base>
  );
}

export function AnalyticsIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M3.75 20.25h16.5" />
      <path d="M6.75 16.5v-4.5M11.25 16.5V7.5M15.75 16.5v-6M19.25 16.5V4.75" />
    </Base>
  );
}

export function CommerceIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M3.75 12.6V4.75a1 1 0 0 1 1-1h7.85l7.65 7.65a1 1 0 0 1 0 1.4l-7.45 7.45a1 1 0 0 1-1.4 0z" />
      <circle cx="8.25" cy="8.25" r="1.4" />
    </Base>
  );
}

export function SettingsIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </Base>
  );
}

export function ArrowRightIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5" />
    </Base>
  );
}

export function ArrowLeftIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M19 12H5M10.5 6.5L5 12l5.5 5.5" />
    </Base>
  );
}

/** Production queue: stacked jobs. */
export function QueueIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3.75" y="4.25" width="16.5" height="4" rx="1" />
      <rect x="3.75" y="10" width="16.5" height="4" rx="1" />
      <path d="M3.75 17.75h10" />
    </Base>
  );
}

/** Engineering review: headphones. */
export function ReviewIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4.25 15v-3a7.75 7.75 0 0 1 15.5 0v3" />
      <rect x="3.75" y="14" width="4" height="6" rx="1.2" />
      <rect x="16.25" y="14" width="4" height="6" rx="1.2" />
    </Base>
  );
}

/** Engine versions: a gauge. */
export function EngineIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4.5 17.5a8.25 8.25 0 1 1 15 0" />
      <path d="M12 13.5l3.75-4.25" />
      <circle cx="12" cy="13.75" r="1.25" />
    </Base>
  );
}

/** Audit log: clipboard. */
export function AuditIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="5.25" y="4.75" width="13.5" height="15.5" rx="1.2" />
      <path d="M9 4.75V3.5h6v1.25" />
      <path d="M8.75 10h6.5M8.75 13.5h6.5M8.75 17h4" />
    </Base>
  );
}
