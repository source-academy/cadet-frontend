import { expect, test } from 'vitest';

import {
  Ev3SensorTypes,
  formatEv3SensorValue,
  parseEv3SensorData,
} from './RemoteExecutionEv3Types';

test.each([
  [Ev3SensorTypes.TOUCH_SENSOR, 'TOUCH', '0', 'Touch: No'],
  [Ev3SensorTypes.TOUCH_SENSOR, 'TOUCH', '1', 'Touch: Yes'],
  [Ev3SensorTypes.GYRO_SENSOR, 'GYRO-ANG', '90', 'Angle: 90°'],
  [Ev3SensorTypes.GYRO_SENSOR, 'GYRO-RATE', '12', 'Rate: 12°/s'],
  [Ev3SensorTypes.COLOR_SENSOR, 'COL-COLOR', '1', 'Color: Black'],
  [Ev3SensorTypes.COLOR_SENSOR, 'COL-AMBIENT', '8', 'Ambient Light: 8'],
  [Ev3SensorTypes.COLOR_SENSOR, 'COL-REFLECT', '20', 'Reflected Light: 20'],
  [Ev3SensorTypes.ULTRASONIC_SENSOR, 'US-DIST-CM', '45', 'Dist: 4.5cm'],
])('decodes and formats %s in %s mode', (type, mode, value, expected) => {
  const sensor = parseEv3SensorData(type, mode, value);
  expect(sensor).toBeDefined();
  expect(formatEv3SensorValue(sensor!)).toBe(expected);
});

test('rejects mismatched modes and invalid readings at the message boundary', () => {
  expect(parseEv3SensorData(Ev3SensorTypes.TOUCH_SENSOR, 'COL-COLOR', '1')).toBeUndefined();
  expect(parseEv3SensorData(Ev3SensorTypes.GYRO_SENSOR, 'GYRO-ANG', 'invalid')).toBeUndefined();
  expect(parseEv3SensorData('unsupported', 'TOUCH', '1')).toBeUndefined();
});
