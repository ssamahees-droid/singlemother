const RISK_PATTERNS = [
  /انتحار/i,
  /أنهي حياتي/i,
  /انهي حياتي/i,
  /أؤذي نفسي/i,
  /اوذي نفسي/i,
  /إيذاء النفس/i,
  /ايذاء النفس/i,
  /أقتل نفسي/i,
  /اقتل نفسي/i,
  /أؤذي (طفلي|ابني|بنتي|أطفالي|أولادي)/i,
  /suicide/i,
  /kill myself/i,
  /end my life/i,
  /self[- ]?harm/i,
  /want to die/i,
  /hurt (myself|my child|my kids|my baby)/i,
];

export function hasSafetyRiskSignal(text: string): boolean {
  if (!text) return false;
  return RISK_PATTERNS.some((pattern) => pattern.test(text));
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
