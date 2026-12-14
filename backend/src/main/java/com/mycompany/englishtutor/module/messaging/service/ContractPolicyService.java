package com.mycompany.englishtutor.module.messaging.service;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.messaging.api.ContractPolicyDtos.ContractPolicyClauseRequest;
import com.mycompany.englishtutor.module.messaging.api.ContractPolicyDtos.ContractPolicyContentRequest;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/**
 * Tra cứu và quản lý nội dung điều khoản hợp đồng (bảng {@code contract_policy_versions}). Chỉ thêm version mới,
 * không sửa version cũ, để giữ lịch sử — giống {@link FeePolicyService}. Nội dung render ra dùng để "chốt lại"
 * (snapshot) vào {@code contracts.policy_snapshot} ngay lúc tạo hợp đồng; sau đó sửa chính sách không ảnh hưởng các
 * hợp đồng đã tạo trước đó vì luôn đọc từ snapshot, không đọc lại bảng này.
 */
@Service
@RequiredArgsConstructor
public class ContractPolicyService {

    public record PolicyVersion(Long id, int version, Map<String, Object> content, String note, Long createdBy, String createdAt) {}

    private final JdbcTemplate jdbcTemplate;
    private final MessagingActor actor;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    private static final String SELECT = "SELECT id, version, content::text AS content, note, created_by, created_at "
            + "FROM contract_policy_versions";

    /** Version đang hiệu lực: version lớn nhất hiện có. */
    @Transactional(readOnly = true)
    public PolicyVersion current() {
        List<PolicyVersion> rows = jdbcTemplate.query(SELECT + " ORDER BY version DESC LIMIT 1", this::map);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CONTRACT_POLICY_NOT_FOUND);
        }
        return rows.get(0);
    }

    @Transactional(readOnly = true)
    public List<PolicyVersion> listHistory() {
        return jdbcTemplate.query(SELECT + " ORDER BY version DESC", this::map);
    }

    /** Thêm một version mới (không sửa version cũ để giữ lịch sử); có hiệu lực ngay cho hợp đồng tiếp theo. */
    @Transactional
    public PolicyVersion createVersion(ContractPolicyContentRequest request, HttpServletRequest http) {
        Long userId = actor.currentUserId();
        String contentJson = writeJson(toContentMap(request));
        Long id = jdbcTemplate.queryForObject(
                """
                INSERT INTO contract_policy_versions (version, content, note, created_by)
                VALUES ((SELECT COALESCE(MAX(version), 0) + 1 FROM contract_policy_versions), ?::jsonb, ?, ?)
                RETURNING id
                """,
                Long.class, contentJson, request.note(), userId);
        auditLogService.log(userId, "UPDATE_CONTRACT_POLICY", "CONTRACT_POLICY", id, Map.of(), http);
        return listHistory().stream().filter(v -> v.id().equals(id)).findFirst().orElseThrow();
    }

    /**
     * Dựng nội dung hiển thị (giữ đúng hình dạng cũ của {@code ContractPolicy.snapshot()}: khoá
     * {@code serviceFee}/{@code trialSession}/{@code standardTerms}) từ {@code content} của một version, theo
     * {@code classMode} (ONLINE|AT_HOME) và tỷ lệ phí đã chốt cho hợp đồng này. {@code feePercentage} có thể
     * {@code null} khi chỉ xem trước trước khi tạo hợp đồng (chưa biết tỷ lệ phí áp dụng).
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> render(Map<String, Object> content, String classMode, BigDecimal feePercentage) {
        boolean online = "ONLINE".equals(classMode);
        String feeReplacement = feePercentage != null
                ? "**" + formatPercent(feePercentage) + "%**"
                : "**tỷ lệ phí hiện hành của trung tâm**";

        String serviceFeeBody = (String) content.get(online ? "serviceFeeOnline" : "serviceFeeAtHome");
        List<Map<String, String>> serviceFee = parseBody(serviceFeeBody == null ? null : serviceFeeBody.replace("**{fee}%**", feeReplacement));
        List<Map<String, String>> trialSession = parseBody((String) content.get("trialSession"));

        List<Map<String, Object>> standardTerms = ((List<Map<String, Object>>) content.get("clauses")).stream()
                .map(clause -> {
                    String titleAtHome = (String) clause.get("titleAtHome");
                    String bodyAtHome = (String) clause.get("bodyAtHome");
                    String title = (online || titleAtHome == null) ? (String) clause.get("titleOnline") : titleAtHome;
                    String body = (online || bodyAtHome == null) ? (String) clause.get("bodyOnline") : bodyAtHome;
                    Map<String, Object> rendered = new LinkedHashMap<>();
                    rendered.put("title", title);
                    rendered.put("segments", parseBody(body));
                    return rendered;
                })
                .toList();

        return Map.of("serviceFee", serviceFee, "trialSession", trialSession, "standardTerms", standardTerms);
    }

    /** Mỗi dòng không rỗng là một segment; dòng bắt đầu bằng {@code !} là tone "warning", còn lại "normal". */
    private static List<Map<String, String>> parseBody(String body) {
        if (body == null || body.isBlank()) {
            return List.of();
        }
        List<Map<String, String>> segments = new ArrayList<>();
        for (String line : body.split("\n")) {
            String trimmed = line.strip();
            if (trimmed.isEmpty()) {
                continue;
            }
            segments.add(trimmed.startsWith("!")
                    ? Map.of("tone", "warning", "text", trimmed.substring(1).strip())
                    : Map.of("tone", "normal", "text", trimmed));
        }
        return segments;
    }

    private static Map<String, Object> toContentMap(ContractPolicyContentRequest request) {
        Map<String, Object> content = new LinkedHashMap<>();
        content.put("serviceFeeOnline", request.serviceFeeOnline());
        content.put("serviceFeeAtHome", request.serviceFeeAtHome());
        content.put("trialSession", request.trialSession());
        content.put("clauses", request.clauses().stream().map(ContractPolicyService::toClauseMap).toList());
        return content;
    }

    private static Map<String, Object> toClauseMap(ContractPolicyClauseRequest clause) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("titleOnline", clause.titleOnline());
        map.put("titleAtHome", clause.titleAtHome());
        map.put("bodyOnline", clause.bodyOnline());
        map.put("bodyAtHome", clause.bodyAtHome());
        return map;
    }

    private static String formatPercent(BigDecimal value) {
        BigDecimal stripped = value.stripTrailingZeros();
        return stripped.scale() < 0 ? stripped.setScale(0).toPlainString() : stripped.toPlainString();
    }

    private String writeJson(Map<String, Object> content) {
        try {
            return objectMapper.writeValueAsString(content);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    @SuppressWarnings("unchecked")
    private PolicyVersion map(ResultSet rs, int rowNum) throws SQLException {
        Map<String, Object> content;
        try {
            content = objectMapper.readValue(rs.getString("content"), Map.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
        Long createdBy = rs.getObject("created_by") == null ? null : rs.getLong("created_by");
        return new PolicyVersion(rs.getLong("id"), rs.getInt("version"), content, rs.getString("note"), createdBy,
                rs.getTimestamp("created_at").toInstant().toString());
    }
}
