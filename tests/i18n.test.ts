import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectLang } from '../src/ui/i18n';

function stub(languages: string[], opts: { saved?: string; tz?: string } = {}): void {
  vi.stubGlobal('navigator', { languages, language: languages[0] });
  vi.stubGlobal('localStorage', { getItem: () => opts.saved ?? null, setItem: () => {} });
  if (opts.tz) vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: opts.tz } as Intl.ResolvedDateTimeFormatOptions);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('detectLang', () => {
  it('uses Japanese for ja / ja-JP browsers', () => {
    stub(['ja-JP', 'en-US']);
    expect(detectLang()).toBe('ja');
  });
  it('uses English for English and other languages', () => {
    stub(['en-GB'], { tz: 'America/New_York' });
    expect(detectLang()).toBe('en');
    stub(['fr-FR'], { tz: 'Europe/Paris' });
    expect(detectLang()).toBe('en');
  });
  it('follows the order of preference', () => {
    stub(['en-US', 'ja']);
    expect(detectLang()).toBe('en');
  });
  it('falls back to the Tokyo time zone when no language matches', () => {
    stub(['de'], { tz: 'Asia/Tokyo' });
    expect(detectLang()).toBe('ja');
  });
  it('a saved kids-mode choice is kept', () => {
    stub(['en-US'], { saved: 'kids' });
    expect(detectLang()).toBe('kids');
  });
  it('a saved manual choice wins', () => {
    stub(['ja-JP'], { saved: 'en' });
    expect(detectLang()).toBe('en');
  });
});
