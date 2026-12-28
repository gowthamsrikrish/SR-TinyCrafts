"use client";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none">
      <span className="relative flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 via-pink-50 to-amber-100 ring-2 ring-pink-200 shadow-sm">
        <svg
          viewBox="0 0 48 48"
          className="h-7 w-7 sm:h-9 sm:w-9"
          aria-hidden="true"
        >
          {/* Paint palette */}
          <path
            d="M24 6C13.5 6 5 13.7 5 23.2c0 7.2 5 12.8 11.4 13.9 2.4.4 4.1-1.3 4.1-3.3 0-1.1.7-2.2 1.9-2.2h3.4c8.7 0 17.2-5.4 17.2-13.2C43 11.3 34.4 6 24 6z"
            fill="#FEF08A"
            stroke="#1D4ED8"
            strokeWidth="2.5"
          />
          <circle cx="15" cy="18" r="3" fill="#EC4899" />
          <circle cx="24" cy="13.5" r="3" fill="#3B82F6" />
          <circle cx="33" cy="18" r="3" fill="#10B981" />
          <circle cx="33" cy="26" r="2.7" fill="#8B5CF6" />
          {/* Paint brush */}
          <path
            d="M17 39l13-13"
            stroke="#7C3AED"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M13 43c0-3 1.8-5.2 4.2-5.2 1.5 0 2.6.9 2.6 2.2 0 2.1-3 3.4-6.8 3z"
            fill="#DB2777"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-heading text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap">
          <span className="text-[#DB2777]">S</span>
          <span className="text-[#1D4ED8]">R</span>{" "}
          <span className="bg-gradient-to-r from-[#1D4ED8] via-[#7C3AED] to-[#DB2777] bg-clip-text text-transparent">
            Tiny Crafts
          </span>
        </span>
        {!compact && (
          <span className="mt-0.5 hidden sm:block text-[11px] font-bold tracking-wide text-[#0D9488] whitespace-nowrap">
            Little Hands, Big Creativity!
          </span>
        )}
      </span>
    </span>
  );
}
