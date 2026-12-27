const fs = require("fs");

/**
 * `module.exports = {...};` 형식의 데이터 파일을 읽는다.
 * require로 읽으면 수 MB짜리 기록을 코드로 컴파일해 메모리를 몇 배로 쓴다.
 */
function readDataFile(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
}

/**
 * 임시 파일에 다 쓴 뒤 바꿔치기한다. 쓰는 도중에 꺼져도 원본이 남는다.
 */
function writeDataFile(filePath, data) {
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, `module.exports = ${JSON.stringify(data)};`);
  fs.renameSync(tempPath, filePath);
}

module.exports = { readDataFile, writeDataFile };
