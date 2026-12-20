import { ExerciseDefinition, ExerciseOverride } from '../types/fitness';
import { EXERCISES_LOWER } from './exercisesLower';
import { EXERCISES_UPPER } from './exercisesUpper';

export const BASE_EXERCISES: ExerciseDefinition[] = [
  ...EXERCISES_UPPER,
  ...EXERCISES_LOWER,
];

export function getMergedExercises(
  customExercises: ExerciseDefinition[],
  overrides: Record<string, ExerciseOverride>
): ExerciseDefinition[] {
  const applyOverride = (ex: ExerciseDefinition): ExerciseDefinition => {
    const ov = overrides[ex.id];
    if (!ov) return ex;
    return {
      ...ex,
      name: ov.name ?? ex.name,
      muscleGroup: ov.muscleGroup ?? ex.muscleGroup,
      description: ov.description ?? ex.description,
      tip: ov.tip !== undefined ? ov.tip : ex.tip,
      equipment: ov.equipment !== undefined ? ov.equipment : ex.equipment,
      requiresLoad: ov.requiresLoad !== undefined ? ov.requiresLoad : ex.requiresLoad,
    };
  };

  return [
    ...BASE_EXERCISES.map(applyOverride),
    ...customExercises.map(applyOverride),
  ];
}
