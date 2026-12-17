import React from "react";

interface LogoProps {
  className?: string;
}

export function GitHubLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-label="GitHub">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export function VercelLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-label="Vercel">
      <path d="M12 2L24 22H0L12 2Z" />
    </svg>
  );
}

export function FigmaLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 38 57" fill="none" className={className} aria-label="Figma">
      <path d="M19 28.5A9.5 9.5 0 1 1 28.5 19 9.5 9.5 0 0 1 19 28.5Z" fill="#1ABCFE" />
      <path d="M9.5 47.5A9.5 9.5 0 0 1 19 38v9.5a9.5 9.5 0 0 1-9.5 0Z" fill="#0ACF83" />
      <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19Z" fill="#FF7262" />
      <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z" fill="#F24E1E" />
      <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z" fill="#A259FF" />
    </svg>
  );
}

export function NotionLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Notion">
      <path
        d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466l1.823 1.447zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933l3.222-.187z"
        fill="currentColor"
      />
    </svg>
  );
}

export function GmailLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Gmail">
      <path d="M2 6.5v11A1.5 1.5 0 0 0 3.5 19H6V10.5L12 15l6-4.5V19h2.5a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 20.5 5H19l-7 5.25L5 5H3.5A1.5 1.5 0 0 0 2 6.5Z" fill="#EA4335" />
      <path d="M2 6.5v11A1.5 1.5 0 0 0 3.5 19H6v-8.5L2 7.5v-1Z" fill="#4285F4" />
      <path d="M22 6.5v11a1.5 1.5 0 0 1-1.5 1.5H18v-8.5l4-3v-1Z" fill="#34A853" />
      <path d="M18 10.5V5h1.5A2.5 2.5 0 0 1 22 7.5l-4 3Z" fill="#FBBC04" />
      <path d="M6 10.5V5H4.5A2.5 2.5 0 0 0 2 7.5l4 3Z" fill="#C5221F" />
    </svg>
  );
}

export function GoogleCalendarLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Google Calendar">
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="1" />
      <path d="M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2H3V6Z" fill="#4285F4" />
      <path d="M18 17h3v1a3 3 0 0 1-3 3v-4Z" fill="#EA4335" />
      <path d="M6 18h12v3H6v-3Z" fill="#34A853" />
      <path d="M3 17h3v4a3 3 0 0 1-3-3v-1Z" fill="#FBBC04" />
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fill="#1967D2"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        31
      </text>
    </svg>
  );
}

export function GoogleMeetLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Google Meet">
      <path d="M14.5 11.2 18.8 7.6A1 1 0 0 1 20.5 8.4v7.2a1 1 0 0 1-1.7.8l-4.3-3.6v-1.6Z" fill="#00832D" />
      <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h7.5a2.5 2.5 0 0 1 2.5 2.5V11h-6.5V5H6a2.5 2.5 0 0 0-2.5 2.5Z" fill="#0066DA" />
      <path d="M16 11v5.5a2.5 2.5 0 0 1-2.5 2.5H9.5v-8H16Z" fill="#00AC47" />
      <path d="M3.5 16.5V7.5L9.5 11v8H6a2.5 2.5 0 0 1-2.5-2.5Z" fill="#FFBA00" />
      <path d="M3.5 11V7.5A2.5 2.5 0 0 1 6 5h3.5v6h-6Z" fill="#EA4335" />
    </svg>
  );
}

export function SupabaseLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Supabase">
      <path
        d="M13.35 21.37c-.6.76-1.82.34-1.84-.63l-.22-8.24h8.62c1.56 0 2.43 1.8 1.46 3.02l-8.02 5.85Z"
        fill="#3ECF8E"
      />
      <path
        d="M10.65 2.63c.6-.76 1.82-.34 1.84.63l.12 8.24H4.09c-1.56 0-2.43-1.8-1.46-3.02l8.02-5.85Z"
        fill="#3ECF8E"
        fillOpacity="0.72"
      />
    </svg>
  );
}

export function NextJsLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Next.js">
      <circle cx="12" cy="12" r="10.5" fill="currentColor" />
      <path
        d="M9 16V8l8.8 11.4M15 8v5.5"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ResendLogo({ className = "h-4 w-4" }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="Resend">
      <rect width="24" height="24" rx="5" fill="#111111" />
      <path
        d="M7.5 17V7h5.2a3.3 3.3 0 0 1 0 6.6H7.5m4.6 0 4.4 3.4"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StudioMark({ className = "h-5 w-5" }: LogoProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <rect
          key={deg}
          x="14.6"
          y="2.5"
          width="2.8"
          height="8.5"
          rx="1.4"
          fill="currentColor"
          transform={`rotate(${deg} 16 16)`}
        />
      ))}
    </svg>
  );
}

/**
 * Bespoke geometric SVG client mark so client workspaces have crisp brand emblems
 * rather than generic two-letter text boxes.
 */
const CLIENT_PALETTES = [
  { bg: "#EA580C", fg: "#FFFFFF" }, // terracotta
  { bg: "#059669", fg: "#FFFFFF" }, // emerald
  { bg: "#2563EB", fg: "#FFFFFF" }, // cobalt
  { bg: "#7C3AED", fg: "#FFFFFF" }, // violet
  { bg: "#18181B", fg: "#FFFFFF" }, // obsidian
  { bg: "#0891B2", fg: "#FFFFFF" }, // cyan
];

export function ClientBrandMark({
  seed,
  size = "md",
}: {
  seed: string;
  size?: "sm" | "md" | "lg";
}) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const palette = CLIENT_PALETTES[hash % CLIENT_PALETTES.length];
  const shapeIdx = hash % 5;
  const dims =
    size === "sm" ? "h-4 w-4 rounded-[4px]" : size === "lg" ? "h-8 w-8 rounded-lg" : "h-7 w-7 rounded-[7px]";

  return (
    <span
      style={{ backgroundColor: palette.bg, color: palette.fg }}
      className={`inline-flex shrink-0 items-center justify-center shadow-2xs ${dims}`}
    >
      <svg viewBox="0 0 16 16" fill="none" className="h-[60%] w-[60%]" aria-hidden="true">
        {shapeIdx === 0 ? (
          <path d="M8 2L14 8L8 14L2 8L8 2Z" fill="currentColor" />
        ) : shapeIdx === 1 ? (
          <>
            <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="2.2" />
            <circle cx="8" cy="8" r="1.6" fill="currentColor" />
          </>
        ) : shapeIdx === 2 ? (
          <path d="M3 12L8 3L13 12H3Z" fill="currentColor" />
        ) : shapeIdx === 3 ? (
          <>
            <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" fill="currentColor" />
            <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.55" />
            <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.55" />
            <rect x="9" y="9" width="4.5" height="4.5" rx="1" fill="currentColor" />
          </>
        ) : (
          <path d="M3 5.5C3 4.1 4.1 3 5.5 3h5C11.9 3 13 4.1 13 5.5v5c0 1.4-1.1 2.5-2.5 2.5h-5C4.1 13 3 11.9 3 10.5v-5Z" stroke="currentColor" strokeWidth="2.2" />
        )}
      </svg>
    </span>
  );
}
