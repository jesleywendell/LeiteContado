import type { Bulletin } from '../../domain/bulletin';
import { describeProgress, goalTitle, measureGoal } from '../../domain/goal';
import type { Goal } from '../../domain/types';
import { Bar } from './bar';

/** The goal in words, with a bar for who prefers to look. */
export function GoalMeter({ goal, bulletin }: { goal: Goal; bulletin: Bulletin }) {
  const title = goalTitle(goal);

  return (
    <div className="flex flex-col gap-2">
      <p className="titulo text-xl">{`${title.charAt(0).toUpperCase()}${title.slice(1)}`}</p>
      <Bar share={measureGoal(goal, bulletin).share} />
      <p>{describeProgress(goal, bulletin)}</p>
    </div>
  );
}
