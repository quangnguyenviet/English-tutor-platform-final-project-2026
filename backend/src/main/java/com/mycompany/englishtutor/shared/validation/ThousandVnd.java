package com.mycompany.englishtutor.shared.validation;

import static java.lang.annotation.ElementType.*;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

/** Số tiền VNĐ phải là bội số của 1.000đ; {@code null} được bỏ qua. */
@Target({FIELD, PARAMETER, RECORD_COMPONENT})
@Retention(RUNTIME)
@Constraint(validatedBy = {ThousandVndValidator.class})
public @interface ThousandVnd {
    String message() default "PRICE_NOT_THOUSAND";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
