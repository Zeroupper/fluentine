import type { Skill } from "../core/answers";
import { tr } from "../languages/tr";
import type { IconName } from "../ui/icon";

export const skillIcons: Record<Skill, IconName> = {
  words: "style",
  grammar: "school",
  speaking: "mic",
  rolePlay: "forum",
  writing: "edit-note",
  reading: "menu-book",
  listening: "headphones",
  exam: "workspace-premium",
  lesson: "track-changes",
};

const labels: Record<Skill, string> = {
  words: "Words",
  grammar: "Grammar",
  speaking: "Speaking",
  rolePlay: "Role-play",
  writing: "Writing",
  reading: "Reading",
  listening: "Listening",
  exam: "Exam",
  lesson: "Your lesson",
};

export const skillLabel = (skill: Skill) => tr(labels[skill]);
