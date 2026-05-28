import test from "node:test";
import assert from "node:assert/strict";
import {
  DAY_IN_MS,
  buildTrialWindow,
  getSubscriptionSnapshot,
  hasPlanFeature,
} from "../utils/subscription.js";

test("buildTrialWindow creates an exact 30-day trial from registration", () => {
  const start = new Date("2026-05-01T10:15:00.000Z");
  const trial = buildTrialWindow(start);

  assert.equal(trial.trialStartedAt.toISOString(), start.toISOString());
  assert.equal(
    trial.trialEndsAt.toISOString(),
    new Date(start.getTime() + 30 * DAY_IN_MS).toISOString()
  );
});

test("active paid subscription overrides an expired trial", () => {
  const now = Date.now();
  const snapshot = getSubscriptionSnapshot({
    currentPlan: "normal",
    subscriptionStatus: "active",
    trialStartedAt: new Date(now - 60 * DAY_IN_MS),
    trialEndsAt: new Date(now - 30 * DAY_IN_MS),
    subscriptionStartedAt: new Date(now - DAY_IN_MS),
    subscriptionEndsAt: new Date(now + 29 * DAY_IN_MS),
  });

  assert.equal(snapshot.status, "active");
  assert.equal(snapshot.plan, "normal");
  assert.equal(snapshot.hasAppAccess, true);
  assert.equal(snapshot.limitedAccess, false);
  assert.equal(hasPlanFeature(snapshot.plan, "course_setup"), true);
});

test("expired trial without an active paid subscription is restricted", () => {
  const now = Date.now();
  const snapshot = getSubscriptionSnapshot({
    currentPlan: "trial",
    subscriptionStatus: "trial",
    trialStartedAt: new Date(now - 31 * DAY_IN_MS),
    trialEndsAt: new Date(now - DAY_IN_MS),
  });

  assert.equal(snapshot.status, "expired");
  assert.equal(snapshot.hasAppAccess, false);
  assert.equal(snapshot.limitedAccess, true);
  assert.equal(snapshot.daysLeftInTrial, 0);
});
