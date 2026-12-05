import MotorL from 'src/assets/motorL.svg';
import MotorM from 'src/assets/motorM.svg';
import SensorColor from 'src/assets/sColor.svg';
import SensorGyro from 'src/assets/sGyro.svg';
import SensorTouch from 'src/assets/sTouch.svg';
import SensorUltrasonic from 'src/assets/sUltrasonic.svg';
import { z } from 'zod';

export enum Ev3MotorTypes {
  LARGE = 'lego-ev3-l-motor',
  MEDIUM = 'lego-ev3-m-motor',
}

export type Ev3MotorData = {
  type: Ev3MotorTypes;
  position: number;
  speed: number;
};

enum Ev3TouchSensorModes {
  TOUCH = 'TOUCH',
}

type Ev3TouchSensorData = {
  type: Ev3SensorTypes.TOUCH_SENSOR;
  mode: Ev3TouchSensorModes.TOUCH;
  value: boolean;
};

enum Ev3GyroSensorModes {
  ANGLE = 'GYRO-ANG',
  RATE = 'GYRO-RATE',
}

type Ev3GyroSensorAngleData = {
  mode: Ev3GyroSensorModes.ANGLE;
  value: number;
};

type Ev3GyroSensorRateData = {
  mode: Ev3GyroSensorModes.RATE;
  value: number;
};

type Ev3GyroSensorData = (Ev3GyroSensorAngleData | Ev3GyroSensorRateData) & {
  type: Ev3SensorTypes.GYRO_SENSOR;
};

enum Ev3ColorSensorColorValues {
  NONE,
  BLACK,
  BLUE,
  GREEN,
  YELLOW,
  RED,
  WHITE,
  BROWN,
}

export const ev3ColorSensorColorValueToLabelMap = Object.freeze({
  [Ev3ColorSensorColorValues.NONE]: 'None',
  [Ev3ColorSensorColorValues.BLACK]: 'Black',
  [Ev3ColorSensorColorValues.BLUE]: 'Blue',
  [Ev3ColorSensorColorValues.GREEN]: 'Green',
  [Ev3ColorSensorColorValues.YELLOW]: 'Yellow',
  [Ev3ColorSensorColorValues.RED]: 'Red',
  [Ev3ColorSensorColorValues.WHITE]: 'White',
  [Ev3ColorSensorColorValues.BROWN]: 'Brown',
});

enum Ev3ColorSensorModes {
  COLOR = 'COL-COLOR',
  REFLECTED_LIGHT = 'COL-REFLECT',
  AMBIENT_LIGHT = 'COL-AMBIENT',
}

type Ev3ColorSensorColorData = {
  type: Ev3SensorTypes.COLOR_SENSOR;
  mode: Ev3ColorSensorModes.COLOR;
  value: Ev3ColorSensorColorValues;
};

type Ev3ColorSensorAmbientLightIntensityData = {
  type: Ev3SensorTypes.COLOR_SENSOR;
  mode: Ev3ColorSensorModes.AMBIENT_LIGHT;
  value: number;
};

type Ev3ColorSensorReflectedLightIntensityData = {
  type: Ev3SensorTypes.COLOR_SENSOR;
  mode: Ev3ColorSensorModes.REFLECTED_LIGHT;
  value: number;
};

type Ev3ColorSensorData =
  | Ev3ColorSensorColorData
  | Ev3ColorSensorAmbientLightIntensityData
  | Ev3ColorSensorReflectedLightIntensityData;

enum Ev3UltrasonicSensorModes {
  DISTANCE_CM = 'US-DIST-CM',
}

type Ev3UltrasonicSensorData = {
  type: Ev3SensorTypes.ULTRASONIC_SENSOR;
  mode: Ev3UltrasonicSensorModes.DISTANCE_CM;
  value: number;
};

export enum Ev3SensorTypes {
  COLOR_SENSOR = 'lego-ev3-color',
  GYRO_SENSOR = 'lego-ev3-gyro',
  TOUCH_SENSOR = 'lego-ev3-touch',
  ULTRASONIC_SENSOR = 'lego-ev3-us',
}

