import type { Trophy } from '../../../libs/bundle/bundleTypes';
import { TROPHY_GRADES, type TrophyGrade } from '../../../libs/bundle/constants/trophyGrades';

export interface TrophyGradeGroup {
  grade: TrophyGrade;
  trophies: Trophy[];
}

// Trophies under their grades from the rarest, without empty grades. A grade this build cannot name is left out.
export function groupTrophiesByGrade(trophies: Trophy[]): TrophyGradeGroup[] {
  return TROPHY_GRADES.map((grade) => ({
    grade,
    trophies: trophies.filter((trophy) => trophy.grade === grade),
  })).filter((group) => group.trophies.length > 0);
}
