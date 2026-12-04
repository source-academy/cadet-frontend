type Props = { uuid: string; removeCard: (uuid: string) => void };

function MockGoalCard({ uuid, removeCard }: Props) {
  return (
    <li>
      {uuid}
      <button onClick={() => removeCard(uuid)}>Remove {uuid}</button>
    </li>
  );
}

export default MockGoalCard;
