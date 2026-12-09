-- Dọn toàn bộ dữ liệu mẫu "[TEST KN]" và các đơn / khoản chuyển phát sinh từ chúng.
-- Cũng mở khóa gia sư mẫu (id 4) nếu đã bị khóa khi test "Gia sư bỏ lớp".
\set ON_ERROR_STOP on
BEGIN;
DELETE FROM public.refunds WHERE complaint_id IN (SELECT id FROM public.complaints WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.tutor_payouts WHERE complaint_id IN (SELECT id FROM public.complaints WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.tutor_payouts WHERE payment_id IN (SELECT id FROM public.payments WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.complaint_attachments WHERE complaint_id IN (SELECT id FROM public.complaints WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.complaints WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%');
DELETE FROM public.refunds WHERE payment_id IN (SELECT id FROM public.payments WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.payment_transactions WHERE provider_order_code LIKE 'TESTKN-%';
DELETE FROM public.payments WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%');
DELETE FROM public.teaching_logs WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%');
DELETE FROM public.classes WHERE class_name LIKE '[TEST KN]%';
DELETE FROM public.class_request_events WHERE class_request_id IN (SELECT id FROM public.class_requests WHERE class_requirement LIKE '[TEST KN]%');
DELETE FROM public.class_requests WHERE class_requirement LIKE '[TEST KN]%';
UPDATE public.users SET status = 'ACTIVE', updated_at = NOW() WHERE id = 4 AND status = 'INACTIVE';
UPDATE public.tutors SET profile_status = 'ACTIVE', updated_at = NOW() WHERE id = 4 AND profile_status = 'INACTIVE';
COMMIT;
