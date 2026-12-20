# Bố cục tổng thể slide báo cáo đồ án

Trình bày ~10 phút, demo tách riêng sau (~5 phút), phản biện hỏi đáp 10-15 phút.
Tổng ~18 slide, chia đều 6 slide/người (xem phân công trong `section1.md`, `section2.md`, `section3.md`).

## A. Mở đầu (1 slide)
1. Trang bìa: tên đề tài, GVHD, thành viên nhóm

## B. Vì sao làm — Chương 1 (3 slide)
2. Thực trạng mô hình trung tâm gia sư 1-1, vai trò trung gian, điểm nghẽn (phụ thuộc nhân viên điều phối, thiếu hỗ trợ sau khi chốt lớp)
3. Khó khăn của học sinh khi tự luyện tập (nhàm chán, không biết ôn gì/khi nào) + cơ hội từ LLM, Elo, Spaced Repetition
4. Đề xuất đề tài EnglishPath — mục tiêu & đối tượng sử dụng chính

## C. Dùng cái gì để làm (2 slide)
5. Cơ sở lý thuyết cốt lõi: LLM sinh câu hỏi trắc nghiệm có cấu trúc, điểm Elo (gamification), thuật toán SM-2 (spaced repetition)
6. Nền tảng/công nghệ sử dụng (dạng logo + 1 dòng lý do chọn)

## D. Làm cái gì (2 slide)
7. Phạm vi hệ thống: các cổng (phụ huynh, gia sư, học sinh, nhân viên hỗ trợ, kế toán, quản trị viên) + luồng chính trong phạm vi
8. Yêu cầu chức năng nổi bật + phi chức năng quan trọng (ràng buộc/giả định để dành khi được hỏi)

## E. Làm như thế nào (6 slide)
9. Kiến trúc tổng thể (Modular Monolith) — giới thiệu lướt
10. Use case tổng quát
11. Class diagram — chỉ các lớp nghiệp vụ cốt lõi
12. ERD — chỉ các bảng cốt lõi
13. 1 sequence diagram tiêu biểu (vd luồng ghép lớp hoặc luồng quiz/ôn tập)
14. Tích hợp AI Service & PayOS (ADR quan trọng, dành khi phản biện hỏi sâu)

## F. Kết quả (1 slide)
15. Tổng quan kết quả cài đặt (số module/chức năng hoàn thành)

## G. Kết luận (2 slide)
16. Kết luận — đạt được gì so với mục tiêu ban đầu
17. Hạn chế & hướng phát triển

## H. Kết thúc (1 slide)
18. Cảm ơn / Hỏi đáp → sau đó chuyển sang phần demo riêng (~5 phút)

## Phân công (6 slide/người)

- **Người 1** (`section1.md`): Vì sao làm + Dùng cái gì để làm — slide 1-6
- **Người 2** (`section2.md`): Làm cái gì + Làm như thế nào (phần đầu) — slide 7-12
- **Người 3** (`section3.md`): Làm như thế nào (phần sau) + Kết quả + Kết luận — slide 13-18

Mỗi người nên trình bày đúng phần mình soạn để nắm chắc nội dung khi trả lời phản biện.
