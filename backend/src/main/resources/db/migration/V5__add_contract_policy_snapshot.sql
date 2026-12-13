-- Chốt lại nội dung các điều khoản chính sách (phí dịch vụ, buổi học thử) đã hiển thị cho hai bên lúc tạo hợp đồng.
-- policy_version: nhãn phiên bản logic tạo nội dung (phục vụ debug/thống kê), không dùng để render.
-- policy_snapshot: nội dung thật đã hiển thị, dạng JSON có cấu trúc (xem PolicySnapshotBuilder), bất biến theo
-- từng hợp đồng — sửa câu chữ chính sách sau này không làm thay đổi nội dung các hợp đồng đã tạo trước đó.
ALTER TABLE public.contracts ADD COLUMN policy_version smallint NOT NULL DEFAULT 1;
ALTER TABLE public.contracts ADD COLUMN policy_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb;
