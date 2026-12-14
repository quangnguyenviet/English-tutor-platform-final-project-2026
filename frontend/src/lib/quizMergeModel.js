/**
 * quizMergeModel.js
 * Logic gộp câu hỏi do AI đề xuất vào bài quiz của gia sư, và mapping câu hỏi
 * trên form → payload `pendingQuestions` gửi lên AI.
 *
 * Toàn bộ là pure functions — không phụ thuộc DOM, không gọi API.
 * Dùng cho trang soạn quiz (/tutor/classes/:classId/lessons/quiz/:lessonId).
 *
 * Ngữ nghĩa `index` (khớp backend AiDraftQuestionResponse + AI service
 * schemas.py): `index` là số thứ tự 1-based của câu trong bản nháp hiện tại mà
 * câu AI trả về này THAY thế (gia sư nói "sửa câu số k"). `null` = câu mới →
 * thêm vào cuối.
 *
 * LƯU Ý về cách đánh số: bản nháp gửi lên AI là `buildPendingQuestions(questions)`
 * — đã LOẠI các câu không có nội dung. LLM đánh số 1..N theo đúng thứ tự mảng
 * đó. Vì vậy `index` của AI trỏ tới "câu KHÔNG RỖNG thứ k", KHÔNG phải "vị trí
 * thứ k trong mảng form" (form luôn có 1 câu rỗng ở đầu khi mới mở soạn).
 * Hàm {@link eligiblePositions} ánh xạ giữa hai cách đánh số này.
 */

/** Shape một câu trong form soạn quiz (khớp state `questions`). */
export const BLANK_QUESTION = {
  questionText: "",
  options: ["", "", "", ""],
  correctAnswer: "A",
  explanation: "",
  cefrLevel: "",
  classSkillId: null,
};

/**
 * Chuyển 1 câu AI (shape `AiDraftQuestionResponse`) thành câu form A–D.
 *
 * @param {Object} d - câu AI đề xuất
 * @returns {Object} câu form
 */
export function draftToFormQuestion(d) {
  return {
    questionText: d?.questionText || "",
    options: [d?.optionA || "", d?.optionB || "", d?.optionC || "", d?.optionD || ""],
    correctAnswer: d?.correctAnswer || "A",
    explanation: d?.explanation || "",
    cefrLevel: d?.cefrLevel || "",
    classSkillId: d?.classSkillId ?? null,
  };
}

/**
 * Câu AI không có nội dung → bỏ qua (không đưa vào bài).
 * @param {Object} d
 * @returns {boolean}
 */
export function isBlankDraft(d) {
  return !d || !String(d.questionText || "").trim();
}

/** Câu trên form (shape BLANK_QUESTION) không có nội dung gì. */
function isBlankFormQuestion(q) {
  return !String(q?.questionText || "").trim() && (q?.options || []).every((o) => !String(o || "").trim());
}

/**
 * Vị trí câu cuối mảng NẾU nó là ô trống, dùng để lấp khi thêm câu mới không
 * có vị trí chỉ định — CHỈ xét ô trống Ở CUỐI (ví dụ ô trống mặc định khi mới
 * mở form), KHÔNG xét ô trống nằm giữa bài, để vị trí câu mới luôn nhất quán
 * là CUỐI bài, không "nhảy" vào một vị trí bất ngờ giữa danh sách.
 *
 * @param {Array<Object>} list
 * @returns {number} -1 nếu không có ô trống ở cuối
 */
function trailingBlankIndex(list) {
  const lastIdx = list.length - 1;
  return lastIdx >= 0 && isBlankFormQuestion(list[lastIdx]) ? lastIdx : -1;
}

/**
 * Vị trí (0-based trong mảng câu hỏi) của các câu KHÔNG rỗng — đúng thứ tự
 * đánh số 1..N mà AI nhìn thấy trong `pendingQuestions`.
 *
 * @param {Array<Object>} questions
 * @returns {number[]}
 */
export function eligiblePositions(questions) {
  if (!Array.isArray(questions)) return [];
  const out = [];
  for (let i = 0; i < questions.length; i += 1) {
    if (String(questions[i]?.questionText || "").trim()) out.push(i);
  }
  return out;
}

