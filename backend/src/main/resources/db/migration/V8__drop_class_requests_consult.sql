-- Bỏ tính năng công khai "Nhận tư vấn tìm gia sư": các đơn CONSULT đã gắn phụ huynh chuyển về
-- nguồn STAFF, đơn CONSULT chưa gắn phụ huynh (lead chưa xử lý) không còn cách xử lý nên bị xoá.
-- parent_id từ giờ luôn bắt buộc; contact_name/contact_phone chỉ phục vụ CONSULT nên bỏ luôn.
UPDATE class_requests SET source = 'STAFF' WHERE source = 'CONSULT' AND parent_id IS NOT NULL;
DELETE FROM class_requests WHERE source = 'CONSULT' AND parent_id IS NULL;

ALTER TABLE class_requests DROP CONSTRAINT chk_class_requests_parent;
ALTER TABLE class_requests ALTER COLUMN parent_id SET NOT NULL;

ALTER TABLE class_requests DROP CONSTRAINT chk_class_requests_source;
ALTER TABLE class_requests ADD CONSTRAINT chk_class_requests_source
    CHECK (((source)::text = ANY ((ARRAY['STAFF'::character varying, 'POSTING'::character varying])::text[])));

DROP INDEX idx_class_requests_contact_phone;
ALTER TABLE class_requests DROP COLUMN contact_name, DROP COLUMN contact_phone;
