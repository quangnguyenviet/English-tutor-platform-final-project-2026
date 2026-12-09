package com.mycompany.englishtutor.module.quiz.controller;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.mycompany.englishtutor.module.quiz.api.request.AiChatQuizRequest;
import com.mycompany.englishtutor.module.quiz.api.request.CreateQuizRequest;
import com.mycompany.englishtutor.module.quiz.api.request.CreateClassSkillRequest;
import com.mycompany.englishtutor.module.quiz.api.request.AddSystemSkillRequest;
import com.mycompany.englishtutor.module.quiz.api.response.ClassSkillResponse;
import com.mycompany.englishtutor.module.quiz.api.request.UpdateQuizRequest;
import com.mycompany.englishtutor.module.quiz.api.response.AiChatQuizResponse;
import com.mycompany.englishtutor.module.quiz.api.response.QuizDetailResponse;
import com.mycompany.englishtutor.module.quiz.api.response.QuizListItemResponse;
import com.mycompany.englishtutor.module.quiz.api.response.SkillOptionResponse;
import com.mycompany.englishtutor.module.quiz.api.response.SkillProfileItemResponse;
import com.mycompany.englishtutor.module.quiz.service.AiQuizService;
import com.mycompany.englishtutor.module.quiz.service.QuizService;
import com.mycompany.englishtutor.module.student.service.StudentPortalService;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Quiz cho gia sư — lát cắt nhập THỦ CÔNG (API_DESIGN §3.7, FR-13). V16: quiz
 * gắn bài giảng (lessons), không gắn buổi học. Chỉ TUTOR, riêng
 * {@code GET /quizzes/{id}} cho thêm STUDENT (ẩn đáp án câu chưa trả lời);
 * mọi endpoint kiểm tra quyền sở hữu trong service.
 *
 * <p>Kèm trợ lý AI soạn/sửa quiz (ai-chat) + bảng hồ sơ kỹ năng học sinh
 * (skill-profile) — FR-13. Chưa có: import JSON (T8-C1, FR-14). Làm quiz học
 * sinh &amp; Elo nằm ở {@code StudentPortalController}.
 */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@PreAuthorize("hasRole('TUTOR')")
@Tag(name = "Quiz buổi học (gia sư)", description = "Soạn quiz thủ công cho buổi học: tạo nháp, sửa, giao bài, đọc catalog kỹ năng")
public class QuizController {

    private final QuizService quizService;
    private final StudentPortalService studentPortalService;
    private final AiQuizService aiQuizService;

