import { expect, test } from 'vitest';

import {
  Ev3MonitorPacketSchema,
  Ev3MotorTypes,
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

test.each([
  [Ev3SensorTypes.TOUCH_SENSOR, 'TOUCH', '2'],
  [Ev3SensorTypes.COLOR_SENSOR, 'COL-COLOR', '8'],
  [Ev3SensorTypes.COLOR_SENSOR, 'COL-REFLECT', '101'],
  [Ev3SensorTypes.GYRO_SENSOR, 'GYRO-ANG', '12junk'],
  [Ev3SensorTypes.GYRO_SENSOR, 'GYRO-ANG', ''],
  [Ev3SensorTypes.ULTRASONIC_SENSOR, 'US-DIST-CM', '-1'],
])('rejects out-of-domain reading %s %s %s', (type, mode, value) => {
  expect(parseEv3SensorData(type, mode, value)).toBeUndefined();
});

test('validates monitor packet shape, motor readings and peripheral ports', () => {
  expect(
    Ev3MonitorPacketSchema.parse(['ev3-ports:outA', Ev3MotorTypes.LARGE, '-12', '30']),
  ).toEqual({
    key: 'portA',
    peripheralData: { type: Ev3MotorTypes.LARGE, position: -12, speed: 30 },
  });
  expect(
    Ev3MonitorPacketSchema.parse(['ev3-ports:in1', Ev3SensorTypes.TOUCH_SENSOR, 'TOUCH', '1']),
  ).toEqual({
    key: 'port1',
    peripheralData: { type: Ev3SensorTypes.TOUCH_SENSOR, mode: 'TOUCH', value: true },
  });
  for (const packet of [
    null,
    {},
    [],
    ['no port', Ev3MotorTypes.LARGE, '1', '2'],
    ['ev3-ports:outE', Ev3MotorTypes.LARGE, '1', '2'],
    ['ev3-ports:in1', Ev3MotorTypes.LARGE, '1', '2'],
    ['ev3-ports:outA', Ev3MotorTypes.LARGE, '12junk', '2'],
  ]) {
    expect(Ev3MonitorPacketSchema.safeParse(packet).success).toBe(false);
  }
});
