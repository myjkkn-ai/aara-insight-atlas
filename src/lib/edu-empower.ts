export type EducationCourse = {
  id: string;
  title: string;
  topic: string;
  level: string;
};

export function filterEducationCourses(courses: readonly EducationCourse[], query: string, topic: string): EducationCourse[] {
  const normalized = query.trim().toLowerCase();
  return courses.filter((course) => {
    const hasTopic = topic === "All" || course.topic === topic;
    return hasTopic && `${course.title} ${course.topic} ${course.level}`.toLowerCase().includes(normalized);
  });
}

export function calculateQuizScore(answers: Record<number, string>, correctAnswers: readonly string[]): number {
  return correctAnswers.reduce((score, answer, index) => score + (answers[index] === answer ? 1 : 0), 0);
}