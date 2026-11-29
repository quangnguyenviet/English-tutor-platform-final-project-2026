BEGIN;

-- =========================================================
-- 1. Tạo class request cho lớp dạy thử
-- =========================================================

INSERT INTO public.class_requests (
    id,
    parent_id,
    student_id,
    class_requirement,
    teaching_mode,
    price_per_session,
    preferred_schedule,
    tutor_requirement,
    status,
    created_by,
    handled_by,
    sessions_per_week,
    fee_percentage,
    source,
    purpose,
    province,
    district,
    address,
    duration_type
)
VALUES (
    1001,
    1,
    5,
    'Luyện giao tiếp tiếng Anh cơ bản, tập trung phản xạ nghe nói.',
    'ONLINE',
    250000,
    'Thứ 3 và Thứ 5, 19:00 - 20:00',
    'Gia sư có kinh nghiệm dạy giao tiếp cho học sinh THCS.',
    'MATCHED',
    2,
    2,
    2,
    40.00,
    'STAFF',
    'Giao tiếp',
    'Ha Noi',
    'Cau Giay',
    'Học online',
    'REGULAR'
);

-- Gia sư được chọn cho class request dạy thử
INSERT INTO public.class_applications (
    id,
    class_request_id,
    tutor_id,
    message,
    status,
    applied_at
)
VALUES (
    1001,
    1001,
    4,
    'Tôi có kinh nghiệm dạy giao tiếp tiếng Anh cho học sinh THCS.',
    'SELECTED',
    CURRENT_TIMESTAMP
);

-- Lớp đang dạy thử
INSERT INTO public.classes (
    id,
    class_request_id,
    tutor_id,
    student_id,
    class_name,
    status,
    teaching_mode,
    active_from,
    price_per_session,
    tutor_note,
    sessions_per_week,
    trial_date,
    trial_start_time,
    trial_end_time,
    trial_teaching_mode,
    trial_meeting_url,
    class_type,
    fee_percentage
)
VALUES (
    1001,
    1001,
    4,
    5,
    'Giao tiếp tiếng Anh - Nguyễn Minh Khôi',
    'TRIAL',
    'ONLINE',
    NULL,
    250000,
    'Lớp đang chờ đánh giá sau buổi học thử.',
    2,
    CURRENT_DATE + INTERVAL '2 days',
    '19:00:00',
    '20:00:00',
    'ONLINE',
    'https://meet.google.com/englishpath-trial-1001',
    'REGULAR',
    40.00
);

-- Lịch học dự kiến cho lớp dạy thử
INSERT INTO public.class_schedules (
    id,
    class_id,
    day_of_week,
    start_time,
    end_time,
    valid_from,
    valid_to
)
VALUES
(
    1001,
    1001,
    2,
    '19:00:00',
    '20:00:00',
    CURRENT_DATE,
    NULL
),
(
    1002,
    1001,
    4,
    '19:00:00',
    '20:00:00',
    CURRENT_DATE,
    NULL
);


-- =========================================================
-- 2. Tạo class request cho lớp đã active
-- =========================================================

INSERT INTO public.class_requests (
    id,
    parent_id,
    student_id,
    class_requirement,
    teaching_mode,
    price_per_session,
    preferred_schedule,
    tutor_requirement,
    status,
    created_by,
    handled_by,
    sessions_per_week,
    fee_percentage,
    source,
    purpose,
    province,
    district,
    address,
    duration_type
)
VALUES (
    1002,
    1,
    5,
    'Luyện IELTS mục tiêu 6.5, tập trung Speaking và Writing.',
    'ONLINE',
    300000,
    'Thứ 2 và Thứ 6, 20:00 - 21:30',
    'Gia sư IELTS có chứng chỉ từ 7.5 trở lên.',
    'MATCHED',
    2,
    2,
    2,
    40.00,
    'STAFF',
    'Luyện thi chứng chỉ (IELTS, TOEIC, VSTEP...)',
    'Ha Noi',
    'Thanh Xuan',
    'Học online',
    'REGULAR'
);