export type Ev3SensorData =
  | Ev3ColorSensorData
  | Ev3TouchSensorData
  | Ev3UltrasonicSensorData
  | Ev3GyroSensorData;

type EV3SensorModeToValueTransformer = {
  [Ev3ColorSensorModes.AMBIENT_LIGHT]: (
    value: Ev3ColorSensorAmbientLightIntensityData['value'],
  ) => string;
  [Ev3ColorSensorModes.COLOR]: (value: Ev3ColorSensorColorData['value']) => string;
  [Ev3ColorSensorModes.REFLECTED_LIGHT]: (
    value: Ev3ColorSensorReflectedLightIntensityData['value'],
  ) => string;
  [Ev3GyroSensorModes.ANGLE]: (value: Ev3GyroSensorAngleData['value']) => string;
  [Ev3GyroSensorModes.RATE]: (value: Ev3GyroSensorRateData['value']) => string;
  [Ev3TouchSensorModes.TOUCH]: (value: Ev3TouchSensorData['value']) => string;
  [Ev3UltrasonicSensorModes.DISTANCE_CM]: (value: Ev3UltrasonicSensorData['value']) => string;
};

export const ev3SensorModeToValueTransformerMap: {
  [key in Ev3SensorData['mode']]: EV3SensorModeToValueTransformer[key];
} = Object.freeze({
  [Ev3ColorSensorModes.AMBIENT_LIGHT]: value => `Ambient Light: ${value}`,
  [Ev3ColorSensorModes.COLOR]: value => `Color: ${ev3ColorSensorColorValueToLabelMap[value]}`,
  [Ev3ColorSensorModes.REFLECTED_LIGHT]: value => `Reflected Light: ${value}`,
  [Ev3GyroSensorModes.ANGLE]: value => `Angle: ${value}°`,
  [Ev3GyroSensorModes.RATE]: value => `Rate: ${value}°/s`,
  [Ev3TouchSensorModes.TOUCH]: value => `Touch: ${value ? 'Yes' : 'No'}`,
  [Ev3UltrasonicSensorModes.DISTANCE_CM]: value => `Dist: ${value / 10}cm`,
});

const IntegerReadingSchema = z
  .string()
  .regex(/^[+-]?\d+$/)
  .transform(Number)
  .pipe(z.number().int());

export const Ev3SensorSchema = z.union([
  z.object({
    type: z.literal(Ev3SensorTypes.COLOR_SENSOR),
    mode: z.literal(Ev3ColorSensorModes.COLOR),
    value: z.enum(Ev3ColorSensorColorValues),
  }),
  z.object({
    type: z.literal(Ev3SensorTypes.COLOR_SENSOR),
    mode: z.enum([Ev3ColorSensorModes.AMBIENT_LIGHT, Ev3ColorSensorModes.REFLECTED_LIGHT]),
    value: z.number().int().min(0).max(100),
  }),
  z.object({
    type: z.literal(Ev3SensorTypes.GYRO_SENSOR),
    mode: z.enum(Ev3GyroSensorModes),
    value: z.number().int(),
  }),
  z.object({
    type: z.literal(Ev3SensorTypes.TOUCH_SENSOR),
    mode: z.literal(Ev3TouchSensorModes.TOUCH),
    value: z.boolean(),
  }),
  z.object({
    type: z.literal(Ev3SensorTypes.ULTRASONIC_SENSOR),
    mode: z.literal(Ev3UltrasonicSensorModes.DISTANCE_CM),
    value: z.number().int().nonnegative(),
  }),
]) satisfies z.ZodType<Ev3SensorData>;

const SensorReadingSchema = z
  .object({ type: z.string(), mode: z.string(), value: IntegerReadingSchema })
  .transform((reading, ctx) => {
    if (reading.type === Ev3SensorTypes.TOUCH_SENSOR) {
      if (reading.value !== 0 && reading.value !== 1) {
        ctx.addIssue({ code: 'custom', message: 'Touch reading must be 0 or 1' });
        return z.NEVER;
      }
      return { ...reading, value: reading.value === 1 };
    }
    return reading;
  })
  .pipe(Ev3SensorSchema);

