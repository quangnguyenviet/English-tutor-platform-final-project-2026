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
        @JsonProperty("proposed_skill") ProposedSkill proposedSkill) {

    public record ProposedSkill(
            String name,
            String description,
            @JsonProperty("question_indexes") List<Integer> questionIndexes) {}

    public AiChatResult(String reply, List<AiDraftQuestion> questions) {
        this(reply, questions, "NONE", null);
    }

    public List<AiDraftQuestion> safeQuestions() {
        return questions == null ? List.of() : questions;
    }
}
