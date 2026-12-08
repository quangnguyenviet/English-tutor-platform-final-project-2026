package com.mycompany.englishtutor.module.quiz.ai.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Response POST /api/v1/ai/quiz/chat — nhận xét của AI + bộ câu hỏi mới
 * (QuizDraftSchema, AD-4). Wire snake_case.
 */
public record AiChatResult(
        String reply,
        List<AiDraftQuestion> questions,
        @JsonProperty("skill_action") String skillAction,
        @JsonProperty("proposed_skill") ProposedSkill proposedSkill,
        @JsonProperty("delete_indexes") List<Integer> deleteIndexes) {

    public record ProposedSkill(
            String name,
            String description,
            @JsonProperty("question_indexes") List<Integer> questionIndexes) {}

    public AiChatResult(String reply, List<AiDraftQuestion> questions) {
        this(reply, questions, "NONE", null, null);
    }

    public List<AiDraftQuestion> safeQuestions() {
        return questions == null ? List.of() : questions;
    }

    /** Số thứ tự (1-based, theo bản nháp đã gửi AI) các câu gia sư yêu cầu xóa. */
    public List<Integer> safeDeleteIndexes() {
        return deleteIndexes == null ? List.of() : deleteIndexes;
    }
}
