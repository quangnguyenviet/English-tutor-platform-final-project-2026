package com.mycompany.englishtutor.module.matching.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.matching.api.request.CancelClassRequest;
import com.mycompany.englishtutor.module.matching.api.request.CreateClassRequest;
import com.mycompany.englishtutor.module.matching.api.request.LinkParentRequest;
import com.mycompany.englishtutor.module.matching.api.request.ParentCheckRequest;
import com.mycompany.englishtutor.module.matching.api.request.RematchMatchRequest;
import com.mycompany.englishtutor.module.matching.api.request.UpdateClassRequest;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestDetailResponse;
import com.mycompany.englishtutor.module.matching.api.response.ParentCheckResponse;
import com.mycompany.englishtutor.module.matching.repository.StaffClassRequestQueryRepository;
import com.mycompany.englishtutor.module.matching.service.MatchingLifecycleSupport.ClassSnapshot;
import com.mycompany.englishtutor.module.payment.service.PaymentService;
import com.mycompany.englishtutor.module.tutor.domain.Tutor;
import com.mycompany.englishtutor.module.tutor.repository.TutorRepository;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/** Unit test máy trạng thái Lớp cần gia sư sau khi gộp Đơn ghép lớp. */
@ExtendWith(MockitoExtension.class)
class StaffClassRequestServiceTest {

    private static final Long REQUEST_ID = 5L;
    private static final Long CLASS_ID = 21L;
    private static final Long TUTOR_ID = 3L;
    private static final Long OTHER_TUTOR_ID = 4L;
    private static final Long STUDENT_ID = 8L;
    private static final Long PARENT_ID = 2L;

    @Mock
    JdbcTemplate jdbcTemplate;

    @Mock
    StaffClassRequestQueryRepository queryRepository;

    @Mock
    TutorRepository tutorRepository;

    @Mock
    UserRepository userRepository;

    @Mock
    AuditLogService auditLogService;

    @Mock
    PasswordEncoder passwordEncoder;

    @Mock
    PaymentService paymentService;

    @Mock
    MatchingLifecycleSupport lifecycle;

    @Mock
    ParentResolver parentResolver;

    @Mock
    ParentAccountService parentAccountService;

    @Mock
    com.mycompany.englishtutor.module.messaging.service.PostingOwnerService postingOwner;

    @InjectMocks
    StaffClassRequestService service;

    // ---------------------------------------------------------------- rematch

    @Test
    void rematch_trialClass_closesClassTerminatesTutorReopensRejectedAndMovesToRematch() {
        givenRequest("MATCHED", TUTOR_ID, STUDENT_ID, null);
        givenDetail();
        when(lifecycle.findLatestClass(REQUEST_ID)).thenReturn(Optional.of(classWith("TRIAL", null)));
        when(lifecycle.reopenRejectedApplications(REQUEST_ID)).thenReturn(List.of(OTHER_TUTOR_ID));

        service.rematch(REQUEST_ID, new RematchMatchRequest("  Học sinh chưa hợp phương pháp  "), null);

        InOrder order = inOrder(lifecycle, jdbcTemplate);
        order.verify(lifecycle).closeOpenClasses(REQUEST_ID);
        order.verify(lifecycle).terminateTutor(REQUEST_ID, TUTOR_ID);
        order.verify(lifecycle).reopenRejectedApplications(REQUEST_ID);
        order.verify(jdbcTemplate).update(contains("SET status = 'REMATCH'"), any(), eq(REQUEST_ID));
        verify(auditLogService).log(any(), eq("REMATCH_CLASS_REQUEST"), eq("CLASS_REQUEST"), eq(REQUEST_ID), any(), any());
        verify(lifecycle).notifyUser(eq(TUTOR_ID), anyString(), contains("Học sinh chưa hợp phương pháp"), eq("CLASS"), eq(CLASS_ID));
        verify(lifecycle).notifyUser(eq(STUDENT_ID), anyString(), anyString(), eq("CLASS"), eq(CLASS_ID));
        verify(lifecycle).notifyUser(eq(OTHER_TUTOR_ID), anyString(), anyString(), eq("CLASS_REQUEST"), eq(REQUEST_ID));
    }