    @PostMapping("/lessons/{lessonId}/quizzes")
    @Operation(
            summary = "Tạo quiz bản nháp cho bài giảng (danh sách câu hỏi do gia sư nhập)",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<QuizDetailResponse>> createQuiz(
            @PathVariable Long lessonId,
            @Valid @RequestBody CreateQuizRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(
                ApiResponse.<QuizDetailResponse>builder()
                        .result(quizService.createQuizForLesson(lessonId, request, httpRequest))
                        .build());
    }

    @GetMapping("/lessons/{lessonId}/quizzes")
    @Operation(
            summary = "Danh sách quiz của bài giảng (card \"Quiz bài giảng\")",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<List<QuizListItemResponse>>> listLessonQuizzes(
            @PathVariable Long lessonId,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(
                ApiResponse.<List<QuizListItemResponse>>builder()
                        .result(quizService.listLessonQuizzes(lessonId, httpRequest))
                        .build());
    }

    @GetMapping("/quizzes/{id}")
    @PreAuthorize("hasAnyRole('TUTOR', 'STUDENT')")
    @Operation(
            summary = "Chi tiết quiz: gia sư xem đủ để sửa; học sinh chỉ thấy đáp án của câu đã trả lời",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<?>> getQuizDetail(
            @PathVariable Long id, Authentication authentication, HttpServletRequest httpRequest) {
        boolean student = AuthorityUtils.authorityListToSet(authentication.getAuthorities()).contains("ROLE_STUDENT");
        Object result = student ? studentPortalService.getQuizDetail(id) : quizService.getQuizDetail(id, httpRequest);
        return ResponseEntity.ok(ApiResponse.<Object>builder().result(result).build());
    }

    @PutMapping("/quizzes/{id}")
    @Operation(
            summary = "Sửa tiêu đề; quiz đã giao chỉ sửa các câu hiện có, không thêm hoặc xóa câu",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<QuizDetailResponse>> updateQuiz(
            @PathVariable Long id,
            @Valid @RequestBody UpdateQuizRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(
                ApiResponse.<QuizDetailResponse>builder()
                        .result(quizService.updateQuiz(id, request, httpRequest))
                        .build());
    }

    @PostMapping("/quizzes/{id}/revoke")
    @Operation(summary = "Thu hồi quiz và đưa về bản nháp", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<QuizDetailResponse>> revokeQuiz(
            @PathVariable Long id, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.<QuizDetailResponse>builder()
                .result(quizService.revokeQuiz(id, httpRequest)).build());
    }

    @PostMapping("/quizzes/{id}/assign")
    @Operation(
            summary = "Giao bài (DRAFT → ASSIGNED), thông báo học sinh",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<QuizDetailResponse>> assignQuiz(
            @PathVariable Long id,
            @jakarta.validation.Valid @org.springframework.web.bind.annotation.RequestBody(required = false)
                    com.mycompany.englishtutor.module.quiz.api.request.AssignQuizRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(
                ApiResponse.<QuizDetailResponse>builder()
                        .result(quizService.assignQuiz(id, request, httpRequest))
                        .build());
    }

    @GetMapping("/classes/{classId}/skills")
    @Operation(summary = "Danh sách skill đang áp dụng cho lớp")
    public ResponseEntity<ApiResponse<List<ClassSkillResponse>>> listClassSkills(@PathVariable Long classId) {
        return ResponseEntity.ok(ApiResponse.<List<ClassSkillResponse>>builder().result(quizService.listClassSkills(classId)).build());
    }

    @PostMapping("/classes/{classId}/skills")
    @Operation(summary = "Tạo skill thuộc lớp")
    public ResponseEntity<ApiResponse<ClassSkillResponse>> createClassSkill(
            @PathVariable Long classId, @Valid @RequestBody CreateClassSkillRequest request) {
        return ResponseEntity.ok(ApiResponse.<ClassSkillResponse>builder().result(quizService.createClassSkill(classId, request)).build());
    }

    @PostMapping("/classes/{classId}/skills/system")
    @Operation(summary = "Thêm skill hệ thống vào lớp")
    public ResponseEntity<ApiResponse<ClassSkillResponse>> addSystemClassSkill(
            @PathVariable Long classId, @Valid @RequestBody AddSystemSkillRequest request) {
        return ResponseEntity.ok(ApiResponse.<ClassSkillResponse>builder().result(quizService.addSystemClassSkill(classId, request)).build());
    }

    @GetMapping("/skills")
    @Operation(
            summary = "Catalog kỹ năng chung (ô chọn khi soạn quiz)",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<List<SkillOptionResponse>>> listSkills() {
        return ResponseEntity.ok(
                ApiResponse.<List<SkillOptionResponse>>builder()
                        .result(quizService.listSkills())
                        .build());
    }

    @PostMapping("/lessons/{lessonId}/quizzes/ai-chat")
    @Operation(
            summary = "Trợ lý AI soạn/sửa quiz (FR-13, V16: scope theo bài giảng): gửi yêu cầu, nhận xét + bộ câu đề xuất",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<AiChatQuizResponse>> aiChatQuiz(
            @PathVariable Long lessonId,
            @Valid @RequestBody AiChatQuizRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(
                ApiResponse.<AiChatQuizResponse>builder()
                        .result(aiQuizService.aiChatQuiz(lessonId, request))
                        .build());
    }

    @PostMapping(
            value = "/lessons/{lessonId}/quizzes/ai-chat/stream",
            produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(
            summary = "Trợ lý AI soạn/sửa quiz (SSE stream): phát status, reply_delta, done, error",
            security = @SecurityRequirement(name = "bearerAuth"))
    public SseEmitter aiChatQuizStream(
            @PathVariable Long lessonId,
            @Valid @RequestBody AiChatQuizRequest request,
            HttpServletRequest httpRequest) {
        return aiQuizService.aiChatQuizStream(lessonId, request);
    }

    @GetMapping("/classes/{classId}/skill-profile")
    @Operation(
            summary = "Bảng thống kê hồ sơ kỹ năng học sinh của lớp (FR-13, drawer SKP)",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<List<SkillProfileItemResponse>>> getStudentSkillProfile(
            @PathVariable Long classId, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(
                ApiResponse.<List<SkillProfileItemResponse>>builder()
                        .result(aiQuizService.getStudentSkillProfile(classId))
                        .build());
    }
}
