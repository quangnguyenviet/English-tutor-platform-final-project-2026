package com.mycompany.englishtutor.module.complaint.api.response;

import java.util.List;

/** Lớp tìm theo SĐT khi tạo đơn giao dịch bất thường; phụ huynh hoặc gia sư là null khi lớp không có. */
public record AbnormalClassResponse(
        Long classId, String className, String status, String studentName, Party parent, Party tutor) {

    public record Party(String name, String phone, List<BankAccount> accounts) {}

    public record BankAccount(String recipientName, String bankName, String bankAccountNumber) {}
}
