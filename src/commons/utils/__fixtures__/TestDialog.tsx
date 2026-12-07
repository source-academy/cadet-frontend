type Props = {
  message: string;
  onConfirm: () => void;
};

function TestDialog({ message, onConfirm }: Props) {
  return <button onClick={onConfirm}>{message}</button>;
}

export default TestDialog;
