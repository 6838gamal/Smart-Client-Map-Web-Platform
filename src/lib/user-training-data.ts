
import type { TrainingModule } from './types';

// This acts as a simple in-memory store for user-added training data.
// In a real application, this would be persisted to a database.
export let userTrainingData: TrainingModule[] = [];

export function addUserTrainingData(module: TrainingModule) {
  userTrainingData.push(module);
}
