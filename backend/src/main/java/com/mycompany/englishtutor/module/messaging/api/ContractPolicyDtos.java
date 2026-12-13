package com.mycompany.englishtutor.module.messaging.api;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

/** DTO cho API quản lý nội dung điều khoản hợp đồng ({@code contract_policy_versions}). */
public final class ContractPolicyDtos {

    private ContractPolicyDtos() {
    }

    /**
     * Một điều khoản chuẩn. {@code titleAtHome}/{@code bodyAtHome} để trống nghĩa là giống bản Online (đa số điều
     * khoản không khác nhau giữa 2 hình thức học).
     */
    public record ContractPolicyClauseRequest(
            @NotBlank @Size(max = 200) String titleOnline,
            @Size(max = 200) String titleAtHome,
            @NotBlank @Size(max = 4000) String bodyOnline,
            @Size(max = 4000) String bodyAtHome) {}

    public record ContractPolicyContentRequest(
            @NotBlank @Size(max = 4000) String serviceFeeOnline,
            @NotBlank @Size(max = 4000) String serviceFeeAtHome,
            @NotBlank @Size(max = 2000) String trialSession,
            @NotEmpty List<@Valid ContractPolicyClauseRequest> clauses,
            @Size(max = 255) String note) {}
}
