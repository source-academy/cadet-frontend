type Props = { uuid: string; removeCard: (uuid: string) => void };

function MockAchievementCard({ uuid, removeCard }: Props) {
  return (
    <li>
      {uuid}
      <button onClick={() => removeCard(uuid)}>Remove {uuid}</button>
    </li>
  );
}

export default MockAchievementCard;
