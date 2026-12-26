package com.mycompany.englishtutor.module.tutor.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import java.io.IOException;
import java.time.Duration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.tutor.service.FileStorageProperties;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

/** Địa chỉ nội bộ (minio:9000) và địa chỉ công khai cho trình duyệt phải tách nhau. */
class MinIOStorageServiceTest {

    private static final String INTERNAL = "http://minio:9000";
    private static final String PUBLIC = "http://localhost:9000";

    private final FileStorageProperties properties = new FileStorageProperties();
    private final S3Client s3Client = mock(S3Client.class);
    private MinIOStorageService service;

    @BeforeEach
    void setUp() {
        properties.setEndpoint(INTERNAL);
        properties.setPublicEndpoint(PUBLIC);
        properties.setBucket("englishpath");
        properties.setAccessKey("test_key");
        properties.setSecretKey("test_secret_123");
        properties.setRegion("us-east-1");
        // Không gọi init() để không chạm MinIO thật.
        service = new MinIOStorageService(properties);
        ReflectionTestUtils.setField(service, "s3Client", s3Client);
    }

    private static MockMultipartFile file(String contentType, int size) {
        return new MockMultipartFile("file", "anh.jpg", contentType, new byte[size]);
    }

    @Test
    void resolvePublicEndpoint_configured_usesPublic() {
        assertThat(properties.resolvePublicEndpoint()).isEqualTo(PUBLIC);
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "   "})
    void resolvePublicEndpoint_blank_fallsBackToEndpoint(String value) {
        properties.setPublicEndpoint(value);
        assertThat(properties.resolvePublicEndpoint()).isEqualTo(INTERNAL);
    }

    @Test
    void resolvePublicEndpoint_trailingSlash_removed() {
        properties.setPublicEndpoint(" https://files.example.vn// ");
        assertThat(properties.resolvePublicEndpoint()).isEqualTo("https://files.example.vn");
    }

    @Test
    void uploadFile_returnsPublicUrl_andPutsSameKey() {
        String url = service.uploadFile("avatars", file("image/jpeg", 3));

        ArgumentCaptor<PutObjectRequest> request = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3Client).putObject(request.capture(), any(RequestBody.class));
        assertThat(request.getValue().bucket()).isEqualTo("englishpath");
        assertThat(request.getValue().key()).startsWith("avatars/").endsWith(".jpg");
        assertThat(url).isEqualTo(PUBLIC + "/englishpath/" + request.getValue().key());
    }

    @Test
    void uploadFile_withLimit_returnsPublicUrl_atExactLimit_anyContentType() {
        String url = service.uploadFile("materials", file("audio/mpeg", 10), 10);
        assertThat(url).startsWith(PUBLIC + "/englishpath/materials/");
    }

    @Test
    void uploadFile_oneByteOverLimit_rejected() {
        assertThatThrownBy(() -> service.uploadFile("materials", file("audio/mpeg", 11), 10))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("exceeds maximum size");
        verifyNoInteractions(s3Client);
    }

    @Test
    void uploadFile_nullOrEmpty_rejected() {
        assertThatThrownBy(() -> service.uploadFile("avatars", null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.uploadFile("avatars", file("image/jpeg", 0)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.uploadFile("materials", null, 10))
                .isInstanceOf(IllegalArgumentException.class);
        verifyNoInteractions(s3Client);
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"text/html"})
    void uploadFile_missingOrWrongType_rejected(String contentType) {
        assertThatThrownBy(() -> service.uploadFile("avatars", file(contentType, 3)))
                .isInstanceOf(IllegalArgumentException.class);
        verifyNoInteractions(s3Client);
    }

    @Test
    void uploadFile_unreadableStream_throws() throws IOException {
        MultipartFile broken = mock(MultipartFile.class);
        org.mockito.Mockito.when(broken.getSize()).thenReturn(3L);
        org.mockito.Mockito.when(broken.getInputStream()).thenThrow(new IOException("hỏng"));

        assertThatThrownBy(() -> service.uploadFile("materials", broken, 10))
                .isInstanceOf(RuntimeException.class)
                .hasCauseInstanceOf(IOException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "materials/a.pdf",
            INTERNAL + "/englishpath/materials/a.pdf",
            PUBLIC + "/englishpath/materials/a.pdf"})
    void presignedUrl_keyOrStoredUrl_signsForPublicHost(String keyOrUrl) {
        String url = service.presignedUrl(keyOrUrl, Duration.ofMinutes(5));

        assertThat(url).startsWith(PUBLIC + "/englishpath/materials/a.pdf?")
                .contains("X-Amz-Signature=");
    }

    @Test
    void presignedUrl_withResponseHeaders_addsThemToQuery() {
        String url = service.presignedUrl("materials/a.pdf", Duration.ofMinutes(5), "inline", "application/pdf");

        assertThat(url).contains("response-content-disposition=inline")
                .contains("response-content-type=application%2Fpdf");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "avatars/a.jpg",
            INTERNAL + "/englishpath/avatars/a.jpg",
            PUBLIC + "/englishpath/avatars/a.jpg"})
    void deleteFile_keyOrStoredUrl_deletesKey(String keyOrUrl) {
        service.deleteFile(keyOrUrl);

        ArgumentCaptor<DeleteObjectRequest> request = ArgumentCaptor.forClass(DeleteObjectRequest.class);
        verify(s3Client).deleteObject(request.capture());
        assertThat(request.getValue().key()).isEqualTo("avatars/a.jpg");
    }
}
