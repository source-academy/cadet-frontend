type Props = { setNewUuid: (uuid: string) => void };

function MockAchievementAdder({ setNewUuid }: Props) {
  return <button onClick={() => setNewUuid('new')}>Add new</button>;
}

export default MockAchievementAdder;
