import { describe, expect, it } from "vitest";
import { calculateQuizScore, filterEducationCourses } from "@/lib/edu-empower";

describe("EDU EMPOWER learning helpers", () => {
  const courses = [
    { id: "math", title: "Math foundations", topic: "School", level: "Class 8" },
    { id: "coding", title: "Coding basics", topic: "Skills", level: "Beginner" },
  ];

  it("filters learning courses by topic and search phrase", () => {
    expect(filterEducationCourses(courses, "coding", "Skills")).toEqual([courses[1]]);
  });

  it("scores only answers that match the correct choice", () => {
    expect(calculateQuizScore({ 0: "B", 1: "A" }, ["B", "C"])).toBe(1);
  });
});