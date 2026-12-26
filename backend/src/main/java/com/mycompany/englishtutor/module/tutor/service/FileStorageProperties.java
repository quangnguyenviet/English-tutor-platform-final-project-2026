package com.mycompany.englishtutor.module.tutor.service;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "s3")
public class FileStorageProperties {
    private String endpoint;
    private String bucket;
    private String accessKey;
    private String secretKey;
    private String region;
    private boolean pathStyleAccessEnabled = true;

    /** Địa chỉ MinIO/S3 mà trình duyệt truy cập được; để trống thì dùng {@link #endpoint}. */
    private String publicEndpoint;

    /** Các tiền tố (folder) cho phép đọc công khai, ví dụ: avatars. */
    private List<String> publicReadPrefixes = List.of("avatars");

    /** Địa chỉ dùng để tạo link trả về cho trình duyệt, không có dấu "/" ở cuối. */
    public String resolvePublicEndpoint() {
        String url = publicEndpoint == null || publicEndpoint.isBlank() ? endpoint : publicEndpoint.trim();
        return url.replaceAll("/+$", "");
    }
}
