-- Bỏ ghi chú tự do khi soạn hợp đồng: form soạn hợp đồng chưa từng có ô nhập, cột luôn rỗng.
ALTER TABLE contracts DROP COLUMN note;
