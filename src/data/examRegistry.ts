import type { ExamPaper, Question } from '../types/study';
import { EXAMS_PART_1 } from './examsPart1';
import { EXAMS_PART_2 } from './examsPart2';
import { SIMULATED_EXAM } from './simulatedExam';
import { UNIT_EXAMS } from './units';

export const MINISTERIAL_EXAMS: ExamPaper[] = [
  ...EXAMS_PART_1,
  ...EXAMS_PART_2,
];

export const ALL_EXAMS: ExamPaper[] = [
  SIMULATED_EXAM,
  ...MINISTERIAL_EXAMS,
  ...UNIT_EXAMS,
];

export const EXAMS_BY_ID: Record<string, ExamPaper> = Object.fromEntries(
  ALL_EXAMS.map((exam) => [exam.id, exam])
);

export const ALL_QUESTIONS: Question[] = ALL_EXAMS.flatMap((e) => e.items);
