const { getPastFormattedHour, getCurrentBaseDate } = require("./time");

process.env.TZ = "Asia/Seoul";

// 공공데이터포털의 기상청 단기예보. API 허브와 같은 서비스라 응답이 같다.
const BASE_URL =
  "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0";

// 포털은 키를 인코딩된 형태로도 준다. 어느 쪽이든 한 번만 인코딩해서 보낸다.
function getServiceKey() {
  const key = process.env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!key) throw new Error("DATA_GO_KR_SERVICE_KEY 환경 변수가 필요합니다.");
  return encodeURIComponent(key.includes("%") ? decodeURIComponent(key) : key);
}

function getTimeObj(usage, dataType) {
  let year, month, day, hour, minute;

  if (dataType === "currentData") {
    ({ year, month, day, hour, minute } = getPastFormattedHour(1, false));
  } else if (dataType === "pastData") {
    ({ year, month, day, hour, minute } = getCurrentBaseDate(
      new Date(Date.now())
    ));
  }

  return { usage, dataType, year, month, day, hour, minute };
}

function getUrl(locationObj, timeObj) {
  const { usage } = timeObj;

  let capitalNX, capitalNY, convertedX, convertedY;

  if (usage === "client") {
    ({ convertedX, convertedY } = locationObj);
  } else if (usage === "DB") {
    ({ capitalNX, capitalNY } = locationObj);
  }

  const { dataType, year, month, day, hour, minute } = timeObj;

  let url;
  if (dataType === "pastData") {
    url = `${BASE_URL}/getVilageFcst?serviceKey=${getServiceKey()}&numOfRows=50&pageNo=1&base_date=${year}${month}${day}&base_time=${hour}${minute}&nx=${
      convertedX ? convertedX : capitalNX
    }&ny=${convertedY ? convertedY : capitalNY}`;
  } else {
    url = `${BASE_URL}/getUltraSrtNcst?serviceKey=${getServiceKey()}&numOfRows=10&pageNo=1&base_date=${year}${month}${day}&base_time=${hour}${minute}&nx=${
      convertedX ? convertedX : capitalNX
    }&ny=${convertedY ? convertedY : capitalNY}`;
  }

  return url;
}

module.exports = {
  getTimeObj,
  getUrl,
};

