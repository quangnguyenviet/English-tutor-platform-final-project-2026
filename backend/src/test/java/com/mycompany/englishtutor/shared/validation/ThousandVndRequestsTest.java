package com.mycompany.englishtutor.shared.validation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.matching.api.request.CreateClassRequest;
import com.mycompany.englishtutor.module.matching.api.request.UpdateClassRequest;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos;
import com.mycompany.englishtutor.module.messaging.api.PostingDtos;
import com.mycompany.englishtutor.module.payment.service.ParentTuitionService;
import com.mycompany.englishtutor.module.tutor.api.request.TutorProfileUpsertRequest;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

class ThousandVndRequestsTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void everyPriceFieldRejectsNonThousandValue() {
        assertRejected(CreateClassRequest.class, "pricePerSession", new BigDecimal("200500"));
        assertRejected(UpdateClassRequest.class, "pricePerSession", new BigDecimal("200500"));
        assertRejected(TutorProfileUpsertRequest.PriceDto.class, "pricePerSession", 200_500);
        assertRejected(ChatDtos.ContractRequest.class, "pricePerSession", new BigDecimal("200500"));
        assertRejected(PostingDtos.CreatePostingRequest.class, "referencePrice", new BigDecimal("200500"));
    }

    @Test
    void tuitionRequestRejectsNonThousandPrice() {
        ParentTuitionService service = org.mockito.Mockito.mock(ParentTuitionService.class,
                org.mockito.Mockito.CALLS_REAL_METHODS);

        AppException ex = assertThrows(AppException.class, () -> service.request(1L, new BigDecimal("200500")));

        assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.PRICE_NOT_THOUSAND);
    }

    private void assertRejected(Class<?> type, String field, Object value) {
        assertThat(validator.validateValue(type, field, value))
                .extracting(v -> v.getMessage()).containsExactly("PRICE_NOT_THOUSAND");
    }
}