    @Test
    void rematch_classAlreadyActive_throwsNotTrial() {
        givenRequest("MATCHED", TUTOR_ID, STUDENT_ID, null);
        when(lifecycle.findLatestClass(REQUEST_ID)).thenReturn(Optional.of(classWith("ACTIVE", LocalDate.now())));

        AppException ex = assertThrows(AppException.class,
                () -> service.rematch(REQUEST_ID, new RematchMatchRequest("Lý do"), null));

        assertEquals(ErrorCode.MATCH_REQUEST_NOT_TRIAL, ex.getErrorCode());
        verify(lifecycle, never()).closeOpenClasses(anyLong());
    }

    @Test
    void rematchClass_fromComplaint_acceptsActiveClassWithinSevenDays() {
        givenRequest("MATCHED", TUTOR_ID, STUDENT_ID, null);
        when(lifecycle.findLatestClass(REQUEST_ID))
                .thenReturn(Optional.of(classWith("ACTIVE", MatchingLifecycleSupport.today().minusDays(3))));
        when(lifecycle.reopenRejectedApplications(REQUEST_ID)).thenReturn(List.of());

        service.rematchClass(REQUEST_ID, "Phụ huynh muốn đổi gia sư", true, null);

        verify(lifecycle).closeOpenClasses(REQUEST_ID);
        verify(lifecycle).terminateTutor(REQUEST_ID, TUTOR_ID);
        verify(jdbcTemplate).update(contains("SET status = 'REMATCH'"), any(), eq(REQUEST_ID));
        verify(lifecycle).notifyUser(eq(TUTOR_ID), eq("Lớp học đã kết thúc theo khiếu nại"), anyString(),
                eq("CLASS"), eq(CLASS_ID));
    }

    @Test
    void rematch_cancelledRequest_throwsAlreadyCancelled() {
        givenRequest("CANCELLED", null, STUDENT_ID, null);

        AppException ex = assertThrows(AppException.class,
                () -> service.rematch(REQUEST_ID, new RematchMatchRequest("Lý do"), null));

        assertEquals(ErrorCode.CLASS_REQUEST_ALREADY_CANCELLED, ex.getErrorCode());
    }

    @Test
    void rematch_missingRequest_throwsNotFound() {
        when(jdbcTemplate.queryForList(contains("FOR UPDATE"), eq((Object) REQUEST_ID))).thenReturn(List.of());

        AppException ex = assertThrows(AppException.class,
                () -> service.rematch(REQUEST_ID, new RematchMatchRequest("Lý do"), null));

        assertEquals(ErrorCode.CLASS_REQUEST_NOT_FOUND, ex.getErrorCode());
    }

    // ----------------------------------------------------------------- cancel

    @Test
    void cancel_duringTrial_terminatesSelectedTutorAndRejectsPending() {
        givenRequest("MATCHED", TUTOR_ID, STUDENT_ID, null);
        when(lifecycle.findLatestClass(REQUEST_ID)).thenReturn(Optional.of(classWith("TRIAL", null)));

        service.cancel(REQUEST_ID, new CancelClassRequest("Phụ huynh không tìm gia sư nữa"), null);

        verify(lifecycle).closeOpenClasses(REQUEST_ID);
        verify(lifecycle).terminateTutor(REQUEST_ID, TUTOR_ID);
        verify(lifecycle).rejectPendingApplications(REQUEST_ID);
        verify(jdbcTemplate).update(contains("status = 'CANCELLED'"), eq("Phụ huynh không tìm gia sư nữa"), any(), eq(REQUEST_ID));
    }

