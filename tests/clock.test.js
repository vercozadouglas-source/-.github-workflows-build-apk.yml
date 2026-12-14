// 11.1d: sem relógio na tela; o tempo aparece como dia + período.
import test from 'node:test';
import assert from 'node:assert/strict';
import { periodOf, formatDayPeriod, formatClock } from '../src/core/clock.js';

test('período do dia pelas horas', () => {
  assert.equal(periodOf(0), 'de madrugada');
  assert.equal(periodOf(4 * 60 + 59), 'de madrugada');
  assert.equal(periodOf(5 * 60), 'de manhã');
  assert.equal(periodOf(11 * 60 + 59), 'de manhã');
  assert.equal(periodOf(12 * 60), 'à tarde');
  assert.equal(periodOf(17 * 60 + 59), 'à tarde');
  assert.equal(periodOf(18 * 60), 'à noite');
  assert.equal(periodOf(23 * 60 + 59), 'à noite');
  assert.equal(periodOf(1440 + 3 * 60), 'de madrugada', 'vale em qualquer dia');
});

test('resumo sem hora exata', () => {
  assert.equal(formatDayPeriod(7 * 60), 'Dia 1, de manhã');
  assert.equal(formatDayPeriod(1440 + 14 * 60 + 30), 'Dia 2, à tarde');
  assert.doesNotMatch(formatDayPeriod(1440 + 14 * 60 + 30), /\d\d:\d\d/);
  assert.equal(formatClock(1440 + 6 * 60 + 10), 'Dia 2 · 06:10', 'formato de depuração mantido');
});
