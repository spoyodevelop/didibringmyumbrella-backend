const fs = require("fs");
const path = require("path");
const { JSDateToConvertedDate } = require("../../utils/time");
const { fetchWeatherDataWithRetry } = require("./fetch");

const DATA_DIR = path.join(__dirname, "../../../data");
const CONCURRENT_CAPITALS = 3;
const RETRY_DELAY_MS = 10_000;

async function processWeatherData(CAPITALS, fetchingMinute) {
  try {
    const fetchCapital = async (capital) => {
      try {
        const { administrativeArea, koreanName } = capital;
        console.log(`${koreanName}의 데이터를 가져옵니다....`);

        const currentData = await fetchWeatherDataWithRetry(
          "DB",
          "currentData",
          capital,
          RETRY_DELAY_MS
        );
        const pastData = await fetchWeatherDataWithRetry(
          "DB",
          "pastData",
          capital,
          RETRY_DELAY_MS
        );

        const newDate = new Date();

        function createBaseDate(fetchingMinute) {
          const date = new Date();
          date.setMinutes(fetchingMinute);
          date.setSeconds(0);
          date.setMilliseconds(0);
          return date;
        }

        const convertedDate = JSDateToConvertedDate(newDate);
        const baseDate = createBaseDate(fetchingMinute);

        const filterAndMapItems = (data, category) => {
          return data.item
            .filter((item) => item.category === category)
            .reduce((acc, item) => {
              acc[item.category] = { ...item };
              return acc;
            }, {});
        };

        const RN1 = filterAndMapItems(currentData, "RN1");
        const PTY = filterAndMapItems(currentData, "PTY");
        const POP = filterAndMapItems(pastData, "POP");

        const message = `${koreanName}의 데이터를 ${convertedDate}에 가져왔습니다.`;

        if (!POP.POP) {
          throw new Error(
            `POP 카테고리를 찾을 수 없습니다. (지역: ${koreanName}, 항목 수: ${pastData.item?.length ?? 0})`
          );
        }
        if (!PTY.PTY) {
          throw new Error(
            `PTY 카테고리를 찾을 수 없습니다. (지역: ${koreanName}, 항목 수: ${currentData.item?.length ?? 0})`
          );
        }
        if (!RN1.RN1) {
          throw new Error(
            `RN1 카테고리를 찾을 수 없습니다. (지역: ${koreanName}, 항목 수: ${currentData.item?.length ?? 0})`
          );
        }

        const mergedObj = {
          baseDate,
          POP: POP.POP.fcstValue,
          PTY: PTY.PTY.obsrValue,
          RN1: RN1.RN1.obsrValue,
          didItRain: PTY.PTY.obsrValue > 0,
        };

        return {
          date: newDate,
          mergedObj,
          message,
          capital,
          administrativeArea,
          ...PTY,
          ...POP,
          ...RN1,
        };
      } catch (error) {
        console.error(
          "Error fetching weather data for capital",
          capital,
          error
        );
        throw error;
      }
    };

    // 요청이 한꺼번에 몰리지 않게 몇 지역씩 나눠 받는다.
    const processedData = [];
    for (let i = 0; i < CAPITALS.length; i += CONCURRENT_CAPITALS) {
      const chunk = CAPITALS.slice(i, i + CONCURRENT_CAPITALS);
      processedData.push(...(await Promise.all(chunk.map(fetchCapital))));
    }
    return processedData;
  } catch (error) {
    console.error("Error processing location data", error);
    throw error;
  }
}

async function writeDataToFile(data, destination, fileName) {
  try {
    const filePath = path.join(DATA_DIR, destination, `${fileName}.js`);

    // Clear require cache to get fresh data
    delete require.cache[require.resolve(filePath)];
    const existingData = require(filePath);
    existingData.weatherData.push(data);

    fs.writeFileSync(
      filePath,
      `module.exports = ${JSON.stringify(existingData)};`
    );

    console.log("Data written to file successfully");
  } catch (error) {
    console.error("Error writing data to file", error);
    throw error;
  }
}

async function processDataAndWriteToFile(capital, fetchingMinutes) {
  try {
    const processedData = await processWeatherData(capital, fetchingMinutes);

    const promises = processedData.map((data) =>
      writeDataToFile(data, data.administrativeArea, "weatherData")
    );

    await Promise.all(promises);

    console.log("All data has been written to files successfully.");
  } catch (error) {
    console.error("Error processing weather data:", error);
    throw error;
  }
}

module.exports = { processDataAndWriteToFile };
