export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  maxDigits: number;
  placeholder: string;
}

export const DEFAULT_COUNTRY_CODE = 'CM';

export const COUNTRIES: CountryOption[] = [
  { code: 'CM', name: 'Cameroon', dialCode: '+237', flag: '🇨🇲', maxDigits: 9, placeholder: '676 83 65 47' },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', maxDigits: 10, placeholder: '803 123 4567' },
  { code: 'GH', name: 'Ghana', dialCode: '+233', flag: '🇬🇭', maxDigits: 9, placeholder: '24 123 4567' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', maxDigits: 9, placeholder: '712 345 678' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', maxDigits: 9, placeholder: '82 123 4567' },
  { code: 'CI', name: "Côte d'Ivoire", dialCode: '+225', flag: '🇨🇮', maxDigits: 10, placeholder: '07 12 34 56 78' },
  { code: 'SN', name: 'Senegal', dialCode: '+221', flag: '🇸🇳', maxDigits: 9, placeholder: '77 123 45 67' },
  { code: 'GA', name: 'Gabon', dialCode: '+241', flag: '🇬🇦', maxDigits: 8, placeholder: '77 12 34 56' },
  { code: 'CG', name: 'Congo (Brazzaville)', dialCode: '+242', flag: '🇨🇬', maxDigits: 9, placeholder: '06 123 4567' },
  { code: 'CD', name: 'Congo (DRC)', dialCode: '+243', flag: '🇨🇩', maxDigits: 9, placeholder: '81 123 4567' },
  { code: 'GQ', name: 'Equatorial Guinea', dialCode: '+240', flag: '🇬🇶', maxDigits: 9, placeholder: '222 123 456' },
  { code: 'TD', name: 'Chad', dialCode: '+235', flag: '🇹🇩', maxDigits: 8, placeholder: '66 12 34 56' },
  { code: 'CF', name: 'Central African Republic', dialCode: '+236', flag: '🇨🇫', maxDigits: 8, placeholder: '70 12 34 56' },
  { code: 'BJ', name: 'Benin', dialCode: '+229', flag: '🇧🇯', maxDigits: 8, placeholder: '97 12 34 56' },
  { code: 'TG', name: 'Togo', dialCode: '+228', flag: '🇹🇬', maxDigits: 8, placeholder: '90 12 34 56' },
  { code: 'RW', name: 'Rwanda', dialCode: '+250', flag: '🇷🇼', maxDigits: 9, placeholder: '788 123 456' },
  { code: 'UG', name: 'Uganda', dialCode: '+256', flag: '🇺🇬', maxDigits: 9, placeholder: '772 123 456' },
  { code: 'TZ', name: 'Tanzania', dialCode: '+255', flag: '🇹🇿', maxDigits: 9, placeholder: '712 345 678' },
  { code: 'ET', name: 'Ethiopia', dialCode: '+251', flag: '🇪🇹', maxDigits: 9, placeholder: '91 123 4567' },
  { code: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬', maxDigits: 10, placeholder: '100 123 4567' },
  { code: 'MA', name: 'Morocco', dialCode: '+212', flag: '🇲🇦', maxDigits: 9, placeholder: '612 345 678' },
  { code: 'DZ', name: 'Algeria', dialCode: '+213', flag: '🇩🇿', maxDigits: 9, placeholder: '551 234 567' },
  { code: 'TN', name: 'Tunisia', dialCode: '+216', flag: '🇹🇳', maxDigits: 8, placeholder: '20 123 456' },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', maxDigits: 10, placeholder: '201 555 0123' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', maxDigits: 10, placeholder: '416 555 0123' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', maxDigits: 10, placeholder: '7911 123 456' },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', maxDigits: 9, placeholder: '6 12 34 56 78' },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', maxDigits: 11, placeholder: '151 2345 6789' },
  { code: 'BE', name: 'Belgium', dialCode: '+32', flag: '🇧🇪', maxDigits: 9, placeholder: '470 12 34 56' },
  { code: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', maxDigits: 9, placeholder: '79 123 45 67' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', maxDigits: 9, placeholder: '6 1234 5678' },
  { code: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', maxDigits: 9, placeholder: '612 34 56 78' },
  { code: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', maxDigits: 10, placeholder: '312 345 6789' },
  { code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹', maxDigits: 9, placeholder: '912 345 678' },
  { code: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪', maxDigits: 9, placeholder: '85 123 4567' },
  { code: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪', maxDigits: 9, placeholder: '70 123 45 67' },
  { code: 'NO', name: 'Norway', dialCode: '+47', flag: '🇳🇴', maxDigits: 8, placeholder: '412 34 567' },
  { code: 'DK', name: 'Denmark', dialCode: '+45', flag: '🇩🇰', maxDigits: 8, placeholder: '20 12 34 56' },
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', maxDigits: 10, placeholder: '98765 43210' },
  { code: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳', maxDigits: 11, placeholder: '138 0013 8000' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', maxDigits: 10, placeholder: '90 1234 5678' },
  { code: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', maxDigits: 10, placeholder: '10 1234 5678' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', maxDigits: 8, placeholder: '8123 4567' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', maxDigits: 9, placeholder: '412 345 678' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', maxDigits: 9, placeholder: '50 123 4567' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', maxDigits: 9, placeholder: '50 123 4567' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', maxDigits: 11, placeholder: '11 91234 5678' },
  { code: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', maxDigits: 10, placeholder: '55 1234 5678' },
];

export function getCountryByCode(code: string): CountryOption {
  return COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];
}

export function stripLeadingZeros(digits: string): string {
  return digits.replace(/^0+/, '');
}

/**
 * Formats national digits for display inside the phone input box.
 * For Cameroon (+237): expects 9 digits formatted as 6XX XX XX XX (or 2XX XX XX XX).
 */
export function formatNationalDigits(digits: string, country: CountryOption): string {
  const clean = digits.slice(0, country.maxDigits);
  if (!clean) return '';

  if (country.code === 'CM') {
    // Format as 3-2-2-2: 676 83 65 47
    const parts = [
      clean.slice(0, 3),
      clean.slice(3, 5),
      clean.slice(5, 7),
      clean.slice(7, 9),
    ].filter(Boolean);
    return parts.join(' ');
  }

  if (country.code === 'US' || country.code === 'CA') {
    const parts = [clean.slice(0, 3), clean.slice(3, 6), clean.slice(6, 10)].filter(Boolean);
    return parts.join(' ');
  }

  if (country.code === 'FR') {
    // 1-2-2-2-2 (e.g. 6 12 34 56 78)
    const parts = [
      clean.slice(0, 1),
      clean.slice(1, 3),
      clean.slice(3, 5),
      clean.slice(5, 7),
      clean.slice(7, 9),
    ].filter(Boolean);
    return parts.join(' ');
  }

  if (country.maxDigits === 8) {
    const parts = [
      clean.slice(0, 2),
      clean.slice(2, 4),
      clean.slice(4, 6),
      clean.slice(6, 8),
    ].filter(Boolean);
    return parts.join(' ');
  }

  if (country.maxDigits === 9) {
    const parts = [clean.slice(0, 3), clean.slice(3, 6), clean.slice(6, 9)].filter(Boolean);
    return parts.join(' ');
  }

  if (country.maxDigits === 10) {
    const parts = [clean.slice(0, 3), clean.slice(3, 6), clean.slice(6, 10)].filter(Boolean);
    return parts.join(' ');
  }

  const parts = [
    clean.slice(0, 3),
    clean.slice(3, 7),
    clean.slice(7, 11),
  ].filter(Boolean);
  return parts.join(' ');
}

const COUNTRIES_BY_DIAL_LENGTH = [...COUNTRIES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length
);

/**
 * Given a full international phone string starting with '+',
 * finds the matching country code (longest match) and returns
 * the matched country + stripped/truncated national digits.
 */
export function parseInternationalPhone(
  rawInput: string,
  preferredCountryCode: string = DEFAULT_COUNTRY_CODE
): { country: CountryOption; nationalDigits: string } | null {
  const trimmed = rawInput.trim();
  if (!trimmed.startsWith('+')) return null;

  const digitsAfterPlus = trimmed.slice(1).replace(/\D/g, '');
  if (!digitsAfterPlus) return null;

  const matched = COUNTRIES_BY_DIAL_LENGTH.find((c) => {
    const dialDigits = c.dialCode.slice(1);
    return digitsAfterPlus.startsWith(dialDigits);
  });

  if (!matched) return null;

  // For shared dial codes like +1, keep preferred country if it uses the same dial code
  const preferred = getCountryByCode(preferredCountryCode);
  const resolvedCountry =
    preferred.dialCode === matched.dialCode ? preferred : matched;

  const rawNational = digitsAfterPlus.slice(resolvedCountry.dialCode.length - 1);
  const nationalDigits = stripLeadingZeros(rawNational).slice(0, resolvedCountry.maxDigits);

  return {
    country: resolvedCountry,
    nationalDigits,
  };
}

export function formatE164ForDisplay(e164: string): string {
  const parsed = parseInternationalPhone(e164);
  if (!parsed) return e164;
  const formattedNational = formatNationalDigits(parsed.nationalDigits, parsed.country);
  return formattedNational
    ? `${parsed.country.dialCode} ${formattedNational}`
    : parsed.country.dialCode;
}
