const { pickEarliestItem } = require("../src/utils/items");

const pop = (fcstDate, fcstTime, fcstValue) => ({
  category: "POP",
  fcstDate,
  fcstTime,
  fcstValue,
});

test("여러 시각 중 첫 예보를 고르고 자정을 넘겨도 순서를 지킨다", () => {
  // XML 파서는 0000을 0으로 읽는다.
  const items = [
    pop(20261228, 0, 30),
    { category: "SKY", fcstDate: 20261227, fcstTime: 2100, fcstValue: 4 },
    pop(20261227, 2100, 60),
    pop(20261227, 2200, 20),
  ];
  expect(pickEarliestItem(items, "POP").POP.fcstValue).toBe(60);
  expect(items[0].fcstTime).toBe(0);
});

test("시각이 없는 실황 항목과 없는 카테고리를 처리한다", () => {
  const items = [{ category: "PTY", obsrValue: 3 }];
  expect(pickEarliestItem(items, "PTY").PTY.obsrValue).toBe(3);
  expect(pickEarliestItem(items, "POP")).toEqual({});
});
