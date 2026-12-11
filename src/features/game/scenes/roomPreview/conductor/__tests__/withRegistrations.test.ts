import { describe, expect, it } from 'vitest';

import { withRegistrations } from '../withRegistrations';

const registrationsOf = (code: string) =>
  withRegistrations(code)
    .split('\n')
    .filter(line => line.startsWith('register_room_script('));

describe(withRegistrations, () => {
  it('registers the functions that the program declares, and imports what it needs', () => {
    const source = 'function preload() {}\nfunction create() {}\n';
    const code = withRegistrations(source);

    expect(code.startsWith(source)).toBe(true);
    expect(code).toContain("import { register_room_script } from 'game';");
    expect(registrationsOf(source)).toEqual([
      "register_room_script('preload', preload);",
      "register_room_script('create', create);",
    ]);
  });

  it('registers functions that are declared as constants', () => {
    expect(registrationsOf('const update = () => 1;\nlet create = x => x;')).toEqual([
      "register_room_script('create', create);",
      "register_room_script('update', update);",
    ]);
  });

  it('does not register a name that is only in a comment, in a string or nested', () => {
    const code = [
      '// function preload() {}',
      'const text = "function create() {}";',
      'function other() { function update() {} }',
    ].join('\n');

    expect(registrationsOf(code)).toEqual([]);
  });

  it('leaves a program that cannot be parsed as it is, so that its syntax error is reported', () => {
    expect(withRegistrations('function preload( {')).toBe('function preload( {');
  });
});