export function parseEv3SensorData(
  type: unknown,
  mode: unknown,
  rawValue: unknown,
): Ev3SensorData | undefined {
  const result = SensorReadingSchema.safeParse({ type, mode, value: rawValue });
  return result.success ? result.data : undefined;
}

export const Ev3MotorSchema = z.object({
  type: z.enum(Ev3MotorTypes),
  position: z.number().int(),
  speed: z.number().int(),
});
const motorPorts = { A: 'portA', B: 'portB', C: 'portC', D: 'portD' } as const;
const sensorPorts = { '1': 'port1', '2': 'port2', '3': 'port3', '4': 'port4' } as const;

export const Ev3MonitorPacketSchema = z.union([
  z
    .tuple([
      z.string().regex(/^[^:]+:[^:]*[ABCD]$/),
      z.enum(Ev3MotorTypes),
      IntegerReadingSchema,
      IntegerReadingSchema,
    ])
    .transform(([address, type, position, speed]) => ({
      key: motorPorts[z.enum(['A', 'B', 'C', 'D']).parse(address.slice(-1))],
      peripheralData: Ev3MotorSchema.parse({ type, position, speed }),
    })),
  z
    .tuple([z.string().regex(/^[^:]+:[^:]*[1-4]$/), z.string(), z.string(), z.string()])
    .transform(([address, type, mode, value]) => ({ address, reading: { type, mode, value } }))
    .pipe(z.object({ address: z.string(), reading: SensorReadingSchema }))
    .transform(({ address, reading }) => ({
      key: sensorPorts[z.enum(['1', '2', '3', '4']).parse(address.slice(-1))],
      peripheralData: reading,
    })),
]);

export function formatEv3SensorValue(sensor: Ev3SensorData): string {
  switch (sensor.mode) {
    case Ev3ColorSensorModes.AMBIENT_LIGHT:
      return ev3SensorModeToValueTransformerMap[sensor.mode](sensor.value);
    case Ev3ColorSensorModes.COLOR:
      return ev3SensorModeToValueTransformerMap[sensor.mode](sensor.value);
    case Ev3ColorSensorModes.REFLECTED_LIGHT:
      return ev3SensorModeToValueTransformerMap[sensor.mode](sensor.value);
    case Ev3GyroSensorModes.ANGLE:
      return ev3SensorModeToValueTransformerMap[sensor.mode](sensor.value);
    case Ev3GyroSensorModes.RATE:
      return ev3SensorModeToValueTransformerMap[sensor.mode](sensor.value);
    case Ev3TouchSensorModes.TOUCH:
      return ev3SensorModeToValueTransformerMap[sensor.mode](sensor.value);
    case Ev3UltrasonicSensorModes.DISTANCE_CM:
      return ev3SensorModeToValueTransformerMap[sensor.mode](sensor.value);
  }
}

type DateNumber = number;

export type WithLastUpdated<T extends object> = T & { lastUpdated: DateNumber };

export type Ev3DevicePeripherals = Partial<{
  portA: WithLastUpdated<Ev3MotorData>;
  portB: WithLastUpdated<Ev3MotorData>;
  portC: WithLastUpdated<Ev3MotorData>;
  portD: WithLastUpdated<Ev3MotorData>;
  port1: WithLastUpdated<Ev3SensorData>;
  port2: WithLastUpdated<Ev3SensorData>;
  port3: WithLastUpdated<Ev3SensorData>;
  port4: WithLastUpdated<Ev3SensorData>;
}>;

export const ev3PeripheralToComponentMap: {
  [key in Ev3SensorTypes]: string;
} & {
  [key in Ev3MotorTypes]: string;
} = Object.freeze({
  [Ev3SensorTypes.COLOR_SENSOR]: SensorColor,
  [Ev3SensorTypes.GYRO_SENSOR]: SensorGyro,
  [Ev3SensorTypes.TOUCH_SENSOR]: SensorTouch,
  [Ev3SensorTypes.ULTRASONIC_SENSOR]: SensorUltrasonic,
  [Ev3MotorTypes.LARGE]: MotorL,
  [Ev3MotorTypes.MEDIUM]: MotorM,
});
