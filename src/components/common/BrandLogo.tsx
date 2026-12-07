import { OPEN_DREAMS_LOGO_URL } from '../../constants/brand';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  darkText?: boolean;
}

export function BrandLogo({
  compact = false,
  size = 'md',
  showSubtitle = false,
  darkText = true,
}: BrandLogoProps) {
  const imgDimensions =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`${imgDimensions} shrink-0 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center`}
      >
        <img
          src={OPEN_DREAMS_LOGO_URL}
          alt="Open Dreams logo"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      </div>
      {!compact && (
        <div className="min-w-0">
          <div
            className={`font-bold tracking-tight whitespace-nowrap truncate ${
              size === 'lg' ? 'text-xl' : 'text-base'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <span className="text-[#1E5D9F]">Open</span>{' '}
            <span className="text-[#F5C400]">Dreams</span>
          </div>
          {showSubtitle && (
            <div className="text-xs text-[#64748B] whitespace-nowrap truncate">
              Visitor Management
            </div>
          )}
        </div>
      )}
    </div>
  );
}
