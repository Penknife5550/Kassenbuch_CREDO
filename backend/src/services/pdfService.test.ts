import { describe, it, expect } from 'vitest';
import { bookingColumn } from './pdfService';

describe('bookingColumn (Storno in der Spalte der Originalbuchung)', () => {
  it('ordnet normale Buchungen nach Soll/Haben zu', () => {
    expect(bookingColumn({ debitCredit: 'S', isStorno: false })).toBe('einnahme');
    expect(bookingColumn({ debitCredit: 'H', isStorno: false })).toBe('ausgabe');
  });

  it('ordnet Stornos der Spalte der Originalbuchung zu', () => {
    // Storno einer Ausgabe (H) wird als S gespeichert
    expect(bookingColumn({ debitCredit: 'S', isStorno: true })).toBe('ausgabe');
    // Storno einer Einnahme (S) wird als H gespeichert
    expect(bookingColumn({ debitCredit: 'H', isStorno: true })).toBe('einnahme');
  });
});
