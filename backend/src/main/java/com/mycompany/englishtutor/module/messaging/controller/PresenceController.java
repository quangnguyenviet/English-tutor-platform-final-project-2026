package com.mycompany.englishtutor.module.messaging.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.messaging.service.MessagingActor;
import com.mycompany.englishtutor.module.messaging.service.PresenceService;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/** Ping trạng thái online, dùng chung cho mọi vai trò đã đăng nhập. */
@RestController
@RequestMapping("/api/v1/presence")
@RequiredArgsConstructor
@Tag(name = "Presence", description = "Trạng thái online của người dùng")
public class PresenceController {

    private final PresenceService presence;
    private final MessagingActor actor;

    @PostMapping("/ping")
    @Operation(summary = "Báo đang online (trình duyệt gọi mỗi 30 giây)", security = @SecurityRequirement(name = "bearerAuth"))
    public ApiResponse<Void> ping() {
        presence.ping(actor.currentUserId());
        return ApiResponse.<Void>builder().message("OK").build();
    }
}