    @Test
    void cancel_openRequest_notifiesApplicantsWithoutTerminatingAnyone() {
        givenRequest("OPEN", null, null, "Lê Hoàng Nam");
        when(lifecycle.findLatestClass(REQUEST_ID)).thenReturn(Optional.empty());

        service.cancel(REQUEST_ID, new CancelClassRequest("Phụ huynh đổi ý"), null);

        verify(jdbcTemplate).update(contains("FROM class_applications"),
                eq("Lớp cần gia sư đã bị hủy"), contains("Phụ huynh đổi ý"), eq(REQUEST_ID), eq(REQUEST_ID));
        verify(lifecycle, never()).terminateTutor(anyLong(), anyLong());
        verify(lifecycle, never()).notifyUser(any(), any(), any(), any(), any());
    }

    @Test
    void cancel_activeClass_isBlockedAndPointsToComplaint() {
        givenRequest("MATCHED", TUTOR_ID, STUDENT_ID, null);
        when(lifecycle.findLatestClass(REQUEST_ID))
                .thenReturn(Optional.of(classWith("ACTIVE", MatchingLifecycleSupport.today().minusDays(3))));

        AppException ex = assertThrows(AppException.class,
                () -> service.cancel(REQUEST_ID, new CancelClassRequest("Hủy lớp chính thức"), null));

        assertEquals(ErrorCode.CLASS_REQUEST_CANCEL_EXPIRED, ex.getErrorCode());
        verify(lifecycle, never()).closeOpenClasses(anyLong());
    }

    @Test
    void cancelForComplaint_activeClass_isAllowed() {
        givenRequest("MATCHED", TUTOR_ID, STUDENT_ID, null);
        when(lifecycle.findLatestClass(REQUEST_ID))
                .thenReturn(Optional.of(classWith("ACTIVE", MatchingLifecycleSupport.today().minusDays(20))));

        service.cancelForComplaint(REQUEST_ID, "Theo khiếu nại", null);

        verify(lifecycle).terminateTutor(REQUEST_ID, TUTOR_ID);
    }

    @Test
    void cancelWindow_expiresOnlyAfterDeadlineAndOnlyForMatchedClasses() {
        LocalDate activeFrom = LocalDate.of(2026, 1, 1);
        assertFalse(classWith("ACTIVE", activeFrom).isCancelExpired(activeFrom.plusDays(7)));
        assertTrue(classWith("ACTIVE", activeFrom).isCancelExpired(activeFrom.plusDays(8)));
        assertFalse(classWith("TRIAL", null).isCancelExpired(activeFrom.plusDays(100)));
    }

    // ---------------------------------------------------------------- confirm







    // -------------------------------------------------------- designated tutor





    // ---------------------------------------------------------------- publish

    @Test
    void publish_withPendingStudentName_doesNotCreateAccount() {
        Map<String, Object> row = givenRequest("WORKING", null, null, "Lê Hoàng Nam");
        row.put("class_requirement", "IELTS 6.5");
        row.put("teaching_mode", "ONLINE");
        row.put("price_per_session", BigDecimal.valueOf(300000));
        givenDetail();

        service.publish(REQUEST_ID, null);

        verify(jdbcTemplate).update(contains("status = 'OPEN'"), eq(PARENT_ID), any(), eq(REQUEST_ID));
        verify(userRepository, never()).save(any());
        verify(parentAccountService, never()).ensureParent(anyString(), anyString());
    }

    @Test
    void publish_fromNew_requiresStartingProcessingFirst() {
        givenRequest("NEW", null, null, "Lê Hoàng Nam");

        AppException ex = assertThrows(AppException.class, () -> service.publish(REQUEST_ID, null));

        assertEquals(ErrorCode.CLASS_REQUEST_NOT_WORKING, ex.getErrorCode());
    }

    @Test
    void publish_missingClassRequirement_throwsNotReady() {
        givenRequest("WORKING", null, null, null);

        AppException ex = assertThrows(AppException.class, () -> service.publish(REQUEST_ID, null));

        assertEquals(ErrorCode.CLASS_REQUEST_NOT_READY, ex.getErrorCode());
    }

    // ----------------------------------------------------------------- update

