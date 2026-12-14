package com.mycompany.englishtutor.module.classroom.service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.Locale;
import java.util.Map;

/**
 * Header phản hồi cho link ký sẵn của tài liệu bài giảng: Content-Disposition
 * (xem trực tiếp / tải về với tên tệp gốc) và Content-Type theo đuôi tệp.
 */
final class MaterialFileNames {

    private static final Map<String, String> CONTENT_TYPES = Map.ofEntries(
            Map.entry("pdf", "application/pdf"),
            Map.entry("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
            Map.entry("doc", "application/msword"),
            Map.entry("png", "image/png"),
            Map.entry("jpg", "image/jpeg"),
            Map.entry("jpeg", "image/jpeg"),
            Map.entry("gif", "image/gif"),
            Map.entry("webp", "image/webp"),
            Map.entry("mp3", "audio/mpeg"),
            Map.entry("wav", "audio/wav"),
            Map.entry("ogg", "audio/ogg"));

    private MaterialFileNames() {}

    /**
     * {@code inline}/{@code attachment} kèm tên tệp: {@code filename} ASCII (bỏ dấu,
     * cho trình duyệt cũ) và {@code filename*} UTF-8 theo RFC 6266 / RFC 5987.
     */
    static String contentDisposition(boolean download, String fileName) {
        String type = download ? "attachment" : "inline";
        if (fileName == null || fileName.isBlank()) {
            return type;
        }
        String encoded = URLEncoder.encode(fileName, StandardCharsets.UTF_8).replace("+", "%20");
        return type + "; filename=\"" + asciiFallback(fileName) + "\"; filename*=UTF-8''" + encoded;
    }

    /** Content-Type theo đuôi tệp; không nhận ra → null (giữ Content-Type đã lưu). */
    static String contentType(String fileName) {
        return CONTENT_TYPES.get(extension(fileName));
    }

    static boolean hasExtension(String fileName, String ext) {
        return ext.equals(extension(fileName));
    }

    private static String extension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
    }

    private static String asciiFallback(String fileName) {
        String noMarks = Normalizer.normalize(fileName.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return noMarks.replaceAll("[^\\x20-\\x7E]", "_").replace("\"", "_").replace("\\", "_");
    }
}
