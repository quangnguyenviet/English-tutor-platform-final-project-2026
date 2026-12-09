package com.mycompany.englishtutor.module.classchat;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.shared.api.ApiResponse;

import lombok.RequiredArgsConstructor;

/** Chat trực tiếp học sinh – gia sư trong một lớp. Chỉ hai người của lớp được đọc/gửi. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('STUDENT','TUTOR')")
public class ClassChatController {

    private final ClassChatService service;

    @GetMapping("/class-chats")
    public ResponseEntity<ApiResponse<List<ClassChatService.ChatSummary>>> mine() {
        return ok(service.myChats());
    }

    @GetMapping("/classes/{classId}/chat/messages")
    public ResponseEntity<ApiResponse<List<ClassChatService.Message>>> list(
            @PathVariable Long classId, @RequestParam(required = false) String before) {
        return ok(service.list(classId, before));
    }

    @PostMapping("/classes/{classId}/chat/messages")
    public ResponseEntity<ApiResponse<ClassChatService.Message>> send(
            @PathVariable Long classId, @RequestBody Map<String, String> body) {
        return ok(service.send(classId, body.get("content")));
    }

    private static <T> ResponseEntity<ApiResponse<T>> ok(T result) {
        return ResponseEntity.ok(ApiResponse.<T>builder().result(result).build());
    }
}
