import { afterAll, expect, test, vi } from 'vitest';

import Parser from './Parser';

// Parsing uses bitmap alignment constants, but does not need a Phaser renderer.
vi.hoisted(() => {
  vi.stubGlobal('Phaser', { GameObjects: { BitmapText: { ALIGN_CENTER: 1 } } });
});
afterAll(() => vi.unstubAllGlobals());

test('checkpoint parsing and continuation share the same validation context and action IDs', () => {
  Parser.parse(
    'locations\n    room, room.png, Test room\nstartingLoc: room\ngameStartActions\n    delay(1)',
  );
  const checkpoint = Parser.checkpoint;
  expect(checkpoint.startingLoc).toBe('room');
  expect(checkpoint.map.getLocations().has('room')).toBe(true);
  expect(Parser.generateActionId()).toBe('action#2');
  Parser.parse('gameStartActions\n    delay(2)', true);
  expect(Parser.checkpoint).toBe(checkpoint);
  expect(Parser.generateActionId()).toBe('action#4');
});

test('a fresh parse resets the context and validates references against the new checkpoint', () => {
  Parser.parse('locations\n    room, room.png, Test room\nstartingLoc: room');
  expect(() => Parser.parse('startingLoc: room')).toThrow();
  expect(Parser.checkpoint.map.getLocations().size).toBe(0);
  expect(Parser.generateActionId()).toBe('action#1');
});
