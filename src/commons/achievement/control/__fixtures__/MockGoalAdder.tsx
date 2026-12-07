type Props = { setNewUuid: (uuid: string) => void };

function MockGoalAdder({ setNewUuid }: Props) {
  return <button onClick={() => setNewUuid('new')}>Add new</button>;
}

export default MockGoalAdder;
