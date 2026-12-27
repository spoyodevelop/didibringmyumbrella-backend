const fs = require("fs");
const os = require("os");
const path = require("path");
const { readDataFile, writeDataFile } = require("../src/utils/dataFile");

let dir;
beforeEach(() => (dir = fs.mkdtempSync(path.join(os.tmpdir(), "data-"))));
afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(dir, { recursive: true });
});

test("쓴 내용을 그대로 읽고 기존 형식을 유지한다", () => {
  const file = path.join(dir, "weatherData.js");
  const data = { weatherData: [{ message: "a}; {b", POP: 60 }] };
  writeDataFile(file, data);
  expect(readDataFile(file)).toEqual(data);
  expect(require(file)).toEqual(data);
  expect(fs.readdirSync(dir)).toEqual(["weatherData.js"]);
});

test("쓰는 도중에 실패해도 원본이 남는다", () => {
  const file = path.join(dir, "weatherData.js");
  writeDataFile(file, { weatherData: [1] });
  const write = fs.writeFileSync;
  jest.spyOn(fs, "writeFileSync").mockImplementation((target) => {
    write(target, "module.exports = {");
    throw new Error("중단");
  });
  expect(() => writeDataFile(file, { weatherData: [1, 2] })).toThrow("중단");
  expect(readDataFile(file)).toEqual({ weatherData: [1] });
});
