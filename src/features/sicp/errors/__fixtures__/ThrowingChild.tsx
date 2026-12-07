type Props = { error: Error };

function ThrowingChild({ error }: Props): never {
  throw error;
}

export default ThrowingChild;
