import type { Href } from "expo-router";
import type { Skill } from "../core/answers";
import { tr } from "../languages/tr";
import type { IconName } from "../ui/icon";
import type { Hue } from "../ui/palettes";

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

export const skillHues: Record<Skill, Hue> = {
  words: "orange",
  grammar: "blue",
  speaking: "green",
  rolePlay: "purple",
  writing: "coral",
  reading: "blue",
  listening: "orange",
  exam: "teal",
  lesson: "coral",
};

/** Where it is practised. */
export const skillRoutes: Record<Skill, Href> = {
  words: "/vocabulary",
  grammar: "/grammar",
  speaking: "/speaking",
  rolePlay: "/role-play",
  writing: "/writing",
  reading: "/reading",
  listening: "/listening",
  exam: "/exam",
  lesson: "/lesson",
};

const labels: Record<Skill, string> = {
  words: "Vocabulary",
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
