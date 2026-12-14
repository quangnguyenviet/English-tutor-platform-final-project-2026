package com.mycompany.englishtutor.module.notification;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Thông báo của tài khoản đang đăng nhập")
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ApiResponse<List<NotificationService.Item>> list(Authentication authentication) {
        return ApiResponse.<List<NotificationService.Item>>builder()
                .result(notificationService.list(authentication.getName()))
                .build();
    }

    @GetMapping("/unread-count")
    public ApiResponse<Long> unreadCount(Authentication authentication) {
        return ApiResponse.<Long>builder()
                .result(notificationService.unreadCount(authentication.getName()))
                .build();
    }

    @PostMapping("/{id}/read")
    public ApiResponse<Void> read(@PathVariable Long id, Authentication authentication) {
        notificationService.markRead(authentication.getName(), id);
        return ApiResponse.<Void>builder().build();
    }

    @PostMapping("/read-all")
    public ApiResponse<Void> readAll(Authentication authentication) {
        notificationService.markAllRead(authentication.getName());
        return ApiResponse.<Void>builder().build();
    }
}
