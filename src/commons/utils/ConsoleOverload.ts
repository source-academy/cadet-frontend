import { formatValue } from './formatValue';

type DisplayBufferCallback = (log: string) => void;

type ConsoleOverloadMethod<T extends unknown[]> = (
  bufferCallback: DisplayBufferCallback,
) => (...args: T) => void;

// TODO add other overloads
// - e.g. "warn"/"debug"/"time"/"timeEnd"
interface ConsoleOverload {
  log: ConsoleOverloadMethod<unknown[]>;
}

export const consoleOverloads: ConsoleOverload = {
  log:
    (bufferCallback: DisplayBufferCallback) =>
    (...args: unknown[]) => {
      bufferCallback(args.map(log => (typeof log === 'string' ? log : formatValue(log))).join(' '));
    },
};
