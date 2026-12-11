import { parse } from 'acorn';
import { describe, expect, it } from 'vitest';

import { withRegistrations } from '../withRegistrations';

const registrationsOf = (code: string) =>
  withRegistrations(code)
    .split('\n')
    .filter(line => line.startsWith('__register_room_script__('));

describe(withRegistrations, () => {
  it('registers the functions that the program declares, and imports what it needs', () => {
    const source = 'function preload() {}\nfunction create() {}\n';
    const code = withRegistrations(source);

    expect(code.startsWith(source)).toBe(true);
    expect(code).toContain(
      "import { register_room_script as __register_room_script__ } from 'game';",
    );
    expect(registrationsOf(source)).toEqual([
      "__register_room_script__('preload', preload);",
      "__register_room_script__('create', create);",
    ]);
  });

  it('registers functions that are declared as constants', () => {
    expect(registrationsOf('const update = () => 1;\nlet create = x => x;')).toEqual([
      "__register_room_script__('create', create);",
      "__register_room_script__('update', update);",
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

  it('does not clash with a student binding that is named like the module function', () => {
    const code = withRegistrations('const register_room_script = 1;\nfunction create() {}');

    expect(code).toContain('__register_room_script__');
    expect(() => parse(code, { ecmaVersion: 'latest', sourceType: 'module' })).not.toThrow();
  });

  it('leaves a program that cannot be parsed as it is, so that its syntax error is reported', () => {
    expect(withRegistrations('function preload( {')).toBe('function preload( {');
  });
});
