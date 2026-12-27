jest.mock("axios");
const axios = require("axios");
const { fetchWeatherDataWithRetry } = require("../src/services/weather/fetch");
const { getTimeObj, getUrl } = require("../src/utils/url");

const capital = { administrativeArea: "Seoul", capitalNX: 60, capitalNY: 127 };

beforeEach(() => {
  axios.get.mockReset();
  process.env.DATA_GO_KR_SERVICE_KEY = "a+b/c==";
  for (const method of ["log", "error"])
    jest.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test("포털 주소로 요청하고 키는 한 번만 인코딩한다", () => {
  const decoded = getUrl(capital, getTimeObj("DB", "pastData"));
  process.env.DATA_GO_KR_SERVICE_KEY = "a%2Bb%2Fc%3D%3D";
  expect(getUrl(capital, getTimeObj("DB", "pastData"))).toBe(decoded);
  const url = new URL(decoded);
  expect(url.hostname).toBe("apis.data.go.kr");
  expect(url.searchParams.get("serviceKey")).toBe("a+b/c==");
});

test("계속 실패해도 5번까지만 요청한다", async () => {
  axios.get.mockRejectedValue(new Error("timeout"));
  await expect(
    fetchWeatherDataWithRetry("DB", "currentData", capital, 0)
  ).rejects.toThrow(/after 5 attempts/);
  expect(axios.get).toHaveBeenCalledTimes(5);
});
