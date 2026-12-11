import { parse, type Program } from 'acorn';

import type { RoomScriptName } from './protocol';

/** An alias that a student's own binding is unlikely to clash with. */
const REGISTER = '__register_room_script__';

const ROOM_SCRIPT_NAMES: RoomScriptName[] = ['preload', 'create', 'update'];

/** The names the program declares at its top level, or undefined when it cannot be parsed. */
function topLevelNames(code: string): Set<string> | undefined {
  let program: Program;
  try {
    program = parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
  } catch {
    return undefined;
  }
  const names = new Set<string>();
  for (const node of program.body) {
    if (node.type === 'FunctionDeclaration') {
      names.add(node.id.name);
    } else if (node.type === 'VariableDeclaration') {
      for (const declaration of node.declarations) {
        if (declaration.id.type === 'Identifier') {
          names.add(declaration.id.name);
        }
      }
    }
  }
  return names;
}

/**
 * A program with imports runs in a scope of its own, so later chunks cannot see its functions.
 * The program therefore registers the ones it declares with the `game` module, which calls them
 * when the host asks. A program that cannot be parsed is left alone, so that the evaluator
 * reports its syntax error with the right position.
 */
export function withRegistrations(studentCode: string): string {
  const declared = topLevelNames(studentCode);
  if (declared === undefined) {
    return studentCode;
  }
  const registrations = ROOM_SCRIPT_NAMES.filter(name => declared.has(name)).map(
    name => `${REGISTER}('${name}', ${name});`,
  );
  return [
    `${studentCode}\n`,
    `import { register_room_script as ${REGISTER} } from 'game';`,
    ...registrations,
  ].join('\n');
}
