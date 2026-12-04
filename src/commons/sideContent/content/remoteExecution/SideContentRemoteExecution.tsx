import {
  Callout,
  Classes,
  Menu,
  MenuDivider,
  MenuItem,
  NonIdealState,
  Spinner,
} from '@blueprintjs/core';
import classNames from 'classnames';
import { useCallback, useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import BrickSvg from 'src/assets/BrickSvg';
import PortSvg from 'src/assets/PortSvg';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';
import { deleteDevice } from 'src/commons/sagas/RequestsSaga';
import { showSimpleConfirmDialog } from 'src/commons/utils/DialogHelper';
import { showWarningMessage } from 'src/commons/utils/notifications/NotificationsHelper';
import PeripheralContainer from 'src/features/remoteExecution/PeripheralContainer';
import RemoteExecutionAddDeviceDialog from 'src/features/remoteExecution/RemoteExecutionDeviceDialog';
import {
  ev3PeripheralToComponentMap,
  ev3SensorModeToValueTransformerMap,
} from 'src/features/remoteExecution/RemoteExecutionEv3Types';
import type { Device, DeviceSession } from 'src/features/remoteExecution/RemoteExecutionTypes';

import { actions } from '../../../utils/ActionsHelper';
import type { WorkspaceLocation } from '../../../workspace/WorkspaceTypes';
import DeviceMenuItemButtons from './DeviceMenuItemButtons';

interface SideContentRemoteExecutionProps {
  workspace: WorkspaceLocation;
  secretParams?: string;
  callbackFunction?: React.Dispatch<React.SetStateAction<string | undefined>>;
}

function DeviceContent({ session }: { session?: DeviceSession }) {
  if (!session) {
    return (
      <>
        <p>Not connected to a device&mdash;programs are run in your local browser.</p>
        <p>Select a device from the right.</p>
      </>
    );
  }
  const { device, connection } = session;
  switch (connection.status) {
    case 'CONNECTED':
      return (
        <p>
          Connected to {device.title} ({device.type}).
        </p>
      );
    case 'CONNECTING':
      return <NonIdealState description="Connecting..." icon={<Spinner />} />;
    default:
    case 'FAILED':
      return (
        <Callout intent="danger">
          Could not connect to {device.title}: {connection.error || 'unknown error'}
        </Callout>
      );
  }
}

const motorPorts = ['portA', 'portB', 'portC', 'portD'] as const;
const sensorPorts = ['port1', 'port2', 'port3', 'port4'] as const;

function SideContentRemoteExecution(props: SideContentRemoteExecutionProps) {
  const [dialogState, setDialogState] = useState<Device | true | undefined>(
    props.secretParams ? true : undefined,
  );
  const [secretParams, setSecretParams] = useState(props.secretParams);

  const isLoggedIn = useAppSelector(state => !!state.session.accessToken && !!state.session.role);
  const devices = useAppSelector(state => state.session.remoteExecutionDevices);
  const currentSession = useAppSelector(state => state.session.remoteExecutionSession);
  const dispatch = useAppDispatch();

  const isConnected = currentSession?.connection.status === 'CONNECTED';

  useEffect(() => {
    // Re-adopts a lingering session onto this mount's workspace if they ever disagree (e.g. this
    // component remounted - see below - while a session for a stale workspace value was still
    // live). Not expected to fire in practice today since this component is only ever given
    // workspace="playground" (see PlaygroundTabs.tsx), but kept as a defensive fix-up rather than
    // relying on a fresh mount to always start from a clean slate.
    if (currentSession && currentSession.workspace !== props.workspace) {
      dispatch(
        actions.remoteExecUpdateSession({
          ...currentSession,
          workspace: props.workspace,
        }),
      );
    }
  }, [currentSession, dispatch, props.workspace]);

  useEffect(() => {
    if (!devices && isLoggedIn) {
      dispatch(actions.remoteExecFetchDevices());
    }
  }, [dispatch, devices, isLoggedIn]);

  // Deliberately no unmount-triggered `remoteExecDisconnect()` here (there used to be one - a
  // bare `useEffect(() => () => dispatch(...), [dispatch])` "destructor"). The device connection
  // (the SlingClient/MQTT session backing `state.session.remoteExecutionSession`) is Redux/saga-
  // owned state that already outlives this component fine on its own; tying its teardown to this
  // component's unmount instead made it fragile to anything that happens to remount an ancestor -
  // in particular, Playground swaps its entire tree between <Workspace> and <MobileWorkspace> when
  // `isMobileBreakpoint` (a window-width media query - see useResponsive in commons/hooks/useResponsive.ts)
  // flips during a resize, unmounting and remounting this component and firing that destructor even
  // though the user never touched "Browser" or a disconnect control. The connection must now only
  // ever be torn down by an explicit user action - the "Browser" MenuItem and the delete-device
  // confirmation below both already dispatch remoteExecDisconnect() themselves.

  const handleDelete = useCallback(
    async (device: Device) => {
      const confirm = await showSimpleConfirmDialog({
        title: 'Really delete device?',
        contents: `Are you sure you want to delete ${device.title} (${device.type})?`,
        positiveLabel: 'Delete',
        positiveIntent: 'danger',
        negativeLabel: 'No',
        icon: 'trash',
      });
      if (!confirm) {
        return;
      }
      try {
        await deleteDevice(device);
      } catch (e) {
        showWarningMessage(e.message || 'Unknown error occurred.');
        return;
      }
      if (isConnected) {
        dispatch(actions.remoteExecDisconnect());
      }
      dispatch(actions.remoteExecFetchDevices());
    },
    [dispatch, isConnected],
  );

  if (!isLoggedIn) {
    return (
      <Callout intent="danger">
        Please <NavLink to="/login">log in</NavLink> to execute on a remote device.
      </Callout>
    );
  }

  const currentDevice = currentSession?.device;
  return (
    <>
      <div className="sa-remote-execution row">
        <div className="col-xs-6">
          <DeviceContent session={currentSession} />
        </div>
        <div className="col-xs-6 devices-menu-container">
          <Menu className={classNames(Classes.ELEVATION_0)}>
            <MenuItem
              text="Browser"
              onClick={() => dispatch(actions.remoteExecDisconnect())}
              icon={!currentDevice ? 'tick' : undefined}
              intent={!currentDevice ? 'success' : undefined}
            />
            {devices?.map(device => {
              const { id, title, type } = device;
              const isSelected = currentDevice?.id === device.id;
              return (
                <MenuItem
                  key={id}
                  onClick={() => dispatch(actions.remoteExecConnect(props.workspace, device))}
                  text={`${title} (${type})`}
                  icon={isSelected && 'tick'}
                  labelElement={
                    <DeviceMenuItemButtons
                      text={isSelected && isConnected ? 'Connected' : undefined}
                      handleEdit={() => setDialogState(device)}
                      handleDelete={async () => await handleDelete(device)}
                    />
                  }
                  intent={isSelected && isConnected ? 'success' : undefined}
                />
              );
            })}
            <MenuDivider />
            <MenuItem text="Add new device..." icon="add" onClick={() => setDialogState(true)} />
          </Menu>
        </div>
        <RemoteExecutionAddDeviceDialog
          isOpen={!!dialogState}
          deviceToEdit={typeof dialogState === 'object' ? dialogState : undefined}
          defaultSecret={dialogState === true ? secretParams : undefined}
          onClose={() => {
            setDialogState(undefined);
            setSecretParams(undefined);
            if (props.callbackFunction) {
              props.callbackFunction(undefined);
            }
          }}
        />
      </div>
      {isConnected && currentDevice && currentDevice.peripherals && (
        <div>
          <div
            style={{
              textAlign: 'center',
              maxWidth: 480,
              marginInline: 'auto',
              marginBlock: '2rem',
            }}
          >
            <div className="sa-remote-execution row">
              {motorPorts.map(port => {
                const portData = currentDevice.peripherals?.[port];
                return portData ? (
                  <PeripheralContainer
                    src={ev3PeripheralToComponentMap[portData.type]}
                    text={`Speed: ${portData.speed}°/s\nPosition: ${portData.position}°`}
                  />
                ) : (
                  <PeripheralContainer src={<PortSvg port={port.substring(port.length - 1)} />} />
                );
              })}
            </div>
            <BrickSvg />
            <div className="sa-remote-execution row">
              {sensorPorts.map(port => {
                const portData = currentDevice.peripherals?.[port];
                return portData ? (
                  <PeripheralContainer
                    src={ev3PeripheralToComponentMap[portData.type]}
                    text={ev3SensorModeToValueTransformerMap[portData.mode](portData.value)}
                  />
                ) : (
                  <PeripheralContainer src={<PortSvg port={port.substring(port.length - 1)} />} />
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default SideContentRemoteExecution;
