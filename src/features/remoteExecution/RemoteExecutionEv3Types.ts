import MotorL from 'src/assets/motorL.svg';
import MotorM from 'src/assets/motorM.svg';
import SensorColor from 'src/assets/sColor.svg';
import SensorGyro from 'src/assets/sGyro.svg';
import SensorTouch from 'src/assets/sTouch.svg';
import SensorUltrasonic from 'src/assets/sUltrasonic.svg';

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

export function parseEv3SensorData(
  type: string,
  mode: string,
  rawValue: string,
): Ev3SensorData | undefined {
  const value = parseInt(rawValue);
  if (!Number.isFinite(value)) {
    return undefined;
  }
  switch (type) {
    case Ev3SensorTypes.COLOR_SENSOR:
      if (
        mode === Ev3ColorSensorModes.AMBIENT_LIGHT ||
        mode === Ev3ColorSensorModes.REFLECTED_LIGHT ||
        mode === Ev3ColorSensorModes.COLOR
      ) {
        return { type, mode, value };
      }
      return undefined;
    case Ev3SensorTypes.GYRO_SENSOR:
      if (mode === Ev3GyroSensorModes.ANGLE || mode === Ev3GyroSensorModes.RATE) {
        return { type, mode, value };
      }
      return undefined;
    case Ev3SensorTypes.TOUCH_SENSOR:
      return mode === Ev3TouchSensorModes.TOUCH ? { type, mode, value: value !== 0 } : undefined;
    case Ev3SensorTypes.ULTRASONIC_SENSOR:
      return mode === Ev3UltrasonicSensorModes.DISTANCE_CM ? { type, mode, value } : undefined;
    default:
      return undefined;
  }
}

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
