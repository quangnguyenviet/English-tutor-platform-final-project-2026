-- class_requests.student_id là bản sao của classes.student_id (ghi 1 lần duy nhất ở ContractAcceptService,
-- cùng transaction với INSERT classes, không bao giờ lệch nhau).
ALTER TABLE class_requests DROP COLUMN student_id;

-- classes.class_request_id là bản sao tắt của chuỗi classes.contract_id -> contracts.room_id ->
-- chat_rooms.class_application_id -> class_applications.class_request_id (được tính từ đúng chuỗi này
-- ngay lúc ghi, ở ContractAcceptService - nơi duy nhất INSERT vào classes).
ALTER TABLE classes DROP COLUMN class_request_id;
