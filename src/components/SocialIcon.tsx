import React from "react";
import { Globe, Link2, UtensilsCrossed } from "lucide-react";

interface SocialIconProps {
  platform: string;
  size?: "sm" | "md";
}

export default function SocialIcon({ platform, size = "md" }: SocialIconProps) {
  const boxClass =
    size === "sm"
      ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
      : "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs";
  const svgClass = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  switch (platform) {
    case "instagram":
      return (
        <span
          className={boxClass}
          style={{
            background:
              "linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)",
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={svgClass}>
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
          </svg>
        </span>
      );

    case "tiktok":
      return (
        <span className={`${boxClass} bg-black`}>
          <svg viewBox="0 0 24 24" fill="currentColor" className={svgClass}>
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.18 8.18 0 0 0 4.76 1.52V6.84a4.84 4.84 0 0 1-1-.15z" />
          </svg>
        </span>
      );

    case "facebook":
      return (
        <span className={`${boxClass} bg-[#1877F2]`}>
          <svg viewBox="0 0 24 24" fill="currentColor" className={svgClass}>
            <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
          </svg>
        </span>
      );

    case "youtube":
      return (
        <span className={`${boxClass} bg-[#FF0000]`}>
          <svg viewBox="0 0 24 24" fill="currentColor" className={svgClass}>
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
        </span>
      );

    case "threads":
      return (
        <span className={`${boxClass} bg-neutral-900`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className={svgClass}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0zm0 0c0 1.657 1.007 3 2.25 3S21 13.657 21 12a9 9 0 1 0-2.636 6.364M16.5 12V8.25"
            />
          </svg>
        </span>
      );

    case "x":
      return (
        <span className={`${boxClass} bg-black`}>
          <svg viewBox="0 0 24 24" fill="currentColor" className={svgClass}>
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </span>
      );

    case "shopee":
      return (
        <span className={`${boxClass} bg-[#EE4D2D]`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={svgClass}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 8h12l-1 12H7L6 8z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 8a3 3 0 0 1 6 0" />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14 12.2c-.3-.7-1-1.2-2-1.2-1.2 0-2 .6-2 1.5s.7 1.3 2 1.5c1.3.2 2 .7 2 1.6 0 1-.9 1.6-2.1 1.6-1.1 0-1.9-.5-2.2-1.3"
            />
          </svg>
        </span>
      );

    case "tokopedia":
      return (
        <span className={`${boxClass} bg-[#03AC0E]`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={svgClass}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14l-1 12H6L5 8z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 8a3.5 3.5 0 0 1 7 0" />
            <circle cx="9.5" cy="13.5" r="1.2" fill="currentColor" stroke="none" />
            <circle cx="14.5" cy="13.5" r="1.2" fill="currentColor" stroke="none" />
          </svg>
        </span>
      );

    case "gofood":
      return (
        <span className={`${boxClass} bg-[#EE2737]`}>
          <UtensilsCrossed className={svgClass} />
        </span>
      );

    case "grabfood":
      return (
        <span className={`${boxClass} bg-[#00B14F]`}>
          <UtensilsCrossed className={svgClass} />
        </span>
      );

    case "shopeefood":
      return (
        <span className={`${boxClass} bg-[#EE4D2D]`}>
          <UtensilsCrossed className={svgClass} />
        </span>
      );

    case "website":
      return (
        <span className={`${boxClass} bg-blue-600`}>
          <Globe className={svgClass} />
        </span>
      );

    default:
      return (
        <span className={`${boxClass} bg-slate-600`}>
          <Link2 className={svgClass} />
        </span>
      );
  }
}
