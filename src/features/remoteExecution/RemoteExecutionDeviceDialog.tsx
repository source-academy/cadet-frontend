import {
  Button,
  Callout,
  Classes,
  Dialog,
  DialogBody,
  DialogFooter,
  FormGroup,
  HTMLSelect,
  InputGroup,
  Tooltip,
} from '@blueprintjs/core';
import classNames from 'classnames';
import { useState } from 'react';
import { QrReader } from 'react-qr-reader';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';

import { editDevice, registerDevice } from '../../commons/sagas/RequestsSaga';
import { actions } from '../../commons/utils/ActionsHelper';
import { validateNotEmpty } from '../../commons/utils/FormHelper';
import type { Device } from './RemoteExecutionTypes';
import { deviceTypes } from './RemoteExecutionTypes';

const QR_SCANNER_RESTART_DELAY_MS = 1;

type Props = {
  isOpen: boolean;
  onClose: () => void;
  deviceToEdit?: Device;
  defaultSecret?: string;
};

const enum FACING_MODE {
  USER = 'user',
  ENVIRONMENT = 'environment',
  LEFT = 'left',
  RIGHT = 'right',
}

function RemoteExecutionDeviceDialog({ isOpen, onClose, deviceToEdit, defaultSecret }: Props) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState(deviceToEdit?.title ?? '');
  const [type, setType] = useState(deviceToEdit?.type ?? deviceTypes[0].id);
  const [secret, setSecret] = useState(deviceToEdit?.secret ?? defaultSecret ?? '');
  const [nameIsValid, setNameIsValid] = useState(true);
  const [secretIsValid, setSecretIsValid] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [showScanner, setShowScanner] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState(FACING_MODE.ENVIRONMENT);

  const onSubmit = async () => {
    const validName = validateNotEmpty(name);
    const validSecret = validateNotEmpty(secret);
    setNameIsValid(validName);
    setSecretIsValid(validSecret);
    if (!validName || !validSecret) {
      return;
    }
    const title = name;

    try {
      setErrorMessage(undefined);
      setIsSubmitting(true);

      if (deviceToEdit) {
        await editDevice({ id: deviceToEdit.id, title });
      } else {
        await registerDevice({ title, type, secret });
      }
    } catch (e) {
      setErrorMessage(e?.message || 'Unknown error occurred.');
      setIsSubmitting(false);
      return;
    }

    dispatch(actions.remoteExecFetchDevices());
    onClose();
    setIsSubmitting(false);
  };

  const scanButton = (
    <Tooltip content="Scan QR Code">
      <Button variant="minimal" icon="clip" onClick={() => setShowScanner(() => !showScanner)} />
    </Tooltip>
  );

  return (
    <Dialog
      icon={deviceToEdit ? 'edit' : 'add'}
      title={deviceToEdit ? `Edit ${deviceToEdit.title} (${deviceToEdit.type})` : 'Add new device'}
      isOpen={isOpen}
      className={Classes.DARK}
      onClose={onClose}
      canEscapeKeyClose={!isSubmitting}
      canOutsideClickClose={!isSubmitting}
      isCloseButtonShown={!isSubmitting}
      onOpening={() => {
        setErrorMessage(undefined);
        setName(deviceToEdit?.title ?? '');
        setType(deviceToEdit?.type ?? deviceTypes[0].id);
        setSecret(deviceToEdit?.secret ?? defaultSecret ?? '');
        setNameIsValid(true);
        setSecretIsValid(true);
      }}
    >
      <DialogBody>
        <FormGroup
          label="Name"
          labelFor="sa-remote-execution-name"
          helperText="Shown to you only. You can key in a different name from other users."
        >
          <input
            id="sa-remote-execution-name"
            className={classNames(
              Classes.INPUT,
              Classes.FILL,
              nameIsValid || Classes.INTENT_DANGER,
            )}
            type="text"
            value={name}
            onChange={event => {
              setName(event.target.value);
              setNameIsValid(validateNotEmpty(event.target.value));
            }}
            disabled={isSubmitting}
          />
        </FormGroup>

        <FormGroup label="Type" labelFor="sa-remote-execution-type">
          <HTMLSelect
            id="sa-remote-execution-type"
            className={classNames(Classes.FILL)}
            value={type}
            onChange={event => setType(event.target.value)}
            disabled={isSubmitting || !!deviceToEdit}
          >
            {deviceTypes.map(({ id, name }) => (
              <option value={id} key={id}>
                {name}
              </option>
            ))}
          </HTMLSelect>
        </FormGroup>

        <FormGroup label="Secret" labelFor="sa-remote-execution-secret">
          <InputGroup
            id="sa-remote-execution-secret"
            className={classNames(Classes.FILL, secretIsValid || Classes.INTENT_DANGER)}
            type="text"
            value={secret}
            onChange={event => {
              setSecret(event.target.value);
              setSecretIsValid(validateNotEmpty(event.target.value));
            }}
            disabled={isSubmitting}
            readOnly={!!deviceToEdit}
            rightElement={deviceToEdit ? undefined : scanButton}
          />
        </FormGroup>

        {showScanner && (
          <div
            style={{
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              rowGap: '0.5rem',
            }}
          >
            <QrReader
              onResult={result => {
                if (result) {
                  setShowScanner(false);
                  setSecret(result.getText());
                  setSecretIsValid(validateNotEmpty(result.getText()));
                }
              }}
              constraints={{
                aspectRatio: 1,
                frameRate: { ideal: 12 },
                deviceId: { ideal: '0' },
                facingMode: { ideal: cameraFacingMode },
              }}
              containerStyle={{ width: '50%', marginInline: 'auto' }}
              videoStyle={{ borderRadius: '0.3em' }}
            />
            <Button
              style={{ margin: 'auto' }}
              icon="refresh"
              onClick={() => {
                // Need to do this to force a refresh of the scanner component
                setShowScanner(false);
                setCameraFacingMode(() =>
                  cameraFacingMode === FACING_MODE.USER
                    ? FACING_MODE.ENVIRONMENT
                    : FACING_MODE.USER,
                );
                setTimeout(() => setShowScanner(true), QR_SCANNER_RESTART_DELAY_MS);
              }}
            >
              Change Camera
            </Button>
          </div>
        )}

        {errorMessage && <Callout intent="danger">{errorMessage}</Callout>}
      </DialogBody>
      <DialogFooter
        actions={
          <>
            <Button onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              intent="primary"
              onClick={onSubmit}
              disabled={isSubmitting || !nameIsValid || !secretIsValid}
            >
              {deviceToEdit ? 'Edit' : 'Add'}
            </Button>
          </>
        }
      />
    </Dialog>
  );
}

export default RemoteExecutionDeviceDialog;