    @Test
    void update_rematchWithLockedField_throwsFieldLocked() {
        givenRequest("REMATCH", null, STUDENT_ID, null);

        AppException ex = assertThrows(AppException.class, () -> service.update(
                REQUEST_ID, UpdateClassRequest.builder().grade("Lớp 10").build(), null));

        assertEquals(ErrorCode.CLASS_REQUEST_FIELD_LOCKED, ex.getErrorCode());
    }

    @Test
    void update_rematchAllowedFields_notifiesApplicants() {
        givenRequest("REMATCH", null, STUDENT_ID, null);
        when(lifecycle.findLatestClass(REQUEST_ID)).thenReturn(Optional.of(classWith("TRIAL_FAIL", null)));
        givenDetail();

        service.update(REQUEST_ID, UpdateClassRequest.builder()
                .pricePerSession(BigDecimal.valueOf(350000))
                .tutorRequirement("IELTS 8.0")
                .build(), null);

        verify(jdbcTemplate).update(contains("FROM class_applications"),
                eq("Lớp bạn ứng tuyển đã cập nhật thông tin"), anyString(), eq(REQUEST_ID), eq(REQUEST_ID));
    }

    @Test
    void update_rematchWithAddressChange_throwsFieldLocked() {
        givenRequest("REMATCH", null, STUDENT_ID, null);

        AppException ex = assertThrows(AppException.class, () -> service.update(
                REQUEST_ID, UpdateClassRequest.builder().address("12 Nguyễn Trãi").build(), null));

        assertEquals(ErrorCode.CLASS_REQUEST_FIELD_LOCKED, ex.getErrorCode());
    }

