export function sanitizeTextInput(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function getEmailValidationError(raw: string, required = false): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return required ? 'Please enter an email address.' : null;
  }
  if (trimmed.length > 120) {
    return 'Email address must be 120 characters or fewer.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR)
 * while keeping valid international phone strings (+237...) readable.
 */
export function sanitizeCsvCell(raw: string): string {
  const cleaned = raw.replace(/[\r\n]+/g, ' ');
  if (/^[=@\t\r]/.test(cleaned)) {
    return `'${cleaned}`;
  }
  if (/^[+-]/.test(cleaned) && !/^\+\d[\d\s()-]{5,20}$/.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}
