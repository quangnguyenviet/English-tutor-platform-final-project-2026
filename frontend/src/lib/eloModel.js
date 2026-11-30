/**
 * Hạng Elo chỉ dùng để hiển thị và tạo động lực cho học sinh; điểm Elo vẫn do backend tính.
 * `min` là mốc Elo thấp nhất của hạng. Elo khởi điểm 1000 nên học sinh mới bắt đầu ở hạng Bạc.
 */
export const ELO_TIERS = [
  { key: "bronze", name: "Đồng", min: 0 },
  { key: "silver", name: "Bạc", min: 1000 },
  { key: "gold", name: "Vàng", min: 1100 },
  { key: "platinum", name: "Bạch Kim", min: 1200 },
  { key: "diamond", name: "Kim Cương", min: 1350 },
  { key: "master", name: "Cao Thủ", min: 1500 },
];

/** Hạng hiện tại, hạng kế tiếp, số điểm còn thiếu và phần trăm tiến độ trong hạng. */
export function getEloRank(elo) {
  const value = Math.max(0, Math.round(Number(elo) || 0));
  const index = ELO_TIERS.findLastIndex((tier) => value >= tier.min);
  const tier = ELO_TIERS[index];
  const next = ELO_TIERS[index + 1] ?? null;
  return {
    elo: value,
    index,
    tier,
    next,
    pointsToNext: next ? next.min - value : 0,
    progress: next ? Math.round(((value - tier.min) / (next.min - tier.min)) * 100) : 100,
  };
}

/** Lời cổ vũ sau mỗi câu, dựa trên đúng/sai và chuỗi câu đúng liên tiếp. */
export function answerCheer(correct, streak = 0) {
  if (!correct) return "Chưa trúng, ôn lại câu này để gỡ điểm nhé";
  if (streak >= 5) return "Phong độ tuyệt vời";
  if (streak >= 3) return "Đang vào guồng rồi";
  if (streak === 2) return "Hai câu đúng liên tiếp";
  return "Ghi điểm";
}

/** Tiêu đề tổng kết theo tỷ lệ đúng. */
export function resultHeadline(correct, total) {
  if (!total) return "Hoàn thành bài quiz";
  const ratio = correct / total;
  if (ratio === 1) return "Hoàn hảo, đúng tất cả";
  if (ratio >= 0.8) return "Xuất sắc";
  if (ratio >= 0.5) return "Làm tốt lắm";
  return "Cố lên, lần sau sẽ tốt hơn";
}
