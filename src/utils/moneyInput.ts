/**
 * Pure formatting and sanitization helpers for comma-formatted money inputs.
 * Keeps underlying bound values strictly numeric (no commas), affecting presentation only.
 */

export function sanitizeRawMoney(raw: string): string {
  if (!raw) return '';

  let result = '';
  let hasDot = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (ch >= '0' && ch <= '9') {
      result += ch;
    } else if (ch === '.' && !hasDot) {
      hasDot = true;
      result += '.';
    }
  }

  if (!result) return '';

  const dotIdx = result.indexOf('.');
  let intPart = dotIdx === -1 ? result : result.slice(0, dotIdx);
  const decPart = dotIdx === -1 ? '' : result.slice(dotIdx + 1);

  if (dotIdx !== -1 && intPart === '') {
    intPart = '0';
  } else if (intPart.length > 1) {
    intPart = intPart.replace(/^0+(?=\d)/, '');
    if (intPart === '') intPart = '0';
  }

  return dotIdx === -1 ? intPart : `${intPart}.${decPart}`;
}

export function formatMoneyWithCommas(clean: string): string {
  if (!clean) return '';
  const dotIdx = clean.indexOf('.');
  const intPart = dotIdx === -1 ? clean : clean.slice(0, dotIdx);
  const decPart = dotIdx === -1 ? '' : clean.slice(dotIdx + 1);
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dotIdx === -1 ? formattedInt : `${formattedInt}.${decPart}`;
}

export function formatModelValueToMoney(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === '') return '';
  const raw = String(val).trim();
  if (!raw) return '';
  return formatMoneyWithCommas(sanitizeRawMoney(raw));
}

export function finalizeCleanMoneyOnBlur(clean: string): string {
  if (!clean) return '';
  if (clean.endsWith('.')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function computeCursorPosAfterFormat(
  rawBeforeFormat: string,
  rawCursorPos: number,
  formattedValue: string
): number {
  const beforeSlice = rawBeforeFormat.slice(0, rawCursorPos);
  let sigChars = 0;
  let sawDotInSlice = false;
  let firstDotInSlice = false;

  for (let i = 0; i < beforeSlice.length; i++) {
    const ch = beforeSlice[i]!;
    if (ch >= '0' && ch <= '9') {
      sigChars++;
    } else if (ch === '.' && !sawDotInSlice) {
      sawDotInSlice = true;
      firstDotInSlice = true;
      sigChars++;
    }
  }

  // If user typed "." on an empty/dot-leading input, sanitizeRawMoney prepends "0" -> "0."
  const trimmedRaw = rawBeforeFormat.replace(/[^0-9.]/g, '');
  if (trimmedRaw.startsWith('.') && firstDotInSlice) {
    sigChars += 1;
  }

  if (sigChars === 0) return 0;

  let seen = 0;
  for (let i = 0; i < formattedValue.length; i++) {
    const ch = formattedValue[i]!;
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      seen++;
      if (seen === sigChars) {
        return i + 1;
      }
    }
  }

  return formattedValue.length;
}
