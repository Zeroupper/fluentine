import { realMistakes, type TalkLine } from "../src/core/talk";

const lines: TalkLine[] = [
  { by: "partner", text: "What did you do?" },
  { by: "learner", text: "i go to the lake" },
  { by: "partner", text: "Do you have children?" },
  { by: "learner", text: "yes i have two childrens" },
];
const mistake = (said: string, better: string) => ({ said, better, why: "" });

test("a mistake comes with what it answered", () => {
  expect(realMistakes([mistake("two childrens", "two children")], lines)).toEqual([
    { said: "two childrens", better: "two children", why: "", question: "Do you have children?" },
  ]);
});

test("punctuation, invented words and repeats are no mistakes", () => {
  const found = [
    mistake("i go to the lake", "I go to the lake."),
    mistake("two cats", "two dogs"),
    mistake("What did you do", "What have you done"),
    mistake("i go to", "I went to"),
    mistake("i go to", "I went to"),
  ];
  expect(realMistakes(found, lines).map((m) => m.said)).toEqual(["i go to"]);
});