/**
 * Xác định câu AI sẽ thay câu nào trong bài hiện tại.
 *
 * Khi "index" trỏ tới một câu KHÔNG tồn tại (AI hiểu lầm, hoặc gia sư nhắc
 * tới số câu ngoài phạm vi bài, ví dụ "tăng độ khó câu 8" khi bài chỉ có 7
 * câu), KHÔNG được coi đó là câu mới và tự thêm vào bài — gia sư không yêu
 * cầu thêm câu, AI chỉ hiểu lầm có câu đó. Trường hợp này trả `mode: "invalid"`
 * để nơi gọi BỎ QUA hẳn câu này (không ghi gì vào bài) và chỉ cảnh báo.
 *
 * @param {Object} draft - câu AI đề xuất
 * @param {number} total - số câu KHÔNG RỖNG đang có (tức số câu AI nhìn thấy)
 * @returns {{mode: "replace"|"append"|"invalid", index: number, warning: string|null}}
 *   `index` là 0-based trong danh sách câu không rỗng khi mode = "replace";
 *   null khi mode = "append" (câu mới hợp lệ) hoặc "invalid" (bỏ qua).
 */
export function resolveDraftTarget(draft, total) {
  const raw = draft?.index;
  if (raw === null || raw === undefined || raw === "") {
    return { mode: "append", index: null, warning: null };
  }

  const k = Number(raw);
  if (!Number.isInteger(k)) {
    return {
      mode: "invalid",
      index: null,
      warning: `AI trả về vị trí câu không hợp lệ ("${raw}") — đã bỏ qua, không thêm câu nào.`,
    };
  }

  if (k < 1 || k > total) {
    return {
      mode: "invalid",
      index: null,
      warning: `AI muốn sửa câu ${k} nhưng bài hiện chỉ có ${total} câu — đã bỏ qua, không thêm câu nào.`,
    };
  }

  return { mode: "replace", index: k - 1, warning: null };
}

/**
 * Xác định vị trí chèn một câu MỚI theo `draft.insertAfter` (chỉ có nghĩa khi
 * `draft.index` là null — câu mới). `insertAfter` là số thứ tự 1-based (như
 * AI đếm, tức theo `positions`) của câu có sẵn mà câu mới cần nằm ngay SAU;
 * `0` = chèn lên đầu bản nháp.
 *
 * @param {Object} draft - câu AI đề xuất
 * @param {number[]} positions - vị trí (0-based trong mảng câu hỏi) của các
 *   câu KHÔNG rỗng, như {@link eligiblePositions} trả về
 * @returns {{pos: number|null, warning: string|null}}
 *   `pos` là vị trí 0-based trong mảng câu hỏi HIỆN TẠI (trước khi chèn) mà
 *   câu mới cần được chèn vào trước (splice); `null` = không yêu cầu vị trí
 *   cụ thể → dùng hành vi mặc định (lấp ô trống/thêm cuối).
 */
export function resolveInsertPosition(draft, positions) {
  const raw = draft?.insertAfter;
  if (raw === null || raw === undefined || raw === "") {
    return { pos: null, warning: null };
  }

  const total = Array.isArray(positions) ? positions.length : 0;
  if (total === 0) {
    // Không có câu nào để làm mốc — dùng hành vi mặc định, không cảnh báo.
    return { pos: null, warning: null };
  }

  const k = Number(raw);
  if (!Number.isInteger(k) || k < 0) {
    return {
      pos: null,
      warning: `AI trả về vị trí chèn không hợp lệ ("${raw}") — đã thêm câu vào cuối bài.`,
    };
  }

  if (k > total) {
    return {
      pos: null,
      warning: `AI trả về vị trí chèn ${k} không hợp lệ (bài đang có ${total} câu) — đã thêm câu vào cuối bài.`,
    };
  }

  const pos = k === 0 ? positions[0] : positions[k - 1] + 1;
  return { pos, warning: null };
}

/**
 * Chuyển `deleteIndexes` (số thứ tự 1-based, theo cách đánh số bản nháp mà AI
 * nhìn thấy — xem {@link eligiblePositions}) do AI trả về khi gia sư yêu cầu
 * XÓA câu, thành vị trí 0-based trong mảng câu hỏi hiện tại.
 *
 * @param {Array<number>} deleteIndexes - các số thứ tự AI muốn xóa
 * @param {number[]} positions - vị trí (0-based) của các câu KHÔNG rỗng
 * @returns {{positions: number[], warnings: string[]}}
 *   `positions` đã loại trùng, KHÔNG sắp thứ tự; vị trí ngoài phạm vi bị bỏ
 *   qua kèm cảnh báo (không suy diễn xóa nhầm câu khác).
 */
