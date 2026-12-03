import { expect, it } from 'vitest';
import { formatSchedule } from '../../src/modules/schedule/format.js';
import type { Lesson } from '../../src/modules/schedule/model.js';

const lesson: Lesson = {
  groupCode: 'G-01', date: '2026-12-03', number: 3, subject: 'Информатика',
  startTime: { known: true, value: '10:00' }, endTime: { known: true, value: '11:00' },
  teacher: { known: true, value: 'Иванова И.И.' },
  address: { known: true, value: 'Корпус 1' }, room: { known: true, value: '20, Информационные технологии' },
  subgroup: { known: false }, note: { known: true, value: null }, source: { format: 'xlsx', location: 'test' },
};

it('shows_compact_lessons_and_shared_address_once_without_empty_fields', () => {
  const text = formatSchedule({ status: 'loaded', lessons: [lesson, { ...lesson, number: 4, startTime: { known: true, value: '11:05' } }] });
  expect(text).toContain('3 пара');
  expect(text).toContain('10:00–11:00');
  expect(text).toContain('Иванова И.И.');
  expect(text).toContain('каб 20');
  expect(text.match(/Корпус 1/g)).toHaveLength(1);
  expect(text).not.toContain('не указано');
  expect(text).not.toContain('Преподаватель:');
});

it('shows_distinct_addresses_next_to_the_relevant_lessons', () => {
  const text = formatSchedule({ status: 'loaded', lessons: [lesson, { ...lesson, number: 4, address: { known: true, value: 'Корпус 2' } }] });
  expect(text).toContain('Корпус 1');
  expect(text).toContain('Корпус 2');
});

it('removes_a_duplicated_room_name_without_hiding_distinct_room_details', () => {
  const text = formatSchedule({ status: 'loaded', lessons: [{ ...lesson, room: { known: true, value: 'Демонстрационный зал, Демонстрационный зал' } }] });
  expect(text.match(/Демонстрационный зал/g)).toHaveLength(1);
  expect(text).not.toContain('2026 г.');
});