-- Gia sư được chọn cho class request active
INSERT INTO public.class_applications (
    id,
    class_request_id,
    tutor_id,
    message,
    status,
    applied_at
)
VALUES (
    1002,
    1002,
    4,
    'Tôi có chứng chỉ IELTS 8.0 và kinh nghiệm luyện thi IELTS.',
    'SELECTED',
    CURRENT_TIMESTAMP
);

-- Lớp đã active
INSERT INTO public.classes (
    id,
    class_request_id,
    tutor_id,
    student_id,
    class_name,
    status,
    teaching_mode,
    active_from,
    price_per_session,
    tutor_note,
    sessions_per_week,
    class_type,
    fee_percentage
)
VALUES (
    1002,
    1002,
    4,
    5,
    'IELTS 6.5 - Nguyễn Minh Khôi',
    'ACTIVE',
    'ONLINE',
    CURRENT_DATE,
    300000,
    'Lớp đang hoạt động, gia sư chưa thanh toán phí nhận lớp.',
    2,
    'REGULAR',
    40.00
);

-- Lịch học cho lớp active
INSERT INTO public.class_schedules (
    id,
    class_id,
    day_of_week,
    start_time,
    end_time,
    valid_from,
    valid_to
)
VALUES
(
    1003,
    1002,
    1,
    '20:00:00',
    '21:30:00',
    CURRENT_DATE,
    NULL
),
(
    1004,
    1002,
    5,
    '20:00:00',
    '21:30:00',
    CURRENT_DATE,
    NULL
);


-- =========================================================
-- 3. Tạo phí nhận lớp chưa thanh toán
-- =========================================================
-- Công thức:
-- 300.000 VND/buổi x 2 buổi/tuần x 4 tuần x 40%
-- = 960.000 VND
--
-- Nếu nghiệp vụ hiện tại tính phí theo công thức khác,
-- bạn chỉ cần thay đổi cột amount.

INSERT INTO public.payments (
    id,
    class_id,
    payer_type,
    fee_percentage,
    amount,
    payment_method,
    status,
    created_at,
    updated_at,
    paid_at,
    paid_transaction_id
)
VALUES (
    1001,
    1002,
    'TUTOR',
    40.00,
    960000,
    NULL,
    'UNPAID',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    NULL,
    NULL
);

-- Thông báo cho gia sư về khoản phí chưa thanh toán
INSERT INTO public.notifications (
    id,
    user_id,
    title,
    content,
    link_url,
    link_entity_type,
    link_entity_id,
    is_read,
    created_at
)
VALUES (
    1001,
    4,
    'Phí nhận lớp chưa thanh toán',
    'Bạn có một khoản phí nhận lớp 960.000 VND cần thanh toán.',
    '/tutor/payments/1001',
    'PAYMENT',
    1001,
    false,
    CURRENT_TIMESTAMP
);

-- Cập nhật sequence nếu database đang dùng sequence thấp hơn các ID seed
SELECT setval(
    'public.class_requests_id_seq',
    GREATEST((SELECT MAX(id) FROM public.class_requests), 1002),
    true
);

SELECT setval(
    'public.class_applications_id_seq',
    GREATEST((SELECT MAX(id) FROM public.class_applications), 1002),
    true
);

SELECT setval(
    'public.classes_id_seq',
    GREATEST((SELECT MAX(id) FROM public.classes), 1002),
    true
);

SELECT setval(
    'public.class_schedules_id_seq',
    GREATEST((SELECT MAX(id) FROM public.class_schedules), 1004),
    true
);

SELECT setval(
    'public.payments_id_seq',
    GREATEST((SELECT MAX(id) FROM public.payments), 1001),
    true
);

SELECT setval(
    'public.notifications_id_seq',
    GREATEST((SELECT MAX(id) FROM public.notifications), 1001),
    true
);

COMMIT;