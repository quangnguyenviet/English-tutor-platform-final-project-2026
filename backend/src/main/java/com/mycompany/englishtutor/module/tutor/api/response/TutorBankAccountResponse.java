package com.mycompany.englishtutor.module.tutor.api.response;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Tài khoản nhận tiền của gia sư; các trường null khi gia sư chưa nhập. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TutorBankAccountResponse {
    String accountName;
    String bankName;
    String accountNumber;
}