    @Test
    void update_newRequest_savesSessionsPerWeek() {
        givenRequest("WORKING", null, null, "Lê Hoàng Nam");
        givenDetail();

        service.update(REQUEST_ID, UpdateClassRequest.builder().sessionsPerWeek(3).build(), null);

        verify(jdbcTemplate).update(contains("sessions_per_week  = COALESCE"),
                any(), any(), any(), eq(3), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), eq(REQUEST_ID));
    }

    @Test
    void update_openRequest_throwsNotEditable() {
        givenRequest("OPEN", null, null, "Lê Hoàng Nam");

        AppException ex = assertThrows(AppException.class,
                () -> service.update(REQUEST_ID, new UpdateClassRequest(), null));

        assertEquals(ErrorCode.CLASS_REQUEST_NOT_EDITABLE, ex.getErrorCode());
    }

    @Test
    void update_newRequestWithoutAccount_keepsGradeOnRequest() {
        givenRequest("WORKING", TUTOR_ID, null, null);
        givenDetail();

        service.update(REQUEST_ID, UpdateClassRequest.builder().grade("Lớp 10").build(), null);

        verify(jdbcTemplate).update(contains("student_grade         = COALESCE"),
                eq("Lớp 10"), any(), eq(REQUEST_ID));
        verify(userRepository, never()).save(any());
    }

    // ------------------------------------------------------- phụ huynh theo SĐT

    @Test
    void create_phoneOfAnotherParent_rejectsWithoutCreatingClass() {
        when(parentResolver.resolve("Lê Thị Hoa", "0984453212"))
                .thenReturn(new ParentResolver.Parent(PARENT_ID, "Phạm Công Minh"));

        AppException ex = assertThrows(AppException.class, () -> service.create(createRequest("Lê Thị Hoa", null), null));

        assertEquals(ErrorCode.PARENT_PHONE_BELONGS_TO_OTHER, ex.getErrorCode());
        verify(auditLogService, never()).log(any(), any(), any(), any(), any(), any());
    }

    @Test
    void create_sameParentInternationalPhone_createsClassForExistingParent() {
        when(parentResolver.resolve("pham cong minh", "0984453212"))
                .thenReturn(new ParentResolver.Parent(PARENT_ID, "Phạm Công Minh"));
        when(jdbcTemplate.queryForObject(contains("INSERT INTO class_requests"), eq(Long.class), any(Object[].class)))
                .thenReturn(REQUEST_ID);
        givenDetail();

        service.create(createRequest("pham cong minh", "+84984453212"), null);

        verify(auditLogService).log(any(), eq("CREATE_CLASS_REQUEST"), eq("CLASS_REQUEST"), eq(REQUEST_ID), any(), any());
    }

    @Test
    void checkParent_nameDiffers_returnsStoredName() {
        when(parentResolver.findByPhone("0984453212"))
                .thenReturn(Optional.of(new ParentResolver.Parent(PARENT_ID, "Phạm Công Minh")));

        ParentCheckResponse result = service.checkParent(new ParentCheckRequest("+84984453212", "Lê Thị Hoa"));

        assertTrue(result.isExists());
        assertFalse(result.isNameMatches());
        assertEquals("Phạm Công Minh", result.getParentName());
    }

    @Test
    void checkParent_unknownPhone_isNotConflict() {
        when(parentResolver.findByPhone("0984453212")).thenReturn(Optional.empty());

        ParentCheckResponse result = service.checkParent(new ParentCheckRequest("0984453212", "Lê Thị Hoa"));

        assertFalse(result.isExists());
        assertTrue(result.isNameMatches());
    }

    // ------------------------------------------------------------ linkParent

    @Test
    void linkParent_newPhone_createsParentAndLinksRequest() {
        givenRequest("WORKING", null, STUDENT_ID, null);
        when(parentResolver.findByPhone("0987654321")).thenReturn(Optional.empty());
        when(parentResolver.resolve("Lê Thị Mai", "0987654321"))
                .thenReturn(new ParentResolver.Parent(99L, "Lê Thị Mai"));
        givenDetail();

        service.linkParent(REQUEST_ID,
                LinkParentRequest.builder().parentName("Lê Thị Mai").phone("0987654321").email("mai@gmail.com").build(),
                null);

        verify(parentAccountService).ensureParent("Lê Thị Mai", "0987654321");
        verify(jdbcTemplate).update(contains("UPDATE parents SET email"), eq("mai@gmail.com"), eq(99L));
        verify(jdbcTemplate).update(contains("UPDATE class_requests SET parent_id"), eq(99L), eq(REQUEST_ID));
        verify(auditLogService).log(any(), eq("LINK_CLASS_REQUEST_PARENT"), eq("CLASS_REQUEST"), eq(REQUEST_ID), any(), any());
    }

    @Test
    void linkParent_existingPhoneSameName_linksWithoutTouchingParentFields() {
        givenRequest("WORKING", null, STUDENT_ID, null);
        when(parentResolver.findByPhone("0987654321"))
                .thenReturn(Optional.of(new ParentResolver.Parent(99L, "Lê Thị Mai")));
        givenDetail();

        service.linkParent(REQUEST_ID,
                LinkParentRequest.builder().parentName("Lê Thị Mai").phone("0987654321").build(), null);

        verify(jdbcTemplate, never()).update(contains("UPDATE parents SET email"), any(), any());
        verify(jdbcTemplate).update(contains("UPDATE class_requests SET parent_id"), eq(99L), eq(REQUEST_ID));
    }

    @Test
    void linkParent_existingPhoneDifferentName_throwsBelongsToOther() {
        givenRequest("WORKING", null, STUDENT_ID, null);
        when(parentResolver.findByPhone("0987654321"))
                .thenReturn(Optional.of(new ParentResolver.Parent(99L, "Lê Thị Mai")));

        AppException ex = assertThrows(AppException.class, () -> service.linkParent(REQUEST_ID,
                LinkParentRequest.builder().parentName("Nguyễn Văn Khác").phone("0987654321").build(), null));

        assertEquals(ErrorCode.PARENT_PHONE_BELONGS_TO_OTHER, ex.getErrorCode());
        verify(jdbcTemplate, never()).update(contains("UPDATE class_requests SET parent_id"), any(), any());
    }

    @Test
    void linkParent_rematch_throwsFieldLocked() {
        givenRequest("REMATCH", null, STUDENT_ID, null);

        AppException ex = assertThrows(AppException.class, () -> service.linkParent(REQUEST_ID,
                LinkParentRequest.builder().parentName("Lê Thị Mai").phone("0987654321").build(), null));

        assertEquals(ErrorCode.CLASS_REQUEST_FIELD_LOCKED, ex.getErrorCode());
    }

    @Test
    void searchParents_shortPrefix_returnsEmptyWithoutQuerying() {
        List<com.mycompany.englishtutor.module.matching.api.response.ParentSearchItem> result = service.searchParents("09");

        assertTrue(result.isEmpty());
        verify(jdbcTemplate, never()).queryForList(contains("FROM parents"), anyString());
    }

    // ----------------------------------------------------------------- helper

    private static CreateClassRequest createRequest(String parentName, String phone) {
        return CreateClassRequest.builder()
                .parentName(parentName)
                .phone(phone == null ? "0984453212" : phone)
                .classRequirement("IELTS 6.5")
                .teachingMode("ONLINE")
                .pricePerSession(BigDecimal.valueOf(300000))
                .build();
    }

    private Map<String, Object> givenRequest(String status, Long tutorId, Long studentId, String studentName) {
        Map<String, Object> row = new HashMap<>();
        row.put("id", REQUEST_ID);
        row.put("parent_id", PARENT_ID);
        row.put("requested_tutor_id", tutorId);
        row.put("student_id", studentId);
        row.put("status", status);
        row.put("student_name", studentName);
        row.put("price_per_session", BigDecimal.valueOf(300000));
        when(jdbcTemplate.queryForList(contains("FOR UPDATE"), eq((Object) REQUEST_ID))).thenReturn(List.of(row));
        return row;
    }

    private void givenActiveTutor(Long tutorId) {
        when(tutorRepository.findPublicByIdAndProfileStatus(eq(tutorId), anyString()))
                .thenReturn(Optional.of(new Tutor()));
    }

    // ---------------------------------------------------------------- hạn nộp phí nhận lớp

    private void givenDirectTrialClass(java.util.List<String> parentTuition) {
        when(jdbcTemplate.queryForList(contains("FROM classes c WHERE c.id = ?"), eq(CLASS_ID)))
                .thenReturn(java.util.List.of(java.util.Map.of("id", CLASS_ID, "tutor_id", TUTOR_ID,
                        "student_id", STUDENT_ID, "class_name", "Lớp 10", "status", "TRIAL", "contract_id", 7L)));
        when(jdbcTemplate.queryForMap(contains("FROM contracts c"), eq(7L)))
                .thenReturn(java.util.Map.of("fee_percentage", "35", "price_per_session", "200000",
                        "sessions_per_week", 2L));
        when(jdbcTemplate.queryForList(contains("SELECT status FROM payments"), eq(String.class), eq(CLASS_ID)))
                .thenReturn(parentTuition);
    }

    @Test
    void activate_tutorFeeDueDate_is37DaysAfterTrialDate() {
        givenDirectTrialClass(java.util.List.of());

        service.completeDirectClass(CLASS_ID, null);

        org.mockito.Mockito.verify(jdbcTemplate).update(
                contains("SET due_date = COALESCE(c.trial_date, CURRENT_DATE) + 37"), eq(CLASS_ID));
    }

    @Test
    void activate_classWithParentTuition_setsNoTutorDueDate() {
        givenDirectTrialClass(java.util.List.of("PAID"));

        service.completeDirectClass(CLASS_ID, null);

        org.mockito.Mockito.verify(jdbcTemplate, org.mockito.Mockito.never())
                .update(contains("due_date"), eq(CLASS_ID));
    }

    private void givenDetail() {
        lenient().when(queryRepository.findDetailById(REQUEST_ID))
                .thenReturn(Optional.of(ClassRequestDetailResponse.builder().id(REQUEST_ID).build()));
    }

    private static ClassSnapshot classWith(String status, LocalDate activeFrom) {
        return new ClassSnapshot(CLASS_ID, TUTOR_ID, STUDENT_ID, "Tiếng Anh lớp 8", status, activeFrom);
    }
}
