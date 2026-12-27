const { XMLParser } = require("fast-xml-parser");
const { getTimeObj, getUrl } = require("../../utils/url");
const axios = require("axios");

// 재시도는 여기서만 한다. 10초부터 두 배씩 쉬어 1~3분짜리 장애는 넘기고,
// 더 길면 이번 회차를 포기한다. (지역 17개 × 2종 × 5번 = 회차당 최대 170번)
const MAX_TRIES = 5;
const REQUEST_TIMEOUT_MS = 10_000;

async function fetchWeatherDataWithRetry(usage, dataType, location, delay) {
  const maxTries = MAX_TRIES;

  for (let tries = 1; tries <= maxTries; tries++) {
    try {
      if (tries === 1) {
        console.log(
          `Fetching weather data for ${location.administrativeArea}... (first try)`
        );
      } else {
        console.log(
          `Retrying weather data for ${location.administrativeArea}... (attempt ${tries}/${maxTries})`
        );
      }
      const weatherData = await fetchWeatherData(usage, dataType, location);

      return weatherData;
    } catch (error) {
      if (tries === maxTries) {
        const finalError = new Error(
          `Failed to fetch data for ${location.administrativeArea} after ${maxTries} attempts. Error: ${error.message}`
        );
        console.error(finalError.message);
        throw finalError;
      }

      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
}

async function fetchWeatherData(usage, dataType, location) {
  const timeObj = getTimeObj(usage, dataType);
  const url = getUrl(location, timeObj);

  try {
    const response = await axios.get(url, { timeout: REQUEST_TIMEOUT_MS });

    if (response.status !== 200) {
      throw new Error(
        `Failed to fetch data for ${location.administrativeArea}. Status: ${response.status}`
      );
    }

    const xmlData = await response.data;
    const parser = new XMLParser();
    let jObj = parser.parse(xmlData);

    if (!jObj || !jObj.response) {
      throw new Error(
        `Failed to fetch data for ${location.administrativeArea}. it has no jObj or jObj response`
      );
    }
    if (!jObj.response.header) {
      throw new Error(
        `Failed to fetch data for ${location.administrativeArea}. it has no header.`
      );
    }
    if (
      isNaN(jObj.response.header.resultCode) ||
      +jObj.response.header.resultCode !== 0
    ) {
      throw new Error(
        `Failed to fetch data for ${location.administrativeArea}. Errors are ${jObj.response.header.resultCode} ${jObj.response.header.resultMsg}.`
      );
    }

    const newDate = new Date();
    const items = jObj.response.body.items;

    return {
      newDate,
      dataType,
      usage,
      location,
      timeObj,
      ...items,
    };
  } catch (error) {
    console.error(
      `Error fetching weather data for ${location.administrativeArea}:`,
      error.message
    );
    throw error;
  }
}

module.exports = {
  fetchWeatherDataWithRetry,
};

