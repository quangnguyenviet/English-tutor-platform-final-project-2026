package com.mycompany.englishtutor.module.tutor.api.request;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

class TutorBankAccountRequestTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private static TutorBankAccountRequest request(String name, String bank, String number) {
        return TutorBankAccountRequest.builder().accountName(name).bankName(bank).accountNumber(number).build();
    }

    @Test
    void validAccount_hasNoViolations() {
        assertTrue(validator.validate(request("Phạm Ngọc Gia Sư", "Techcombank", "9876543210")).isEmpty());
    }

    @Test
    void blankFields_areRejected() {
        assertEquals(3, validator.validate(request(" ", "", null)).size());
    }

    @Test
    void accountNumberWithLettersOrTooShort_isRejected() {
        assertEquals(1, validator.validate(request("Phạm Ngọc Gia Sư", "Techcombank", "98A76")).size());
        assertEquals(1, validator.validate(request("Phạm Ngọc Gia Sư", "Techcombank", "12345")).size());
        assertEquals(1, validator.validate(request("Phạm Ngọc Gia Sư", "Techcombank", "1".repeat(21))).size());
    }
}
