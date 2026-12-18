import { describe, expect, it } from "vitest";
import { scoreQuizAnswers } from "@/lib/bright-path-demo";

describe("scoreQuizAnswers", () => {
  it("awards one point for each correct answer", () => {
    expect(scoreQuizAnswers({ 0: "2/4", 1: "Ask a question", 2: "Asking for help" }, ["2/4", "Ask a question", "Asking for help"])).toBe(3);
  });

  it("does not award points for unanswered or incorrect questions", () => {
    expect(scoreQuizAnswers({ 0: "1/4", 2: "Asking for help" }, ["2/4", "Ask a question", "Asking for help"])).toBe(1);
  });
});