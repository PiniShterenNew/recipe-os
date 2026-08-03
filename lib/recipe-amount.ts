const UNICODE_FRACTIONS: Record<string, number> = {
  '¼': 1 / 4,
  '½': 1 / 2,
  '¾': 3 / 4,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 1 / 8,
  '⅜': 3 / 8,
  '⅝': 5 / 8,
  '⅞': 7 / 8,
};

function parseNumberToken(value: string) {
  const normalized = value.trim().replace(',', '.');
  if (normalized in UNICODE_FRACTIONS) return UNICODE_FRACTIONS[normalized];

  const mixed = normalized.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const denominator = Number(mixed[3]);
    return denominator
      ? Number(mixed[1]) + Number(mixed[2]) / denominator
      : Number.NaN;
  }

  const fraction = normalized.match(/^(\d+)\/(\d+)$/);
  if (fraction) {
    const denominator = Number(fraction[2]);
    return denominator ? Number(fraction[1]) / denominator : Number.NaN;
  }

  return /^\d+(?:\.\d+)?$/.test(normalized)
    ? Number(normalized)
    : Number.NaN;
}

function formatScaledNumber(value: number) {
  return new Intl.NumberFormat('he-IL', {
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(Math.round(value * 100) / 100);
}

export function scaleAmountText(amount: string, ratio: number) {
  if (!Number.isFinite(ratio) || ratio <= 0 || ratio === 1) return amount;

  const match = amount.match(
    /^(\s*)(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])(?=\s|$)(.*)$/,
  );
  if (!match) return amount;

  const numericValue = parseNumberToken(match[2]);
  if (!Number.isFinite(numericValue)) return amount;

  return `${match[1]}${formatScaledNumber(numericValue * ratio)}${match[3]}`;
}