export function resolveDeleteTargets(deleteIndexes, positions) {
  const total = Array.isArray(positions) ? positions.length : 0;
  const list = Array.isArray(deleteIndexes) ? deleteIndexes : [];
  const warnings = [];
  const seen = new Set();

  for (const raw of list) {
    const k = Number(raw);
    if (!Number.isInteger(k) || k < 1 || k > total) {
      warnings.push(
        `AI muốn xóa câu ${raw} nhưng bài hiện chỉ có ${total} câu — đã bỏ qua, không xóa câu nào.`
      );
      continue;
    }
    seen.add(positions[k - 1]);
  }

  return { positions: [...seen], warnings };
}

/**
 * Gộp một loạt câu AI vào danh sách câu hiện tại.
 *
 * Quy tắc:
 *  - Câu không có nội dung → bỏ qua.
 *  - `index` hợp lệ → thay in-place tại đúng câu (giữ nguyên thứ tự, độ dài).
 *  - `index` lệch (trỏ tới câu không tồn tại) → BỎ QUA hẳn, không thêm câu
 *    mới, kèm cảnh báo (gia sư không yêu cầu thêm câu, AI chỉ hiểu lầm).
 *  - Nhiều câu cùng nhắm một vị trí → câu SAU thắng, câu trước bị bỏ qua kèm cảnh báo.
 *  - Câu mới (index null) ưu tiên lấp ô trống Ở CUỐI bài trước (ví dụ ô trống
 *    mặc định khi form mới mở), trừ khi có `insertAfter` chỉ định vị trí cụ
 *    thể; không có ô trống ở cuối thì thêm vào cuối.
 *
 * @param {Array<Object>} questions - câu hỏi hiện tại trên form
 * @param {Array<Object>} drafts - câu AI đề xuất
 * @returns {{questions: Array<Object>, replaced: number, appended: number,
 *            skipped: number, warnings: string[], touched: number[]}}
 *   `touched` là các index (0-based trong mảng câu hỏi MỚI) vừa bị AI ghi
 *   (câu thay in-place + câu mới — kể cả câu mới lấp ô trống).
 */
export function applyDrafts(questions, drafts) {
  const base = Array.isArray(questions) ? questions : [];
  const list = Array.isArray(drafts) ? drafts : [];

  const next = base.map((q) => ({ ...q, options: [...(q.options || ["", "", "", ""])] }));
  const warnings = [];
  let replaced = 0;
  let appended = 0;
  let skipped = 0;

  // Mọi index của AI được hiểu theo danh sách câu KHÔNG rỗng (như AI thấy).
  const positions = eligiblePositions(base);
  const total = positions.length;

  // Gom các câu "thay" theo vị trí — câu sau ghi đè câu trước.
  const replaceAt = new Map();
  const inserts = [];
  const appends = [];

  for (const draft of list) {
    if (isBlankDraft(draft)) {
      skipped += 1;
      continue;
    }

    const target = resolveDraftTarget(draft, total);
    if (target.mode === "replace") {
      if (replaceAt.has(target.index)) {
        warnings.push(
          `AI trả về 2 câu cùng thay vị trí câu ${target.index + 1} — chỉ giữ câu sau.`
        );
      }
      replaceAt.set(target.index, draft);
      continue;
    }

    if (target.mode === "invalid") {
      // "index" trỏ tới câu không tồn tại — gia sư không yêu cầu thêm câu
      // mới, AI chỉ hiểu lầm có câu đó. BỎ QUA hẳn, không ghi gì vào bài.
      warnings.push(target.warning);
      skipped += 1;
      continue;
    }

    const insertAt = resolveInsertPosition(draft, positions);
    if (insertAt.warning) warnings.push(insertAt.warning);
    if (insertAt.pos != null) {
      inserts.push({ draft, pos: insertAt.pos });
    } else {
      appends.push(draft);
    }
  }

  // Áp các câu "thay" vào đúng vị trí trên form.
  const touched = [];
  for (const [eligibleIdx, draft] of replaceAt) {
    const pos = positions[eligibleIdx];
    if (pos === undefined) continue;
    next[pos] = draftToFormQuestion(draft);
    touched.push(pos);
    replaced += 1;
  }

  // Các câu mới có vị trí chỉ định (insertAfter) → chèn (splice), giữ
  // nguyên thứ tự xuất hiện trong `list` khi trùng vị trí.
  const sortedInserts = inserts
    .map((entry, i) => ({ ...entry, order: i }))
    .sort((a, b) => a.pos - b.pos || a.order - b.order);
  let insertOffset = 0;
  for (const { draft, pos } of sortedInserts) {
    const actualPos = pos + insertOffset;
    next.splice(actualPos, 0, draftToFormQuestion(draft));
    touched.push(actualPos);
    insertOffset += 1;
    appended += 1;
  }

  // Các câu mới không có vị trí chỉ định: lấp ô trống Ở CUỐI bài trước (nếu
  // có), không có thì thêm vào cuối — xem {@link trailingBlankIndex}.
  for (const draft of appends) {
    const blankPos = trailingBlankIndex(next);
    const item = draftToFormQuestion(draft);
    if (blankPos >= 0) {
      next[blankPos] = item;
      touched.push(blankPos);
    } else {
      next.push(item);
      touched.push(next.length - 1);
    }
    appended += 1;
  }

  return {
    questions: next,
    replaced,
    appended,
    skipped,
    warnings,
    touched: touched.sort((a, b) => a - b),
  };
}

