package com.mycompany.englishtutor.shared.validation;

import java.math.BigDecimal;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class ThousandVndValidator implements ConstraintValidator<ThousandVnd, Number> {
    private static final BigDecimal THOUSAND = BigDecimal.valueOf(1000);

    public static boolean isThousand(Number value) {
        return new BigDecimal(value.toString()).remainder(THOUSAND).signum() == 0;
    }

    @Override
    public boolean isValid(Number value, ConstraintValidatorContext context) {
        return value == null || isThousand(value);
    }
}
