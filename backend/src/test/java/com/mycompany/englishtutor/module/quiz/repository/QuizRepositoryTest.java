package com.mycompany.englishtutor.module.quiz.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mockingDetails;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

import com.mycompany.englishtutor.module.quiz.api.request.QuizQuestionRequest;

/** Lưu câu hỏi quiz: mức CEFR là trường tuỳ chọn. */
@ExtendWith(MockitoExtension.class)
class QuizRepositoryTest {

    /** Vị trí của cefr_level trong danh sách tham số của câu INSERT (tính từ 0). */
    private static final int CEFR_ARG = 9;

    @Mock
    JdbcTemplate jdbcTemplate;

    @InjectMocks
    QuizRepository quizRepository;

    @Test
    void insertsNullWhenCefrLevelIsMissing() {
        assertNull(insertedCefrLevel(null));
    }

    @Test
    void insertsCefrLevelWhenProvided() {
        assertEquals("B1", insertedCefrLevel("B1"));
    }

    private Object insertedCefrLevel(String cefrLevel) {
        QuizQuestionRequest question = QuizQuestionRequest.builder()
                .questionText("She ___ to school.")
                .optionA("go")
                .optionB("goes")
                .optionC("going")
                .optionD("gone")
                .correctAnswer("B")
                .cefrLevel(cefrLevel)
                .build();

        quizRepository.insertQuizQuestion(1L, 1, question, null);

        Object[] arguments = mockingDetails(jdbcTemplate).getInvocations().iterator().next().getArguments();
        // Mockito trải varargs: phần tử 0 là câu SQL, tiếp theo là các tham số.
        return arguments[CEFR_ARG + 1];
    }
}
