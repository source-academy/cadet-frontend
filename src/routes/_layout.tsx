import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useLocalStorageState } from 'src/commons/hooks/useLocalStorageState';
import { useOrientationChangeHandler } from 'src/commons/hooks/useOrientationChangeHandler';
import { useSession } from 'src/commons/hooks/useSession';
import Messages, { MessageTypeNames, sendToWebview } from 'src/features/vscode/messages';
import { parseVscodeTokens, VscodeMessageSchema } from 'src/features/vscode/MessageSchemas';

import SessionActions from '../commons/application/actions/SessionActions';
import VscodeActions from '../commons/application/actions/VscodeActions';
import NavigationBar from '../commons/navigationBar/NavigationBar';
import Constants from '../commons/utils/Constants';
import WorkspaceActions from '../commons/workspace/WorkspaceActions';
import {
  defaultWorkspaceSettings,
  WorkspaceSettingsContext,
  WorkspaceSettingsSchema,
} from '../commons/WorkspaceSettingsContext';

const VSCODE_WEBVIEW_ORIGIN_PREFIX = 'vscode-webview://';

function RootLayout() {
  const dispatch = useAppDispatch();
  const { isLoggedIn } = useSession();

  const [workspaceSettings, setWorkspaceSettings] = useLocalStorageState(
    Constants.workspaceSettingsLocalStorageKey,
    defaultWorkspaceSettings,
    WorkspaceSettingsSchema,
  );

  // Effect to fetch the latest user info and course configurations from the backend on refresh,
  // if the user was previously logged in
  useEffect(() => {
    if (isLoggedIn) {
      dispatch(SessionActions.fetchUserAndCourse());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useOrientationChangeHandler();

  // Effect to handle messages from VS Code
  useEffect(() => {
    if (!window.confirm) {
      // Polyfill confirm() to instead show as VS Code notification
      // TODO: Pass text as a new Message to the webview
      window.confirm = text => {
        console.log(`Confirmation automatically accepted: ${text ?? 'No text provided'}`);
        return true;
      };
    }

    const message = Messages.ExtensionPing(window.origin);
    sendToWebview(message);

    const handleMessage = (event: MessageEvent) => {
      // Only accept messages from the vscode webview
      if (!event.origin.startsWith(VSCODE_WEBVIEW_ORIGIN_PREFIX)) {
        return;
      }
      const result = VscodeMessageSchema.safeParse(event.data);
      if (!result.success) {
        return;
      }
      const message = result.data;
      switch (message.type) {
        case MessageTypeNames.ExtensionPong:
          console.log('Received WebviewStarted message, will set vsc');
          dispatch(VscodeActions.setVscode());

          if (message.token) {
            const result = parseVscodeTokens(message.token);
            if (!result.success) {
              return;
            }
            const token = result.data;
            dispatch(
              SessionActions.setTokens({
                accessToken: token.accessToken,
                refreshToken: token.refreshToken,
              }),
            );
            dispatch(SessionActions.fetchUserAndCourse());
          }
          break;
        case MessageTypeNames.Text: {
          const { workspaceLocation, code } = message;
          console.log(`FRONTEND: TextMessage: ${code}`);
          dispatch(WorkspaceActions.updateEditorValue(workspaceLocation, 0, code));
          break;
        }
        case MessageTypeNames.EvalEditor:
          dispatch(WorkspaceActions.evalEditor(message.workspaceLocation));
          break;
        case MessageTypeNames.Navigate:
          window.location.pathname = message.route;
          // TODO: Figure out why this doesn't work, this is faster in theory
          // navigate(message.route);
          break;
        case MessageTypeNames.McqQuestion:
          dispatch(WorkspaceActions.showMcqPane(message.workspaceLocation, message.options));
          break;
        case MessageTypeNames.McqAnswer:
          console.log(`FRONTEND: MCQAnswerMessage: ${message}`);
          dispatch(SessionActions.submitAnswer(message.questionId, message.choice));
          break;
        case MessageTypeNames.AssessmentAnswer:
          dispatch(SessionActions.submitAnswer(message.questionId, message.answer));
          break;
        case MessageTypeNames.SetEditorBreakpoints:
          dispatch(
            WorkspaceActions.setEditorBreakpoint(
              message.workspaceLocation,
              0,
              message.newBreakpoints,
            ),
          );
          break;
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [dispatch]);

  return (
    <WorkspaceSettingsContext.Provider value={[workspaceSettings, setWorkspaceSettings]}>
      <div className="Application">
        <NavigationBar />
        <div className="Application__main">
          <Outlet />
        </div>
      </div>
    </WorkspaceSettingsContext.Provider>
  );
}

export const Component = RootLayout;
