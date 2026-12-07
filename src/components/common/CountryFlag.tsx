import React from 'react';
import {
  AE,
  AU,
  BE,
  BJ,
  BR,
  CA,
  CD,
  CF,
  CG,
  CH,
  CI,
  CM,
  CN,
  DE,
  DK,
  DZ,
  EG,
  ES,
  ET,
  FR,
  GA,
  GB,
  GH,
  GQ,
  IE,
  IN,
  IT,
  JP,
  KE,
  KR,
  MA,
  MX,
  NG,
  NL,
  NO,
  PT,
  RW,
  SA,
  SE,
  SG,
  SN,
  TD,
  TG,
  TN,
  TZ,
  UG,
  US,
  ZA,
} from 'country-flag-icons/react/3x2';

type FlagSvgComponent = typeof CM;

const FLAG_MAP: Record<string, FlagSvgComponent> = {
  CM,
  NG,
  GH,
  KE,
  ZA,
  CI,
  SN,
  GA,
  CG,
  CD,
  GQ,
  TD,
  CF,
  BJ,
  TG,
  RW,
  UG,
  TZ,
  ET,
  EG,
  MA,
  DZ,
  TN,
  US,
  CA,
  GB,
  FR,
  DE,
  BE,
  CH,
  NL,
  ES,
  IT,
  PT,
  IE,
  SE,
  NO,
  DK,
  IN,
  CN,
  JP,
  KR,
  SG,
  AU,
  AE,
  SA,
  BR,
  MX,
};

interface CountryFlagProps {
  code: string;
  name: string;
  className?: string;
}

export function CountryFlag({ code, name, className = 'w-6 h-4' }: CountryFlagProps) {
  const FlagIcon = FLAG_MAP[code];

  if (!FlagIcon) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-[3px] bg-[#E2E8F0] text-[10px] font-bold text-[#10234F] shrink-0 ${className}`}
        aria-hidden="true"
      >
        {code}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-[3px] overflow-hidden ring-1 ring-black/10 shrink-0 ${className}`}
      aria-hidden="true"
    >
      <FlagIcon title={name} className="w-full h-full object-cover" />
    </span>
  );
}
