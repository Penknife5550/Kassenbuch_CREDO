import { describe, it, expect } from 'vitest';
import { Prisma } from '@prisma/client';
import { formatDatevDate, formatAmount, escapeField, formatTimestamp, datevBuSchluessel } from './datevExportService';

describe('datevExportService', () => {
  describe('formatDatevDate', () => {
    it('should format a date as DDMM with zero-padding', () => {
      // January 5 -> "0501"
      const date = new Date(2024, 0, 5); // Month is 0-indexed
      expect(formatDatevDate(date)).toBe('0501');
    });

    it('should format single-digit day with leading zero', () => {
      const date = new Date(2024, 2, 3); // March 3
      expect(formatDatevDate(date)).toBe('0303');
    });

    it('should format single-digit month with leading zero', () => {
      const date = new Date(2024, 0, 15); // January 15
      expect(formatDatevDate(date)).toBe('1501');
    });

    it('should format double-digit day and month correctly', () => {
      const date = new Date(2024, 11, 25); // December 25
      expect(formatDatevDate(date)).toBe('2512');
    });

    it('should handle month boundary: January = 01', () => {
      const date = new Date(2024, 0, 1);
      expect(formatDatevDate(date)).toBe('0101');
    });

    it('should handle month boundary: December = 12', () => {
      const date = new Date(2024, 11, 31);
      expect(formatDatevDate(date)).toBe('3112');
    });

    it('should handle February 29 (leap year)', () => {
      const date = new Date(2024, 1, 29); // February 29, 2024 is leap year
      expect(formatDatevDate(date)).toBe('2902');
    });

    it('should handle September (month 09, common edge case)', () => {
      const date = new Date(2024, 8, 9); // September 9
      expect(formatDatevDate(date)).toBe('0909');
    });
  });

  describe('formatAmount', () => {
    it('should format integer amount with comma separator', () => {
      const amount = new Prisma.Decimal(100);
      expect(formatAmount(amount)).toBe('100,00');
    });

    it('should format decimal amount with comma separator', () => {
      const amount = new Prisma.Decimal(99.99);
      expect(formatAmount(amount)).toBe('99,99');
    });

    it('should format amount with one decimal place to two', () => {
      const amount = new Prisma.Decimal(50.5);
      expect(formatAmount(amount)).toBe('50,50');
    });

    it('should format zero amount', () => {
      const amount = new Prisma.Decimal(0);
      expect(formatAmount(amount)).toBe('0,00');
    });

    it('should format small amount', () => {
      const amount = new Prisma.Decimal(0.01);
      expect(formatAmount(amount)).toBe('0,01');
    });

    it('should format large amount', () => {
      const amount = new Prisma.Decimal(999999.99);
      expect(formatAmount(amount)).toBe('999999,99');
    });

    it('should round to two decimal places', () => {
      const amount = new Prisma.Decimal('1.999');
      expect(formatAmount(amount)).toBe('2,00');
    });

    it('should format amount with three decimal places by rounding', () => {
      const amount = new Prisma.Decimal('1.234');
      expect(formatAmount(amount)).toBe('1,23');
    });
  });

  describe('escapeField', () => {
    it('should wrap simple string in double quotes', () => {
      expect(escapeField('Hello')).toBe('"Hello"');
    });

    it('should escape double quotes by doubling them', () => {
      expect(escapeField('He said "hello"')).toBe('"He said ""hello"""');
    });

    it('should wrap string containing semicolons', () => {
      // Semicolons are the DATEV delimiter, so they must be escaped
      expect(escapeField('foo;bar')).toBe('"foo;bar"');
    });

    it('should escape both quotes and semicolons', () => {
      expect(escapeField('a"b;c')).toBe('"a""b;c"');
    });

    it('should handle empty string', () => {
      expect(escapeField('')).toBe('""');
    });

    it('should wrap regular text without special chars in double quotes', () => {
      expect(escapeField('Buchung Schulmaterial')).toBe('"Buchung Schulmaterial"');
    });

    it('should handle string with only a double quote', () => {
      expect(escapeField('"')).toBe('""""');
    });

    it('should handle string with only a semicolon', () => {
      expect(escapeField(';')).toBe('";"');
    });
  });

  describe('formatTimestamp', () => {
    it('should return a string of length 17 (YYYYMMDDHHmmssSSS)', () => {
      const result = formatTimestamp();
      expect(result).toMatch(/^\d{17}$/);
    });

    it('should start with the current year', () => {
      const result = formatTimestamp();
      const currentYear = new Date().getFullYear().toString();
      expect(result.substring(0, 4)).toBe(currentYear);
    });
  });
});

describe('datevBuSchluessel (Storno als Generalumkehr)', () => {
  it('laesst normale Buchungen unveraendert', () => {
    expect(datevBuSchluessel(null, false)).toBe('');
    expect(datevBuSchluessel('9', false)).toBe('9');
  });

  it('setzt fuer Stornos ohne Steuerschluessel 20', () => {
    expect(datevBuSchluessel(null, true)).toBe('20');
    expect(datevBuSchluessel('', true)).toBe('20');
    expect(datevBuSchluessel('  ', true)).toBe('20');
  });

  it('setzt 2 vor einstellige Steuerschluessel', () => {
    expect(datevBuSchluessel('9', true)).toBe('29');
    expect(datevBuSchluessel('8', true)).toBe('28');
    expect(datevBuSchluessel('3', true)).toBe('23');
  });

  it('bildet zweistellige Schluessel laut DATEV-Tabelle ab', () => {
    expect(datevBuSchluessel('10', true)).toBe('60');
    expect(datevBuSchluessel('19', true)).toBe('69');
    expect(datevBuSchluessel('40', true)).toBe('80');
    expect(datevBuSchluessel('44', true)).toBe('48');
    expect(datevBuSchluessel('46', true)).toBe('86');
    expect(datevBuSchluessel('47', true)).toBe('87');
    expect(datevBuSchluessel('49', true)).toBe('89');
    expect(datevBuSchluessel('50', true)).toBe('70');
    expect(datevBuSchluessel('59', true)).toBe('79');
    expect(datevBuSchluessel('91', true)).toBe('31');
    expect(datevBuSchluessel('95', true)).toBe('35');
    expect(datevBuSchluessel('90', true)).toBe('30');
    expect(datevBuSchluessel('99', true)).toBe('39');
  });

  it('ignoriert fuehrende Nullen', () => {
    expect(datevBuSchluessel('09', true)).toBe('29');
    expect(datevBuSchluessel('0', true)).toBe('20');
    expect(datevBuSchluessel('00', true)).toBe('20');
    expect(datevBuSchluessel('091', true)).toBe('31');
  });

  it('laesst Schluessel ohne Generalumkehr stehen statt den Export abzubrechen', () => {
    expect(datevBuSchluessel('14', true)).toBe('14');
    expect(datevBuSchluessel('16', true)).toBe('16');
    expect(datevBuSchluessel('48', true)).toBe('48');
    expect(datevBuSchluessel('29', true)).toBe('29');
    expect(datevBuSchluessel('abc', true)).toBe('abc');
  });
});
