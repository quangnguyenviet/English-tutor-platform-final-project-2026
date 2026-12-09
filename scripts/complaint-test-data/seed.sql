-- Dữ liệu mẫu để test luồng "Hủy lớp / ghép lại gia sư" (khiếu nại trong tháng đầu).
-- Chạy SAU KHI backend đã khởi động ít nhất một lần (để Flyway áp V7, V8).
-- Dùng lại gia sư (id 4), phụ huynh (id 1), học sinh (id 5) có sẵn trong dữ liệu seed.
-- Đơn "Lớp cần gia sư" gắn sẵn lễ tân phụ trách (id 2): hệ thống chỉ cho lễ tân phụ trách hoặc Admin hủy/ghép lại lớp.
-- Mọi lớp có tên bắt đầu bằng "[TEST KN]"; dọn bằng cleanup.sql. Chạy lại seed sẽ tự dọn bản cũ trước.

\set ON_ERROR_STOP on
BEGIN;

-- Dọn bản cũ (nếu có)
DELETE FROM public.refunds WHERE complaint_id IN (SELECT id FROM public.complaints WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.tutor_payouts WHERE payment_id IN (SELECT id FROM public.payments WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.tutor_payouts WHERE complaint_id IN (SELECT id FROM public.complaints WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.complaint_attachments WHERE complaint_id IN (SELECT id FROM public.complaints WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.complaints WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%');
DELETE FROM public.refunds WHERE payment_id IN (SELECT id FROM public.payments WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%'));
DELETE FROM public.payment_transactions WHERE provider_order_code LIKE 'TESTKN-%';
DELETE FROM public.payments WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%');
DELETE FROM public.teaching_logs WHERE class_id IN (SELECT id FROM public.classes WHERE class_name LIKE '[TEST KN]%');
DELETE FROM public.classes WHERE class_name LIKE '[TEST KN]%';
DELETE FROM public.class_request_events WHERE class_request_id IN (SELECT id FROM public.class_requests WHERE class_requirement LIKE '[TEST KN]%');
DELETE FROM public.class_requests WHERE class_requirement LIKE '[TEST KN]%';

-- Thêm lễ tân và gia sư để test nhiều người (mật khẩu giống các tài khoản mẫu có sẵn, lấy từ user 'receptionist').
-- Lễ tân: letan.hoa, letan.nam. Gia sư: gs.lan, gs.minh, gs.huong (gs.huong chưa nhập tài khoản ngân hàng).
INSERT INTO public.users (username, password_hash, full_name, email, phone, role, status, must_change_password)
SELECT v.username, (SELECT password_hash FROM public.users WHERE username = 'receptionist'),
       v.full_name, v.email, v.phone, v.role, 'ACTIVE', false
FROM (VALUES
    ('letan.hoa',  'Nguyễn Thị Hoa',    'letan.hoa@englishpath.local',  '0900000011', 'RECEPTIONIST'),
    ('letan.nam',  'Lê Văn Nam',        'letan.nam@englishpath.local',  '0900000012', 'RECEPTIONIST'),
    ('gs.lan',     'Vũ Thị Lan',        'gs.lan@englishpath.local',     '0900000021', 'TUTOR'),
    ('gs.minh',    'Đặng Quang Minh',   'gs.minh@englishpath.local',    '0900000022', 'TUTOR'),
    ('gs.huong',   'Bùi Thu Hương',     'gs.huong@englishpath.local',   '0900000023', 'TUTOR')
) AS v(username, full_name, email, phone, role)
ON CONFLICT (username) DO NOTHING;

INSERT INTO public.tutors (id, profile_status, university, education_status, experience_years, bio, is_open_to_teaching)
SELECT u.id, 'ACTIVE', t.university, 'GRADUATED', t.exp, 'Gia sư mẫu để test khiếu nại.', true
FROM public.users u
JOIN (VALUES
    ('gs.lan',   'Đại học Sư phạm Hà Nội', 4),
    ('gs.minh',  'Đại học Ngoại thương',   2),
    ('gs.huong', 'Học viện Ngoại giao',    6)
) AS t(username, university, exp) ON t.username = u.username
ON CONFLICT (id) DO NOTHING;

DO $$
DECLARE
    v_tutor   bigint;   -- gia sư mẫu (users.id = tutors.id)
    v_student bigint := 5;   -- học sinh mẫu
    v_parent  bigint := 1;   -- phụ huynh mẫu
    v_staff   bigint;        -- lễ tân phụ trách lớp (theo từng dòng)
    v_req     bigint;
    v_cls     bigint;
    v_tx      bigint;
    v_pay     bigint;
    i         int;
    -- tên | chế độ | trạng thái | số ngày đã chính thức | giá/buổi | buổi/tuần | loại lớp | phí % | số buổi đã ghi nhật ký | thanh toán
    -- thanh toán: PARENT_PAID (Online, phụ huynh đã đóng) | TUTOR_PAID | TUTOR_UNPAID | TUTOR_OVERDUE | NONE
    rec record;
BEGIN
    FOR rec IN
        SELECT * FROM (VALUES
            ('[TEST KN] 1 - Online chính thức 10 ngày (35%)',     'ONLINE',  'ACTIVE', 10, 200000, 2, 'REGULAR',    35, 3, 'PARENT_PAID', 'tutor', 'receptionist'),
            ('[TEST KN] 2 - Online chính thức 20 ngày (ngắn hạn 25%)', 'ONLINE', 'ACTIVE', 20, 200000, 2, 'SHORT_TERM', 25, 5, 'PARENT_PAID', 'gs.lan', 'letan.hoa'),
            ('[TEST KN] 3 - Online đang dạy thử',                 'ONLINE',  'TRIAL',   NULL, 200000, 2, 'REGULAR',    35, 0, 'NONE', 'gs.minh', 'letan.nam'),
            ('[TEST KN] 4 - Offline chính thức 15 ngày, phí đã nộp', 'AT_HOME', 'ACTIVE', 15, 150000, 2, 'REGULAR',  35, 4, 'TUTOR_PAID', 'gs.minh', 'receptionist'),
            ('[TEST KN] 5 - Offline chính thức 12 ngày, phí chưa nộp (còn hạn)', 'AT_HOME', 'ACTIVE', 12, 150000, 2, 'REGULAR', 35, 2, 'TUTOR_UNPAID', 'gs.huong', 'letan.hoa'),
            ('[TEST KN] 6 - Offline 40 ngày, phí quá hạn (quá tháng đầu)', 'AT_HOME', 'ACTIVE', 40, 150000, 2, 'REGULAR', 35, 6, 'TUTOR_OVERDUE', 'gs.lan', 'letan.nam'),
            ('[TEST KN] 7 - Online 3 ngày, chưa dạy buổi nào',    'ONLINE',  'ACTIVE', 3,  200000, 2, 'REGULAR',    35, 0, 'PARENT_PAID', 'gs.huong', 'receptionist'),
            ('[TEST KN] 8 - Offline 5 ngày, phí đã nộp',           'AT_HOME', 'ACTIVE', 5,  150000, 3, 'REGULAR',    35, 1, 'TUTOR_PAID', 'tutor', 'letan.hoa'),
            ('[TEST KN] 9 - Online 28 ngày (sắp hết tháng đầu)',   'ONLINE',  'ACTIVE', 28, 250000, 3, 'REGULAR',    35, 8, 'PARENT_PAID', 'gs.minh', 'letan.nam'),
            ('[TEST KN] 10 - Đơn sẵn: Online chờ Kế toán chuyển (phụ huynh + gia sư)', 'ONLINE', 'ACTIVE', 8, 200000, 2, 'REGULAR', 35, 3, 'PARENT_PAID', 'gs.lan', 'letan.hoa'),
            ('[TEST KN] 11 - Đơn sẵn: Offline chờ Kế toán hoàn phí gia sư', 'AT_HOME', 'ACTIVE', 9, 150000, 2, 'REGULAR', 35, 2, 'TUTOR_PAID', 'gs.minh', 'letan.nam'),
            ('[TEST KN] 12 - Đơn sẵn: đang chờ Lễ tân xử lý',      'ONLINE',  'ACTIVE', 6,  200000, 2, 'REGULAR',    35, 2, 'PARENT_PAID', 'gs.huong', 'receptionist'),
            ('[TEST KN] 13 - Đơn sẵn: cần bổ sung thông tin',      'AT_HOME', 'ACTIVE', 7,  150000, 2, 'REGULAR',    35, 2, 'TUTOR_PAID', 'tutor', 'letan.hoa'),
            ('[TEST KN] 14 - Online phụ huynh CHƯA đóng học phí',  'ONLINE',  'ACTIVE', 8,  200000, 2, 'REGULAR',    35, 2, 'PARENT_UNPAID', 'gs.minh', 'receptionist')
        ) AS t(name, mode, status, days_active, price, per_week, ctype, fee, logs, pay, tutor_u, staff_u)
    LOOP
        SELECT id INTO v_tutor FROM public.users WHERE username = rec.tutor_u;
        SELECT id INTO v_staff FROM public.users WHERE username = rec.staff_u;
        INSERT INTO public.class_requests
            (parent_id, student_id, class_requirement, teaching_mode, price_per_session, status,
             created_by, handled_by, sessions_per_week, fee_percentage, source, duration_type, assigned_staff_id, assigned_at)
        VALUES (v_parent, v_student, '[TEST KN] ' || rec.name, rec.mode, rec.price, 'MATCHED',
                v_staff, v_staff, rec.per_week, rec.fee, 'STAFF', rec.ctype, v_staff, NOW())
        RETURNING id INTO v_req;

        INSERT INTO public.classes
            (class_request_id, tutor_id, student_id, class_name, status, teaching_mode, active_from,
             price_per_session, sessions_per_week, class_type, fee_percentage,
             trial_date, trial_start_time, trial_end_time, trial_teaching_mode, trial_meeting_url)
        VALUES (v_req, v_tutor, v_student, rec.name, rec.status, rec.mode,
                CASE WHEN rec.days_active IS NULL THEN NULL ELSE CURRENT_DATE - rec.days_active END,
                rec.price, rec.per_week, rec.ctype, rec.fee,
                CURRENT_DATE - COALESCE(rec.days_active, 0) - 7, '19:00', '20:30', rec.mode,
                CASE WHEN rec.mode = 'ONLINE' THEN 'https://meet.example.com/test-kn' ELSE NULL END)
        RETURNING id INTO v_cls;

        -- Nhật ký dạy: mỗi buổi cách nhau 3 ngày, bắt đầu từ ngày chính thức
        FOR i IN 1..rec.logs LOOP
            INSERT INTO public.teaching_logs (class_id, log_date, start_time, end_time, knowledge, homework)
            VALUES (v_cls, CURRENT_DATE - COALESCE(rec.days_active, 0) + (i - 1) * 3, '19:00', '20:30',
                    'Nội dung buổi ' || i, 'Bài tập buổi ' || i);
        END LOOP;

        IF rec.pay = 'PARENT_PAID' THEN
            -- Online: học phí tháng đầu = giá x buổi/tuần x 4, phụ huynh đã đóng qua PayOS
            INSERT INTO public.payment_transactions
                (provider, provider_order_code, requested_amount, received_amount, status, paid_at)
            VALUES ('PAYOS', 'TESTKN-' || v_cls, rec.price * rec.per_week * 4, rec.price * rec.per_week * 4, 'PAID', NOW())
            RETURNING id INTO v_tx;
            INSERT INTO public.payments
                (class_id, payer_type, fee_percentage, amount, payment_method, status, paid_at, paid_transaction_id)
            VALUES (v_cls, 'PARENT', rec.fee, rec.price * rec.per_week * 4, 'PAYOS_QR', 'PAID', NOW(), v_tx)
            RETURNING id INTO v_pay;
            UPDATE public.payment_transactions SET payment_id = v_pay WHERE id = v_tx;
            -- Khoản chi công gia sư thường (chờ đến hạn), đã trừ phí
            INSERT INTO public.tutor_payouts (payment_id, tutor_id, amount, due_date, status)
            VALUES (v_pay, v_tutor,
                    ROUND(rec.price * rec.per_week * 4 * (100 - rec.fee) / 100 / 1000) * 1000,
                    CURRENT_DATE + 30, 'PENDING');
        ELSIF rec.pay = 'PARENT_UNPAID' THEN
            -- Online nhưng phụ huynh chưa đóng: có khoản thu chờ đóng, chưa có giao dịch, chưa có khoản chi công
            INSERT INTO public.payments (class_id, payer_type, fee_percentage, amount, status, due_date)
            VALUES (v_cls, 'PARENT', rec.fee, rec.price * rec.per_week * 4, 'UNPAID', CURRENT_DATE + 3);
        ELSIF rec.pay = 'TUTOR_PAID' THEN
            INSERT INTO public.payment_transactions
                (provider, provider_order_code, requested_amount, received_amount, status, paid_at)
            VALUES ('PAYOS', 'TESTKN-' || v_cls,
                    ROUND(rec.price * rec.per_week * 4 * rec.fee / 100 / 1000) * 1000,
                    ROUND(rec.price * rec.per_week * 4 * rec.fee / 100 / 1000) * 1000, 'PAID', NOW())
            RETURNING id INTO v_tx;
            INSERT INTO public.payments
                (class_id, payer_type, fee_percentage, amount, payment_method, status, paid_at, paid_transaction_id, due_date)
            VALUES (v_cls, 'TUTOR', rec.fee, ROUND(rec.price * rec.per_week * 4 * rec.fee / 100 / 1000) * 1000,
                    'PAYOS_QR', 'PAID', NOW(), v_tx, CURRENT_DATE - rec.days_active + 37)
            RETURNING id INTO v_pay;
            UPDATE public.payment_transactions SET payment_id = v_pay WHERE id = v_tx;
        ELSIF rec.pay IN ('TUTOR_UNPAID', 'TUTOR_OVERDUE') THEN
            INSERT INTO public.payments
                (class_id, payer_type, fee_percentage, amount, status, due_date)
            VALUES (v_cls, 'TUTOR', rec.fee, ROUND(rec.price * rec.per_week * 4 * rec.fee / 100 / 1000) * 1000,
                    'UNPAID', CURRENT_DATE - rec.days_active + 37);
        END IF;
    END LOOP;
END $$;

-- Tài khoản nhận tiền mẫu của gia sư 4 (form Lễ tân và trang Chi cho gia sư sẽ tự điền).
-- Muốn thử trường hợp gia sư chưa nhập: UPDATE public.tutors SET bank_account_name=NULL, bank_name=NULL, bank_account_number=NULL WHERE id=4;
UPDATE public.tutors t SET bank_account_name = b.acc, bank_name = b.bank, bank_account_number = b.num
FROM public.users u,
     (VALUES ('tutor',  'PHAM NGOC GIA SU', 'Techcombank (TCB)', '9876543210'),
             ('gs.lan', 'VU THI LAN',       'Vietcombank (VCB)', '0071001234567'),
             ('gs.minh','DANG QUANG MINH',  'MB Bank (MB)',      '0369852147')) AS b(username, acc, bank, num)
WHERE u.id = t.id AND u.username = b.username;

-- Đơn có sẵn để test màn hình Kế toán và Lễ tân mà không phải tạo tay.
DO $$
DECLARE
    v_staff bigint;
    v_tutor bigint;
    v_cls   bigint;
    v_cmp   bigint;
    v_pay   bigint;
BEGIN
    -- Lớp 10: đã giải quyết "Phụ huynh yêu cầu", hoàn 1.200.000 cho phụ huynh + chi công gia sư 300.000
    SELECT c.id, c.tutor_id, cr.assigned_staff_id INTO v_cls, v_tutor, v_staff FROM public.classes c JOIN public.class_requests cr ON cr.id = c.class_request_id WHERE c.class_name LIKE '[TEST KN] 10 -%';
    INSERT INTO public.complaints (class_id, complainant_name, complainant_phone, complainant_role, complaint_type,
        complaint_content, status, resolution, received_by, resolved_by, resolved_at, case_type, desired_outcome, sessions_taught)
    VALUES (v_cls, 'Phụ huynh mẫu', '0900000001', 'PARENT', 'REFUND', '[TEST KN] Phụ huynh muốn dừng lớp sau 3 buổi',
        'RESOLVED', 'Hoàn tiền cho phụ huynh, chi công 3 buổi cho gia sư', v_staff, v_staff, NOW(), 'PARENT_REQUEST', 'CANCELLED', 3)
    RETURNING id INTO v_cmp;
    SELECT id INTO v_pay FROM public.payments WHERE class_id = v_cls AND payer_type = 'PARENT';
    INSERT INTO public.refunds (complaint_id, payment_id, requested_amount, recipient_name, bank_name, bank_account_number,
        status, requested_by, transfer_type)
    VALUES (v_cmp, v_pay, 1200000, 'NGUYEN VAN PHU HUYNH', 'Vietcombank (VCB)', '0011223344', 'PENDING', v_staff, 'PARENT_REFUND');
    UPDATE public.tutor_payouts SET amount = 300000, complaint_id = v_cmp, due_date = CURRENT_DATE,
        recipient_name = t.bank_account_name, bank_name = t.bank_name, bank_account_number = t.bank_account_number
    FROM public.tutors t
    WHERE tutor_payouts.payment_id = v_pay AND t.id = v_tutor;

    -- Lớp 11: Offline, đã giải quyết, chờ Kế toán hoàn phí nhận lớp cho gia sư
    SELECT c.id, c.tutor_id, cr.assigned_staff_id INTO v_cls, v_tutor, v_staff FROM public.classes c JOIN public.class_requests cr ON cr.id = c.class_request_id WHERE c.class_name LIKE '[TEST KN] 11 -%';
    INSERT INTO public.complaints (class_id, complainant_name, complainant_phone, complainant_role, complaint_type,
        complaint_content, status, resolution, received_by, resolved_by, resolved_at, case_type, desired_outcome, sessions_taught)
    VALUES (v_cls, 'Phụ huynh mẫu', '0900000001', 'PARENT', 'REFUND', '[TEST KN] Phụ huynh báo gia sư không phù hợp',
        'RESOLVED', 'Hoàn phí nhận lớp cho gia sư', v_staff, v_staff, NOW(), 'PARENT_REQUEST', 'CANCELLED', 2)
    RETURNING id INTO v_cmp;
    SELECT id INTO v_pay FROM public.payments WHERE class_id = v_cls AND payer_type = 'TUTOR';
    INSERT INTO public.refunds (complaint_id, payment_id, requested_amount, recipient_name, bank_name, bank_account_number,
        status, requested_by, transfer_type)
    SELECT v_cmp, v_pay, 210000, t.bank_account_name, t.bank_name, t.bank_account_number, 'PENDING', v_staff, 'TUTOR_FEE_REFUND'
    FROM public.tutors t WHERE t.id = v_tutor;

    -- Lớp 12: đơn mới, Lễ tân chưa xử lý
    SELECT c.id, c.tutor_id, cr.assigned_staff_id INTO v_cls, v_tutor, v_staff FROM public.classes c JOIN public.class_requests cr ON cr.id = c.class_request_id WHERE c.class_name LIKE '[TEST KN] 12 -%';
    INSERT INTO public.complaints (class_id, complainant_name, complainant_phone, complainant_role, complaint_type,
        complaint_content, status, received_by, case_type, desired_outcome, sessions_taught)
    VALUES (v_cls, 'Phụ huynh mẫu', '0900000001', 'PARENT', 'REFUND', '[TEST KN] Phụ huynh muốn đổi gia sư khác',
        'PENDING', v_staff, 'PARENT_REQUEST', 'REMATCH', 2);

    -- Lớp 13: Lễ tân đã yêu cầu bổ sung thông tin
    SELECT c.id, c.tutor_id, cr.assigned_staff_id INTO v_cls, v_tutor, v_staff FROM public.classes c JOIN public.class_requests cr ON cr.id = c.class_request_id WHERE c.class_name LIKE '[TEST KN] 13 -%';
    INSERT INTO public.complaints (class_id, complainant_name, complainant_phone, complainant_role, complaint_type,
        complaint_content, status, received_by, case_type, desired_outcome, sessions_taught)
    VALUES (v_cls, 'Phụ huynh mẫu', '0900000001', 'PARENT', 'REFUND', '[TEST KN] Phụ huynh báo gia sư hay đến muộn',
        'NEEDS_INFO', v_staff, 'PARENT_REQUEST', 'CANCELLED', 2);
END $$;

COMMIT;

SELECT c.id, c.class_name, c.status, c.teaching_mode, c.active_from,
       (SELECT COUNT(*) FROM public.teaching_logs l WHERE l.class_id = c.id) AS so_buoi_nhat_ky,
       (SELECT string_agg(p.payer_type || ':' || p.status || ':' || COALESCE(p.amount::text, '-') ||
                          COALESCE(' hạn ' || p.due_date, ''), '; ') FROM public.payments p WHERE p.class_id = c.id) AS thanh_toan
FROM public.classes c WHERE c.class_name LIKE '[TEST KN]%' ORDER BY c.id;
