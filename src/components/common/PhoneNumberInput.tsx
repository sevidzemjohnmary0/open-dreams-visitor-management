import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import {
  COUNTRIES,
  CountryOption,
  DEFAULT_COUNTRY_CODE,
  formatNationalDigits,
  getCountryByCode,
  parseInternationalPhone,
  stripLeadingZeros,
} from '../../constants/countries';
import { CountryFlag } from './CountryFlag';

interface PhoneNumberInputProps {
  id: string;
  value: string;
  onChange: (e164Value: string) => void;
  hasError?: boolean;
  placeholder?: string;
  ariaDescribedBy?: string;
  disabled?: boolean;
}

export function PhoneNumberInput({
  id,
  value,
  onChange,
  hasError = false,
  placeholder,
  ariaDescribedBy,
  disabled = false,
}: PhoneNumberInputProps) {
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(() => {
    if (value.trim().startsWith('+')) {
      const parsed = parseInternationalPhone(value, DEFAULT_COUNTRY_CODE);
      if (parsed) return parsed.country.code;
    }
    return DEFAULT_COUNTRY_CODE;
  });

  const [nationalDigits, setNationalDigits] = useState<string>(() => {
    if (value.trim().startsWith('+')) {
      const parsed = parseInternationalPhone(value, DEFAULT_COUNTRY_CODE);
      if (parsed) return parsed.nationalDigits;
    }
    const defaultCountry = getCountryByCode(DEFAULT_COUNTRY_CODE);
    return stripLeadingZeros(value.replace(/\D/g, '')).slice(0, defaultCountry.maxDigits);
  });

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const lastEmittedRef = useRef<string>(value);

  const selectedCountry = useMemo(
    () => getCountryByCode(selectedCountryCode),
    [selectedCountryCode]
  );

  // Sync when value is changed externally (e.g., quick-fill buttons, reset, prefill)
  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;

    const trimmed = value.trim();
    if (!trimmed) {
      setNationalDigits('');
      return;
    }

    if (trimmed.startsWith('+')) {
      const parsed = parseInternationalPhone(trimmed, selectedCountryCode);
      if (parsed) {
        setSelectedCountryCode(parsed.country.code);
        setNationalDigits(parsed.nationalDigits);
        return;
      }
    }

    const digits = stripLeadingZeros(trimmed.replace(/\D/g, '')).slice(
      0,
      selectedCountry.maxDigits
    );
    setNationalDigits(digits);
  }, [value, selectedCountryCode, selectedCountry.maxDigits]);

  // Close dropdown on click outside or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        phoneInputRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Focus search input whenever dropdown opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 10);
      return () => clearTimeout(timer);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return COUNTRIES;
    const normalizedQ = q.replace(/^\+/, '');
    return COUNTRIES.filter(
      (country) =>
        country.name.toLowerCase().includes(q) ||
        country.code.toLowerCase().includes(q) ||
        country.dialCode.toLowerCase().includes(q) ||
        country.dialCode.slice(1).includes(normalizedQ)
    );
  }, [searchQuery]);

  const emitValue = (country: CountryOption, digits: string) => {
    const nextE164 = digits ? `${country.dialCode}${digits}` : '';
    lastEmittedRef.current = nextE164;
    onChange(nextE164);
  };

  const applyInternationalInput = (rawText: string): boolean => {
    const parsed = parseInternationalPhone(rawText, selectedCountryCode);
    if (!parsed) return false;

    setSelectedCountryCode(parsed.country.code);
    setNationalDigits(parsed.nationalDigits);
    emitValue(parsed.country, parsed.nationalDigits);
    return true;
  };

  const handleSelectCountry = (country: CountryOption) => {
    setSelectedCountryCode(country.code);
    const adjustedDigits = stripLeadingZeros(nationalDigits).slice(0, country.maxDigits);
    setNationalDigits(adjustedDigits);
    emitValue(country, adjustedDigits);
    setIsOpen(false);
    phoneInputRef.current?.focus();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;

    // Handle full international paste or browser autofill starting with '+'
    if (raw.trim().startsWith('+')) {
      const hasDigits = raw.replace(/\D/g, '').length > 0;
      if (hasDigits && applyInternationalInput(raw)) {
        return;
      }
    }

    const digitsOnly = raw.replace(/\D/g, '');
    const cleaned = stripLeadingZeros(digitsOnly).slice(0, selectedCountry.maxDigits);

    setNationalDigits(cleaned);
    emitValue(selectedCountry, cleaned);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;

    const trimmed = pasted.trim();
    if (trimmed.startsWith('+')) {
      e.preventDefault();
      if (!applyInternationalInput(trimmed)) {
        // Fallback if '+' number doesn't match a known prefix
        const cleaned = stripLeadingZeros(trimmed.replace(/\D/g, '')).slice(
          0,
          selectedCountry.maxDigits
        );
        setNationalDigits(cleaned);
        emitValue(selectedCountry, cleaned);
      }
    }
  };

  const displayNational = formatNationalDigits(nationalDigits, selectedCountry);

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-stretch w-full min-h-[54px] bg-white border rounded-xl transition-colors ${
          disabled ? 'opacity-60 pointer-events-none bg-[#F8FAFC]' : ''
        } ${
          hasError
            ? 'border-[#DC2626] focus-within:border-[#DC2626]'
            : isOpen
              ? 'border-[#1E5D9F]'
              : 'border-[#E2E8F0] focus-within:border-[#1E5D9F]'
        }`}
      >
        {/* Country Code Selector Trigger */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={`Selected country ${selectedCountry.name} (${selectedCountry.dialCode}). Change country code`}
          className="flex items-center gap-2 px-3 sm:px-3.5 min-h-[52px] border-r border-[#E2E8F0] rounded-l-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#10234F] transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E5D9F]"
        >
          <CountryFlag code={selectedCountry.code} name={selectedCountry.name} className="w-6 h-4" />
          <span className="text-sm sm:text-base font-semibold tabular-nums text-[#10234F]">
            {selectedCountry.dialCode}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#64748B] transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {/* National Number Input */}
        <input
          ref={phoneInputRef}
          id={id}
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          disabled={disabled}
          value={displayNational}
          onChange={handleInputChange}
          onPaste={handlePaste}
          placeholder={placeholder ?? selectedCountry.placeholder}
          aria-invalid={hasError}
          aria-describedby={ariaDescribedBy}
          className="flex-1 min-w-0 px-3.5 sm:px-4 text-base sm:text-lg bg-transparent text-[#10234F] placeholder:text-[#94A3B8] tabular-nums focus:outline-none rounded-r-xl"
        />
      </div>

      {/* Searchable Country Dropdown */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Select country code"
          className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-[#E2E8F0] rounded-xl shadow-lg overflow-hidden"
        >
          <div className="p-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-[#64748B] absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country or dial code (e.g. Cameroon, +237)..."
                aria-label="Search country or dial code"
                className="w-full min-h-[40px] pl-9 pr-8 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#10234F] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1E5D9F]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear country search"
                  className="absolute right-2 p-1 rounded-md text-[#64748B] hover:text-[#10234F] hover:bg-[#F1F5F9]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <ul
            role="listbox"
            aria-label="Countries"
            className="max-h-60 overflow-y-auto py-1 divide-y divide-[#F8FAFC]"
          >
            {filteredCountries.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-[#64748B]">
                No countries match &ldquo;{searchQuery}&rdquo;
              </li>
            ) : (
              filteredCountries.map((country) => {
                const isSelected = country.code === selectedCountry.code;
                return (
                  <li key={country.code} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => handleSelectCountry(country)}
                      className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#F5F8FC] text-[#1E5D9F]'
                          : 'hover:bg-[#F8FAFC] text-[#10234F]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <CountryFlag code={country.code} name={country.name} className="w-5 h-3.5" />
                        <span className="text-sm font-medium truncate">{country.name}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-mono tabular-nums text-[#64748B]">
                          {country.dialCode}
                        </span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[#1E5D9F]" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
