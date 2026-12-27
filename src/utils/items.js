/**
 * 해당 카테고리에서 가장 이른 시각의 항목만 { [category]: item }으로 돌려준다.
 * 예보 응답에는 여러 시각의 POP이 들어 있으므로, 발표 직후 첫 시각을 써야 한다.
 */
function pickEarliestItem(items, category) {
  const time = (item) =>
    Number(`${item.fcstDate ?? 0}${String(item.fcstTime ?? 0).padStart(4, "0")}`);
  const [earliest] = items
    .filter((item) => item.category === category)
    .sort((a, b) => time(a) - time(b));
  return earliest ? { [category]: { ...earliest } } : {};
}

module.exports = { pickEarliestItem };
