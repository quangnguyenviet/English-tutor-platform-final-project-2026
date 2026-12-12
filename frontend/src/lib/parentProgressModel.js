// Tính số liệu trang Tiến độ của con từ dữ liệu GET /parent/progress.

const average = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

/** Điểm thang 10 của bài đã nộp; null khi chưa nộp hoặc bài không có câu hỏi. */
export function quizScore(quiz) {
  if (!quiz.completedAt || !quiz.totalQuestions) return null;
  return Math.round((quiz.correctCount / quiz.totalQuestions) * 100) / 10;
}

/** Các lớp xuất hiện trong dữ liệu của một con, để đổ vào bộ lọc. */
export function classOptions(child) {
  const map = new Map();
  [...child.sessions, ...child.quizzes].forEach((i) => map.set(String(i.classId), i.className || `Lớp #${i.classId}`));
  return [...map].map(([value, label]) => ({ value, label }));
}

export function filterByClass(child, classId) {
  if (!classId) return child;
  const match = (i) => String(i.classId) === classId;
  return { ...child, sessions: child.sessions.filter(match), quizzes: child.quizzes.filter(match) };
}

export function progressStats({ sessions, quizzes }) {
  const done = quizzes.filter((q) => q.completedAt);
  return {
    sessionCount: sessions.length,
    pendingCount: quizzes.length - done.length,
    completionRate: quizzes.length ? Math.round((done.length / quizzes.length) * 100) : null,
    averageScore: average(done.map(quizScore).filter((s) => s !== null)),
  };
}

/** Thứ Hai của tuần chứa ngày đã cho, theo giờ máy người xem. */
function mondayOf(value) {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/** Điểm trung bình theo tuần nộp bài, chỉ gồm tuần có bài, tối đa {@code limit} tuần gần nhất. */
export function weeklyScores(quizzes, limit = 8) {
  const weeks = new Map();
  quizzes.forEach((q) => {
    const score = quizScore(q);
    if (score === null) return;
    const key = mondayOf(q.completedAt).getTime();
    weeks.set(key, [...(weeks.get(key) || []), score]);
  });
  return [...weeks.entries()]
    .sort(([a], [b]) => a - b)
    .slice(-limit)
    .map(([time, scores]) => ({
      week: new Date(time).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
      score: Math.round(average(scores) * 10) / 10,
    }));
}
