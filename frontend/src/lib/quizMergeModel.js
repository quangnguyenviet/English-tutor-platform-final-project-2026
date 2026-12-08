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
 * @param {Object} draft - câu AI đề xuất
 * @param {number} total - số câu KHÔNG RỖNG đang có (tức số câu AI nhìn thấy)
 * @returns {{mode: "replace"|"append", index: number, warning: string|null}}
 *   `index` là 0-based trong danh sách câu không rỗng khi mode = "replace";
 *   null khi mode = "append".
 */
export function resolveDraftTarget(draft, total) {
  const raw = draft?.index;
  if (raw === null || raw === undefined || raw === "") {
    return { mode: "append", index: null, warning: null };
  }

  const k = Number(raw);
  if (!Number.isInteger(k)) {
    return {
      mode: "append",
      index: null,
      warning: `AI trả về vị trí câu không hợp lệ ("${raw}") — đã thêm câu vào cuối bài.`,
    };
  }

  if (k < 1 || k > total) {
    return {
      mode: "append",
      index: null,
      warning: `AI trả về vị trí câu ${k} không hợp lệ (bài đang có ${total} câu) — đã thêm câu vào cuối bài.`,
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
 * Gộp một loạt câu AI vào danh sách câu hiện tại.
 *
 * Quy tắc:
 *  - Câu không có nội dung → bỏ qua.
 *  - `index` hợp lệ → thay in-place tại đúng câu (giữ nguyên thứ tự, độ dài).
 *  - `index` lệch → thêm vào cuối kèm cảnh báo.
 *  - Nhiều câu cùng nhắm một vị trí → câu SAU thắng, câu trước bị bỏ qua kèm cảnh báo.
 *  - Câu mới ưu tiên lấp ô trống trước (form mới mở luôn có 1 câu rỗng ở đầu).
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

    if (target.warning) {
      // Fallback từ "index" lệch — câu này KHÔNG phải câu mới thật, bỏ qua
      // insertAfter và nối vào cuối như trước.
      warnings.push(target.warning);
      appends.push(draft);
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

  // Các câu mới không có vị trí chỉ định: lấp ô trống trước, không có thì
  // thêm vào cuối.
  for (const draft of appends) {
    const blankPos = next.findIndex(
      (q) => !String(q.questionText || "").trim() && q.options.every((o) => !String(o || "").trim())
    );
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
 * `targetIndex` là vị trí 0-based trong state questions mà proposal THAY
 * (replace), null nếu là câu mới. `insertAt` (chỉ có ở câu mới) là vị trí
 * 0-based mà câu mới cần được chèn vào TRƯỚC (theo `draft.insertAfter`),
 * null nếu gia sư không yêu cầu vị trí cụ thể (mặc định thêm vào cuối).
 */
export function buildProposals(questions, drafts) {
  const base = Array.isArray(questions) ? questions : [];
  const list = Array.isArray(drafts) ? drafts : [];
  const positions = eligiblePositions(base);
  const proposals = [];
  const warnings = [];

  list.forEach((draft, draftIndex) => {
    if (isBlankDraft(draft)) return;
    const target = resolveDraftTarget(draft, positions.length);
    let targetIndex = null;
    let insertAt = null;
    if (target.mode === "replace") {
      targetIndex = positions[target.index];
    } else if (target.warning) {
      warnings.push(target.warning);
    } else {
      const insertResult = resolveInsertPosition(draft, positions);
      if (insertResult.warning) warnings.push(insertResult.warning);
      insertAt = insertResult.pos;
    }
    proposals.push({
      id: `ai-proposal-${Date.now()}-${draftIndex}`,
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

  const accepted = (Array.isArray(proposals) ? proposals : []).filter(
    (p) => p && p.status === "ACCEPTED"
  );

  // Thay in-place trước (không đổi độ dài mảng) — xử lý trước để các vị trí
  // chèn (insertAt) bên dưới không bị lệch do mảng dài ra.
  const toInsert = [];
  const toAppend = [];
  for (const proposal of accepted) {
    const item = {
      ...proposal.draft,
      options: [...(proposal.draft.options || ["", "", "", ""])],
      ...(Number.isInteger(proposal.targetIndex) && next[proposal.targetIndex]?.questionId != null
        ? { questionId: next[proposal.targetIndex].questionId }
        : {}),
      aiFromAi: true,
    };
    if (Number.isInteger(proposal.targetIndex) && next[proposal.targetIndex]) {
      next[proposal.targetIndex] = item;
      touched.push(proposal.targetIndex);
      replaced += 1;
      continue;
    }
    if (Number.isInteger(proposal.insertAt)) {
      toInsert.push({ item, pos: proposal.insertAt });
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

  // Câu mới không có vị trí chỉ định: lấp ô trống trước, không có thì thêm vào cuối.
  for (const item of toAppend) {
    const blankIndex = next.findIndex(
      (q) => !String(q?.questionText || "").trim()
        && (q?.options || []).every((option) => !String(option || "").trim())
    );
    if (blankIndex >= 0) {
      next[blankIndex] = item;
      touched.push(blankIndex);
    } else {
      next.push(item);
      touched.push(next.length - 1);
    }
    appended += 1;
  }

  return { questions: next, touched, replaced, appended };
}
