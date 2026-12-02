export const CURRENCY = "so'm";

/**
 * 30000 -> "30 000 so'm"
 * Uchinchi parametr orqali valyuta nomi tilga moslanadi ("сум" / "UZS").
 */
export function formatPrice(amount: number, withCurrency = true, currency: string = CURRENCY): string {
  const value = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return withCurrency ? `${formatted} ${currency}` : formatted;
}

/** "901234567" -> "+998 90 123 45 67" */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const local = digits.startsWith('998') ? digits.slice(3) : digits;
  const parts = [local.slice(0, 2), local.slice(2, 5), local.slice(5, 7), local.slice(7, 9)].filter(Boolean);
  return parts.length > 0 ? `+998 ${parts.join(' ')}` : '+998 ';
}

/** Input uchun: faqat raqamlarni qoldiradi (maks 9 ta — operator kodi + raqam) */
export function phoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const local = digits.startsWith('998') ? digits.slice(3) : digits;
  return local.slice(0, 9);
}

export function isValidPhone(raw: string): boolean {
  return phoneDigits(raw).length === 9;
}

export function toApiPhone(raw: string): string {
  return `+998${phoneDigits(raw)}`;
}

export function pluralItems(count: number): string {
  return `${count} ta`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tashkent',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date(iso));
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    return `${get('day')}.${get('month')} ${get('hour')}:${get('minute')}`;
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}
