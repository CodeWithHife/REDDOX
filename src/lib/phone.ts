/**
 * Nigerian phone validation and formatting helpers.
 * Accepts local (0803 123 4567 / 08031234567), +234 (+234 803 123 4567),
 * 234 (2348031234567), and 10-digit mobile without leading zero (8031234567).
 */

export function extractNigerianLocalDigits(raw: string): string | null {
  const cleaned = String(raw || "").replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  if (/^\+234\d{10}$/.test(cleaned)) {
    return `0${cleaned.slice(4)}`;
  }
  if (/^234\d{10}$/.test(cleaned)) {
    return `0${cleaned.slice(3)}`;
  }
  if (/^0\d{10}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^[789][01]\d{8}$/.test(cleaned)) {
    return `0${cleaned}`;
  }
  // Nigerian landlines (e.g. 01..., 09...)
  if (/^\+234[1-9]\d{6,9}$/.test(cleaned)) {
    return `0${cleaned.slice(4)}`;
  }
  if (/^0[1-9]\d{6,9}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

export function isValidNigerianPhone(raw: string): boolean {
  const local = extractNigerianLocalDigits(raw);
  if (!local) return false;
  // Standard 11-digit Nigerian mobile prefixes: 070, 071, 080, 081, 090, 091
  if (/^0[789][01]\d{8}$/.test(local)) return true;
  // Nigerian fixed/landline (8-11 digits starting with 01-09)
  if (/^0[1-9]\d{6,9}$/.test(local)) return true;
  return false;
}

export function formatNigerianPhone(raw: string): string {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  const local = extractNigerianLocalDigits(trimmed);
  if (!local) return trimmed;
  if (local.length === 11) {
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return local;
}
