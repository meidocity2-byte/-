import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DESIGN_EXTRAS,
  INVOICE_FONT_OPTIONS,
  INVOICE_TEMPLATE_META,
  clampNum,
  resolveDesignExtras,
  resolveDesignFromConfig,
} from './design';
import type { InvoiceFontFamily, InvoiceTemplateId, LogoShape } from '../types';

test('template catalog exposes 12 unique templates across categories', () => {
  assert.equal(INVOICE_TEMPLATE_META.length, 12);
  const ids = new Set(INVOICE_TEMPLATE_META.map((t) => t.id));
  assert.equal(ids.size, 12);
  assert.ok(ids.has('royal-gold'));
  assert.ok(ids.has('crimson-prestige'));
  assert.ok(ids.has('teal-horizon'));
  assert.ok(ids.has('bronze-atelier'));
  assert.ok(ids.has('indigo-minimal'));
  assert.ok(ids.has('forest-heritage'));
  assert.ok(ids.has('pearl-executive'));
});

test('font catalog exposes 14 unique Arabic fonts', () => {
  assert.equal(INVOICE_FONT_OPTIONS.length, 14);
  const values = new Set(INVOICE_FONT_OPTIONS.map((f) => f.value));
  assert.equal(values.size, 14);
  assert.ok(values.has('Cairo'));
  assert.ok(values.has('Readex Pro'));
  assert.ok(values.has('Alexandria'));
  assert.ok(values.has('El Messiri'));
  assert.ok(values.has('Noto Kufi Arabic'));
  assert.ok(values.has('Lateef'));
});

test('clampNum bounds values and falls back on non-finite input', () => {
  assert.equal(clampNum(5, 0, 10, 3), 5);
  assert.equal(clampNum(-4, 0, 10, 3), 0);
  assert.equal(clampNum(25, 0, 10, 3), 10);
  assert.equal(clampNum('not-a-number', 0, 10, 3), 3);
  assert.equal(clampNum(Number.NaN, 0, 10, 3), 3);
  assert.equal(clampNum(Number.POSITIVE_INFINITY, 0, 10, 3), 3);
});

test('resolveDesignExtras returns defaults for undefined or null input', () => {
  assert.deepEqual(resolveDesignExtras(undefined), DEFAULT_DESIGN_EXTRAS);
  assert.deepEqual(resolveDesignExtras(null), DEFAULT_DESIGN_EXTRAS);
});

test('resolveDesignExtras clamps numeric controls and rejects invalid enums', () => {
  const resolved = resolveDesignExtras({
    logoVisible: false,
    logoBgMode: 'invalid' as unknown as 'white',
    logoPosition: 'center',
    logoBorderWidth: 10,
    logoPadding: -5,
    watermarkOpacity: 99,
    headerBgMode: 'gradient',
    headerDividerStyle: 'double',
    headerPadY: 120,
    showHeaderTaxInfo: false,
    rowPadY: 1,
    rowZebra: 'nope' as unknown as 'tinted',
    rowDividerStyle: 'dashed',
    rowBorderWidth: 9,
    rowFontWeight: 'semibold',
  });

  assert.equal(resolved.logoVisible, false);
  assert.equal(resolved.logoBgMode, DEFAULT_DESIGN_EXTRAS.logoBgMode);
  assert.equal(resolved.logoPosition, 'center');
  assert.equal(resolved.logoBorderWidth, 4);
  assert.equal(resolved.logoPadding, 0);
  assert.equal(resolved.watermarkOpacity, 20);
  assert.equal(resolved.headerBgMode, 'gradient');
  assert.equal(resolved.headerDividerStyle, 'double');
  assert.equal(resolved.headerPadY, 56);
  assert.equal(resolved.showHeaderTaxInfo, false);
  assert.equal(resolved.rowPadY, 4);
  assert.equal(resolved.rowZebra, DEFAULT_DESIGN_EXTRAS.rowZebra);
  assert.equal(resolved.rowDividerStyle, 'dashed');
  assert.equal(resolved.rowBorderWidth, 2);
  assert.equal(resolved.rowFontWeight, 'semibold');
});

test('resolveDesignFromConfig handles new templates, fonts, logoShape none, and logoSize bounds', () => {
  const custom = resolveDesignFromConfig({
    invoiceTemplate: 'crimson-prestige',
    invoiceFont: 'Alexandria',
    logoShape: 'none',
    logoSize: 180,
    headerLayout: 'card',
    tableStyle: 'cards',
  });

  assert.equal(custom.invoiceTemplate, 'crimson-prestige');
  assert.equal(custom.invoiceFont, 'Alexandria');
  assert.equal(custom.logoShape, 'none');
  assert.equal(custom.logoSize, 140);
  assert.equal(custom.headerLayout, 'card');
  assert.equal(custom.tableStyle, 'cards');
  assert.deepEqual(custom.designExtras, DEFAULT_DESIGN_EXTRAS);

  const fallback = resolveDesignFromConfig({
    invoiceTemplate: 'non-existent' as unknown as InvoiceTemplateId,
    invoiceFont: 'Unknown Font' as unknown as InvoiceFontFamily,
    logoShape: 'diamond' as unknown as LogoShape,
    logoSize: 12,
  });

  assert.equal(fallback.invoiceTemplate, 'royal-gold');
  assert.equal(fallback.invoiceFont, 'Cairo');
  assert.equal(fallback.logoShape, 'rounded');
  assert.equal(fallback.logoSize, 36);
});
