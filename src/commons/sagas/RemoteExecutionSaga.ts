import { SlingClient } from '@sourceacademy/sling-client';
import { pickBy } from 'lodash-es';
import { call, put, race, select, take } from 'redux-saga/effects';
import { store } from 'src/commons/application/store';
import RemoteExecutionActions from 'src/features/remoteExecution/RemoteExecutionActions';
import {
  type Ev3DevicePeripherals,
  type Ev3MotorData,
  Ev3MotorTypes,
  type Ev3SensorData,
  type Ev3SensorTypes,
} from 'src/features/remoteExecution/RemoteExecutionEv3Types';
import {
  type Device,
  type DeviceSession,
  type WebSocketEndpointInformation,
} from 'src/features/remoteExecution/RemoteExecutionTypes';

import InterpreterActions from '../application/actions/InterpreterActions';
import type { OverallState } from '../application/ApplicationTypes';
import { errorFromException } from '../errors/InterpreterError';
import { combineSagaHandlers } from '../redux/utils';
import { actions } from '../utils/ActionsHelper';
import { fetchDevices, getDeviceWSEndpoint } from './RequestsSaga';

const dummyLocation = {
  start: { line: 0, column: 0 },
  end: { line: 0, column: 0 },
};

const RemoteExecutionSaga = combineSagaHandlers({
  [RemoteExecutionActions.remoteExecFetchDevices.type]: {
    takeLatest: function* () {
      const [tokens, session]: [any, DeviceSession | undefined] = yield select(
        (state: OverallState) => [
          {
            accessToken: state.session.accessToken,
            refreshToken: state.session.refreshToken,
          },
          state.session.remoteExecutionSession,
        ],
      );
      const devices: Device[] = yield call(fetchDevices, tokens);

      yield put(actions.remoteExecUpdateDevices(devices));

      if (!session) {
        return;
      }
      const updatedDevice = devices.find(({ id }) => id === session.device.id);
      if (updatedDevice) {
        yield put(
          actions.remoteExecUpdateSession({
            ...session,
            device: updatedDevice,
          }),
        );
      }
    },
  },
  [RemoteExecutionActions.remoteExecConnect.type]: function* (action): any {
    const [tokens, session]: [any, DeviceSession | undefined] = yield select(
      (state: OverallState) => [
        {
          accessToken: state.session.accessToken,
          refreshToken: state.session.refreshToken,
        },
        state.session.remoteExecutionSession,
      ],
    );
    const { device, workspace } = action.payload;
    yield put(
      actions.remoteExecUpdateSession({
        device,
        workspace,
        connection: { status: 'CONNECTING' },
      }),
    );
    const endpoint: WebSocketEndpointInformation | null = yield call(
      getDeviceWSEndpoint,
      device,
      tokens,
    );
    if (!endpoint) {
      yield put(
        actions.remoteExecUpdateSession({
          ...action.payload,
          connection: { status: 'FAILED', error: 'Could not retrieve MQTT endpoint' },
        }),
      );
      return;
    }

    const oldClient = session?.connection.client;
    if (oldClient) {
      try {
        oldClient.disconnect();
      } catch {
        // A client that has already disconnected still needs its worker torn down below.
      }
      // Belt-and-braces alongside the remoteExecDisconnect handler's own dispatch of this: a
      // reconnect (picking a device again, or the automatic retry below) replaces `oldClient`
      // without ever going through remoteExecDisconnect, so without this the EV3 Conductor's Worker
      // built against `oldClient` would otherwise sit unused until a later Run happens to notice its
      // client went stale (RemoteExecutionConductorSaga.ts's activeConductorClient check) instead of
      // being torn down immediately when we already know `oldClient` is on its way out.
      yield put(actions.remoteExecConductorDisconnect());
    }
    const client: SlingClient = new SlingClient({
      clientId: `${endpoint.clientNamePrefix}${generateClientNonce()}`,
      deviceId: endpoint.thingName,
      websocketEndpoint: endpoint.endpoint,
    });
    client.on('statusChange', isRunning => {
      store.dispatch(
        actions.updateWorkspace(workspace, {
          isRunning,
        }),
      );
    });
    client.on('monitor', message => {
      const port = message[0].split(':')[1];
      const key = `port${port.substring(port.length - 1)}` as keyof Ev3DevicePeripherals;
      const currentSession = store.getState().session.remoteExecutionSession!; // Guaranteed valid session

      const dispatchAction = (peripheralData: Ev3MotorData | Ev3SensorData) =>
        store.dispatch(
          actions.remoteExecUpdateSession({
            ...currentSession,
            device: {
              ...currentSession.device,
              peripherals: {
                ...pickBy(
                  currentSession.device.peripherals,
                  p => Date.now() - p.lastUpdated < 3000,
                ),
                [key]: { ...peripheralData, lastUpdated: Date.now() },
              },
            },
          }),
        );

      if (message[1].endsWith('motor')) {
        const type = message[1] as Ev3MotorTypes;
        const position = parseInt(message[2]);
        const speed = parseInt(message[3]);
        const peripheralData: Ev3MotorData = { type, position, speed };
        dispatchAction(peripheralData);
      } else {
        const type = message[1] as Ev3SensorTypes;
        const mode = message[2] as any;
        const value = parseInt(message[3]);
        const peripheralData: Ev3SensorData = { type, mode, value };
        dispatchAction(peripheralData);
      }
    });

    client.on('display', (message, type) => {
      switch (type) {
        case 'output':
          store.dispatch(actions.handleConsoleLog(workspace, `${message}`));
          break;
        case 'error': {
          const error = errorFromException(new Error(`${message}`), dummyLocation);
          store.dispatch(actions.evalInterpreterError([error], workspace));
          break;
        }
        case 'result':
          store.dispatch(actions.evalInterpreterSuccess(message, workspace));
          break;
      }
    });
    yield put(
      actions.remoteExecUpdateSession({
        device,
        workspace,
        connection: { status: 'CONNECTING', client, endpoint },
      }),
    );
    yield put(
      actions.updateWorkspace(workspace, {
        isRunning: false,
        output: [],
      }),
    );
    try {
      const connectPromise = new Promise((resolve, reject) => {
        try {
          client.once('connect', () => resolve(true));
          client.once('error', reject);
          client.connect();
        } catch {
          reject();
        }
      });
      const connectOrCancel: {
        connect?: boolean;
      } = yield race({
        connect: connectPromise,
        reconnect: take(RemoteExecutionActions.remoteExecConnect.type),
        disconnect: take(RemoteExecutionActions.remoteExecDisconnect.type),
      });
      if (connectOrCancel.connect) {
        yield put(
          actions.remoteExecUpdateSession({
            ...action.payload,
            connection: { status: 'CONNECTED', client, endpoint },
          }),
        );
      } else {
        client.disconnect();
      }
    } catch (err) {
      client.disconnect();
      yield put(
        actions.remoteExecUpdateSession({
          ...action.payload,
          connection: { status: 'FAILED', client, error: err.toString() },
        }),
      );
    }
  },
  [RemoteExecutionActions.remoteExecDisconnect.type]: function* (action) {
    const session: DeviceSession | undefined = yield select(
      (state: OverallState) => state.session.remoteExecutionSession,
    );
    if (!session) {
      return;
    }
    const oldClient = session.connection.client;
    if (oldClient) {
      oldClient.disconnect();
    }
    // Also tear down the EV3 Conductor's Worker/conduit (RemoteExecutionConductorSaga.ts), if one is
    // live - it otherwise lingers until the next Run happens to use a different client (see that
    // saga's own activeConductorClient check), rather than being torn down deterministically here on
    // an actual, explicit disconnect. Harmless no-op if the Conductor pipeline was never used this
    // session (handleConductorDisconnect there is idempotent).
    yield put(actions.remoteExecConductorDisconnect());
    yield put(actions.remoteExecUpdateSession(undefined));
  },
  [InterpreterActions.beginInterruptExecution.type]: function* () {
    const session: DeviceSession | undefined = yield select(
      (state: OverallState) => state.session.remoteExecutionSession,
    );
    if (!session || session.connection.status !== 'CONNECTED') {
      return;
    }

    session.connection.client.sendStop();
  },
});

const ALPHANUMERIC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

const generateClientNonce = () =>
  new Array(16)
    .fill(undefined)
    .map(_ => ALPHANUMERIC[Math.floor(Math.random() * ALPHANUMERIC.length)])
    .join('');

export default RemoteExecutionSaga;
