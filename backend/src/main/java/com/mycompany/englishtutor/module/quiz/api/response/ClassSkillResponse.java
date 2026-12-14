package com.mycompany.englishtutor.module.quiz.api.response;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class ClassSkillResponse {
    Long classSkillId;
    String name;
    String description;
    String status;
}
