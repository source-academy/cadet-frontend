import { ErrorBoundary } from 'react-error-boundary';

import getSicpError, { SicpErrorType } from './SicpErrors';

type Props = {
  children: React.ReactNode;
};

function SicpErrorBoundary({ children }: Props) {
  return (
    <ErrorBoundary
      fallback={getSicpError(SicpErrorType.UNEXPECTED_ERROR)}
      onError={(error, info) => console.error('Uncaught error:', error, info)}
    >
      {children}
    </ErrorBoundary>
  );
}

export default SicpErrorBoundary;
