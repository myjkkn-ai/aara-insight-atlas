export function scoreQuizAnswers(answers: Record<number, string>, correctAnswers: readonly string[]): number {
  return correctAnswers.reduce((total, answer, index) => total + (answers[index] === answer ? 1 : 0), 0);
}