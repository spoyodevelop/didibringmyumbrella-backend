/** @jest-environment node */
jest.mock("@sentry/node", () => ({ init: jest.fn() }));
const Sentry = require("@sentry/node");
const { initSentry } = require("../src/utils/sentry");

test("외부 요청에 Sentry 추적 헤더를 붙이지 않는다", () => {
  initSentry({ serviceName: "weather-cron" });
  // 공공데이터포털은 baggage 헤더가 있으면 400으로 거절한다.
  expect(Sentry.init).toHaveBeenCalledWith(
    expect.objectContaining({ tracePropagationTargets: [] })
  );
});