/**
 * Mapping câu hỏi trên form → payload `pendingQuestions` gửi lên AI.
 *
 * Câu không có nội dung bị LOẠI bỏ (backend cũng filter vậy) — quan trọng vì
 * LLM đánh số bản nháp 1..N theo đúng thứ tự mảng để hiểu "câu số k"; giữ
 * câu rỗng sẽ làm lệch số thứ tự đó.
 *
 * @param {Array<Object>} questions - câu hỏi hiện tại trên form
 * @returns {Array<Object>} mảng PendingQuestion
 */
export function buildPendingQuestions(questions) {
  if (!Array.isArray(questions)) return [];
  return questions
    .filter((q) => q && String(q.questionText || "").trim())
    .map((q) => ({
      questionText: q.questionText.trim(),
      optionA: (q.options?.[0] || "").trim(),
      optionB: (q.options?.[1] || "").trim(),
      optionC: (q.options?.[2] || "").trim(),
      optionD: (q.options?.[3] || "").trim(),
      correctAnswer: q.correctAnswer || "A",
      explanation: (q.explanation || "").trim() || null,
      cefrLevel: q.cefrLevel || null,
      classSkillId: q.classSkillId ?? null,
    }));
}

/**
 * Tạo danh sách preview-diff từ kết quả AI mà không thay đổi form.
 *
 * Mỗi proposal có `kind`: "replace" (sửa câu có sẵn, `targetIndex` là vị trí
 * 0-based bị thay), "insert" (câu mới, `insertAt` là vị trí 0-based cần chèn
 * vào TRƯỚC — null nếu gia sư không yêu cầu vị trí cụ thể, mặc định thêm vào
 * cuối), hoặc "delete" (xóa câu có sẵn, `targetIndex` là vị trí 0-based cần
 * xóa, `draft` = null).
 *
 * @param {Array<Object>} questions - câu hỏi hiện tại trên form
 * @param {Array<Object>} drafts - câu AI đề xuất (thêm/sửa)
 * @param {Array<number>} [deleteIndexes] - số thứ tự 1-based các câu AI yêu
 *   cầu xóa (`AiChatQuizResponse.deleteIndexes`)
 */
export function buildProposals(questions, drafts, deleteIndexes = []) {
  const base = Array.isArray(questions) ? questions : [];
  const list = Array.isArray(drafts) ? drafts : [];
  const positions = eligiblePositions(base);
  const proposals = [];
  const warnings = [];

  const del = resolveDeleteTargets(deleteIndexes, positions);
  warnings.push(...del.warnings);
  del.positions.forEach((pos, i) => {
    proposals.push({
      id: `ai-delete-${Date.now()}-${i}`,
      kind: "delete",
      draft: null,
      original: base[pos],
      targetIndex: pos,
      insertAt: null,
      status: "PENDING",
    });
  });

  list.forEach((draft, draftIndex) => {
    if (isBlankDraft(draft)) return;
    const target = resolveDraftTarget(draft, positions.length);
    if (target.mode === "invalid") {
      // "index" trỏ tới câu không tồn tại — không tạo preview "câu mới" giả,
      // chỉ cảnh báo để gia sư biết AI hiểu lầm.
      warnings.push(target.warning);
      return;
    }
    let targetIndex = null;
    let insertAt = null;
    if (target.mode === "replace") {
      targetIndex = positions[target.index];
    } else {
      const insertResult = resolveInsertPosition(draft, positions);
      if (insertResult.warning) warnings.push(insertResult.warning);
      insertAt = insertResult.pos;
    }
    proposals.push({
      id: `ai-proposal-${Date.now()}-${draftIndex}`,
      kind: target.mode === "replace" ? "replace" : "insert",
      draft: draftToFormQuestion(draft),
      original: targetIndex == null ? null : base[targetIndex],
      targetIndex,
      insertAt,
      status: "PENDING",
    });
  });

  return { proposals, warnings };
}

