package com.mycompany.englishtutor.shared.validation;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;

class ThousandVndValidatorTest {

    private final ThousandVndValidator validator = new ThousandVndValidator();

    @Test
    void acceptsMultiplesOfThousandAndNull() {
        assertThat(validator.isValid(new BigDecimal("215000"), null)).isTrue();
        assertThat(validator.isValid(new BigDecimal("200000.00"), null)).isTrue();
        assertThat(validator.isValid(210_000, null)).isTrue();
        assertThat(validator.isValid(null, null)).isTrue();
    }

    @Test
    void rejectsOtherAmounts() {
        assertThat(validator.isValid(new BigDecimal("200999"), null)).isFalse();
        assertThat(validator.isValid(new BigDecimal("200001"), null)).isFalse();
        assertThat(validator.isValid(new BigDecimal("200000.5"), null)).isFalse();
        assertThat(validator.isValid(200_500, null)).isFalse();
    }
}
