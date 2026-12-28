import {
  daily,
  defineSchedule,
  registerWorkflows,
  weekly,
} from "@lovable.dev/workflows-sdk";
import { hqWeekPlanning } from "./hq-week-planning";
import { hqWeekReview } from "./hq-week-review";
import { hqPlugPaySync } from "./hq-plugpay-sync";

const sundayEvening = defineSchedule({
  id: "hq-week-planning-sunday-evening",
  workflow: hqWeekPlanning,
  cadence: weekly({ on: ["sun"], at: [19] }),
  timeZone: "Europe/Amsterdam",
  input: {},
  overlapPolicy: "skip",
});
const mondayMorning = defineSchedule({
  id: "hq-week-review-monday-morning",
  workflow: hqWeekReview,
  cadence: weekly({ on: ["mon"], at: [6] }),
  timeZone: "Europe/Amsterdam",
  input: {},
  overlapPolicy: "skip",
});

const everyMorning = defineSchedule({
  id: "hq-plugpay-sync-every-morning",
  workflow: hqPlugPaySync,
  cadence: daily({ at: [5] }),
  timeZone: "Europe/Amsterdam",
  input: {},
  overlapPolicy: "skip",
});

export default registerWorkflows({
  workflows: [hqWeekPlanning, hqWeekReview, hqPlugPaySync],
  triggers: [sundayEvening, mondayMorning, everyMorning],
});