/** Áp dụng các preview đã được gia sư duyệt vào form, không mutate input. */
export function applyProposals(questions, proposals) {
  const base = Array.isArray(questions) ? questions : [];
  const next = base.map((q) => ({ ...q, options: [...(q.options || ["", "", "", ""])] }));
  const touched = [];
  let appended = 0;
  let replaced = 0;
  let deleted = 0;

  const accepted = (Array.isArray(proposals) ? proposals : []).filter(
    (p) => p && p.status === "ACCEPTED"
  );

  // 1. Xóa trước (giảm độ dài mảng) — xóa từ vị trí LỚN xuống NHỎ để không
  // cần tính lại vị trí giữa các lượt xóa trong cùng lượt này.
  const deleteTargets = [
    ...new Set(
      accepted
        .filter((p) => p.kind === "delete" && Number.isInteger(p.targetIndex))
        .map((p) => p.targetIndex)
    ),
  ];
  for (const pos of [...deleteTargets].sort((a, b) => b - a)) {
    if (pos < 0 || pos >= next.length) continue;
    next.splice(pos, 1);
    deleted += 1;
  }
  // Vị trí thay/chèn bên dưới được tính trên mảng GỐC (`base`) — phải dịch
  // lại trừ đi số câu đã bị xóa phía TRƯỚC vị trí đó.
  const deletedAsc = [...deleteTargets].sort((a, b) => a - b);
  const shiftAfterDelete = (pos) => pos - deletedAsc.filter((dp) => dp < pos).length;

  // 2. Thay in-place (không đổi độ dài mảng) — xử lý trước insert để vị trí
  // chèn bên dưới không bị lệch do mảng dài ra.
  const toInsert = [];
  const toAppend = [];
  for (const proposal of accepted) {
    if (proposal.kind === "delete") continue;
    const item = {
      ...proposal.draft,
      options: [...(proposal.draft.options || ["", "", "", ""])],
      aiFromAi: true,
    };
    if (Number.isInteger(proposal.targetIndex)) {
      const pos = shiftAfterDelete(proposal.targetIndex);
      if (next[pos]) {
        if (next[pos].questionId != null) item.questionId = next[pos].questionId;
        next[pos] = item;
        touched.push(pos);
        replaced += 1;
        continue;
      }
    }
    if (Number.isInteger(proposal.insertAt)) {
      toInsert.push({ item, pos: shiftAfterDelete(proposal.insertAt) });
    } else {
      toAppend.push(item);
    }
  }

  // Câu mới có vị trí chỉ định → chèn (splice), giữ nguyên thứ tự ban đầu
  // khi trùng vị trí.
  const sortedInserts = toInsert
    .map((entry, i) => ({ ...entry, order: i }))
    .sort((a, b) => a.pos - b.pos || a.order - b.order);
  let insertOffset = 0;
  for (const { item, pos } of sortedInserts) {
    const actualPos = pos + insertOffset;
    next.splice(actualPos, 0, item);
    touched.push(actualPos);
    insertOffset += 1;
    appended += 1;
  }

  // Câu mới không có vị trí chỉ định: chỉ lấp ô trống Ở CUỐI bài (nếu có),
  // không có thì thêm vào cuối — xem {@link trailingBlankIndex}. KHÔNG lấp ô
  // trống nằm giữa bài, để vị trí câu mới luôn nhất quán là CUỐI bài, không
  // "nhảy" vào một vị trí bất ngờ giữa danh sách.
  for (const item of toAppend) {
    const blankIndex = trailingBlankIndex(next);
    if (blankIndex >= 0) {
      next[blankIndex] = item;
      touched.push(blankIndex);
    } else {
      next.push(item);
      touched.push(next.length - 1);
    }
    appended += 1;
  }

  return { questions: next, touched, replaced, appended, deleted };
}
