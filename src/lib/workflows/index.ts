import {
  daily,
  hourly,
  defineSchedule,
  registerWorkflows,
  weekly,
} from "@lovable.dev/workflows-sdk";
import { hqWeekPlanning } from "./hq-week-planning";
import { hqWeekReview } from "./hq-week-review";
import { hqPlugPaySync } from "./hq-plugpay-sync";
import { hqMailBlueSync } from "./hq-mailblue-sync";
import { hqInstagramSync } from "./hq-instagram-sync";
import { hqMorning } from "./hq-morning";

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

const twiceADay = defineSchedule({
  id: "hq-mailblue-sync-twice-a-day",
  workflow: hqMailBlueSync,
  cadence: daily({ at: [5, 14] }),
  timeZone: "Europe/Amsterdam",
  input: {},
  overlapPolicy: "skip",
});

const instagramEveryMorning = defineSchedule({
  id: "hq-instagram-sync-every-morning",
  workflow: hqInstagramSync,
  cadence: daily({ at: [5] }),
  timeZone: "Europe/Amsterdam",
  input: {},
  overlapPolicy: "skip",
});

const everyHour = defineSchedule({
  id: "hq-morning-every-hour",
  workflow: hqMorning,
  cadence: hourly(),
  timeZone: "Europe/Amsterdam",
  input: {},
  overlapPolicy: "skip",
});

export default registerWorkflows({
  workflows: [hqWeekPlanning, hqWeekReview, hqPlugPaySync, hqMailBlueSync, hqInstagramSync, hqMorning],
  triggers: [sundayEvening, mondayMorning, everyMorning, twiceADay, instagramEveryMorning, everyHour],
});
