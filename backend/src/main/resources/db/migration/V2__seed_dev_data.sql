-- =====================================================================
-- EnglishPath - Development seed data (rebuilt from scratch)
-- ---------------------------------------------------------------------
-- File này là điểm khởi chạy chính thức của seed phiên bản v2.
-- Dữ liệu được tạo theo thứ tự phụ thuộc khoá ngoại, có ID cố định cho
-- các entity được tham chiếu (user/tutor/class/contract/room...) và
-- dùng mốc thời gian tương đối theo ngày chạy migration để dữ liệu
-- nghiệp vụ (hạn nộp, lịch dạy, khiếu nại, thông báo) luôn còn hiệu lực.
--
-- Tài khoản đăng nhập development (mật khẩu chung: 123456):
--   admin / support-staff / accountant / tutor* / student* / parent*
-- Rockets.Chat được provisioning sau khi migration này chạy xong bằng
-- module dev-seed trong backend (username dạng ep_u<user_id>).
-- =====================================================================

SET search_path TO public;

-- =====================================================================
-- 1. Danh mục gói lưu trữ và tài khoản người dùng
-- =====================================================================
INSERT INTO storage_tiers (id, code, name, quota_bytes, is_default, is_paid) VALUES
(1, 'FREE',    'Miễn phí',  1073741824,  true,  false),
(2, 'PRO',     'Pro',       10737418240, false, true),
(3, 'PREMIUM', 'Premium',   53687091200, false, true);

INSERT INTO users (id, username, password_hash, full_name, email, phone, date_of_birth, gender,
                   avatar_url, role, status, must_change_password, created_at, updated_at)
SELECT v.id, v.username, '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK',
       v.full_name, v.email, v.phone, v.dob, v.gender, NULL, v.role, v.status, false,
       NOW() - (v.created_age * INTERVAL '1 day'), NOW() - (v.updated_age * INTERVAL '1 day')
FROM (VALUES
    (1,  'admin',         'Nguyễn Minh Quân',   'admin@englishpath.local',         '0900000001', DATE '1988-04-12', 'MALE',   'ADMIN',         'ACTIVE',   900,  5),
    (2,  'support-staff', 'Trần Thu Lê',        'support-staff@englishpath.local', '0900000002', DATE '1995-05-20', 'FEMALE', 'SUPPORT_STAFF', 'ACTIVE',   760, 20),
    (3,  'accountant',    'Lê Hoàng Kế',        'accountant@englishpath.local',    '0900000003', DATE '1993-08-12', 'MALE',   'ACCOUNTANT',    'ACTIVE',   730, 15),
    (4,  'tutor',         'Phạm Ngọc Lan',      'tutor@englishpath.local',         '0900000004', DATE '1998-03-08', 'FEMALE', 'TUTOR',         'ACTIVE',   560,  7),
    (5,  'student',       'Đỗ Anh Khoa',        'student@englishpath.local',       '0900000005', DATE '2010-09-10', 'MALE',   'STUDENT',       'ACTIVE',   420,  3),
    (6,  'tutor2',        'Vũ Thị Hằng',        'tutor2@englishpath.local',        '0900000006', DATE '1996-11-22', 'FEMALE', 'TUTOR',         'ACTIVE',   500, 10),
    (7,  'tutor3',        'Nguyễn Minh Anh',    'tutor3@englishpath.local',        '0900000007', DATE '1998-02-14', 'FEMALE', 'TUTOR',         'ACTIVE',   460, 12),
    (8,  'tutor4',        'Trần Quốc Bảo',      'tutor4@englishpath.local',        '0900000008', DATE '1995-07-30', 'MALE',   'TUTOR',         'ACTIVE',   430,  9),
    (9,  'tutor5',        'Lê Thu Hà',          'tutor5@englishpath.local',        '0900000009', DATE '2000-12-05', 'FEMALE', 'TUTOR',         'ACTIVE',   340,  6),
    (10, 'parent',        'Đỗ Văn Phương',      'parent@englishpath.local',        '0911000001', DATE '1982-03-17', 'MALE',   'PARENT',        'ACTIVE',   400,  4),
    (11, 'tutor6',        'Đặng Quang Minh',    'tutor6@englishpath.local',        '0900000011', DATE '1994-06-18', 'MALE',   'TUTOR',         'ACTIVE',   360,  8),
    (12, 'tutor7',        'Bùi Thu Hương',      'tutor7@englishpath.local',        '0900000012', DATE '1997-09-02', 'FEMALE', 'TUTOR',         'ACTIVE',   320, 11),
    (13, 'tutor8',        'Hoàng Gia Bảo',      'tutor8@englishpath.local',        '0900000013', DATE '1999-01-25', 'MALE',   'TUTOR',         'ACTIVE',     2,  1),
    (14, 'tutor9',        'Ngô Thanh Trúc',     'tutor9@englishpath.local',        '0900000014', DATE '1998-10-11', 'FEMALE', 'TUTOR',         'ACTIVE',     5,  2),
    (15, 'tutor10',       'Lý Khánh Vy',        NULL,                              '0900000015', DATE '2001-07-07', 'OTHER',  'TUTOR',         'ACTIVE',     1,  0),
    (16, 'tutor11',       'Mai Tuấn Kiệt',      'tutor11@englishpath.local',       '0900000016', DATE '1993-12-12', 'MALE',   'TUTOR',         'ACTIVE',    30, 20),
    (17, 'tutor12',       'Phan Văn Phúc',      'tutor12@englishpath.local',       '0900000017', DATE '1990-02-20', 'MALE',   'TUTOR',         'INACTIVE', 200,150),
    (18, 'support-staff2','Nguyễn Thị Hoa',     'support-staff2@englishpath.local','0900000018', DATE '1996-04-04', 'FEMALE', 'SUPPORT_STAFF', 'ACTIVE',   210, 30),
    (19, 'support-staff3','Lê Văn Nam',         'support-staff3@englishpath.local','0900000019', DATE '1992-08-08', 'MALE',   'SUPPORT_STAFF', 'INACTIVE', 420,350),
    (20, 'accountant2',   'Trần Mỹ Duyên',      'accountant2@englishpath.local',   '0900000020', DATE '1997-11-11', 'FEMALE', 'ACCOUNTANT',    'ACTIVE',   100, 20),
    (21, 'accountant3',   'Phạm Đức Long',      'accountant3@englishpath.local',   '0900000021', DATE '1991-05-05', 'MALE',   'ACCOUNTANT',    'INACTIVE', 520,480),
    (22, 'parent2',       'Nguyễn Thu Hà',      'parent2@englishpath.local',       '0911000002', DATE '1985-09-15', 'FEMALE', 'PARENT',        'ACTIVE',   160,  3),
    (23, 'student2',      'Nguyễn Minh Khôi',   'student2@englishpath.local',      '0900000023', DATE '2011-01-20', 'MALE',   'STUDENT',       'ACTIVE',   150,  2),
    (24, 'parent3',       'Lê Anh Tuấn',        'parent3@englishpath.local',       '0911000003', DATE '1983-12-01', 'MALE',   'PARENT',        'ACTIVE',    90,  5),
    (25, 'student3',      'Lê Hoàng Nam',       'student3@englishpath.local',      '0900000025', DATE '2010-06-14', 'MALE',   'STUDENT',       'ACTIVE',    85,  4),
    (26, 'parent4',       'Trần Thị Mai',       'parent4@englishpath.local',       '0911000004', DATE '1986-07-22', 'FEMALE', 'PARENT',        'ACTIVE',   130,  8),
    (27, 'student4',      'Trần Gia Bảo',       'student4@englishpath.local',      '0900000027', DATE '2012-03-03', 'MALE',   'STUDENT',       'ACTIVE',   125,  3),
    (28, 'parent5',       'Phạm Văn Hùng',      'parent5@englishpath.local',       '0911000005', DATE '1984-10-10', 'MALE',   'PARENT',        'ACTIVE',   110,  6),
    (29, 'student5',      'Phạm Minh Anh',      'student5@englishpath.local',      '0900000029', DATE '2011-09-09', 'FEMALE', 'STUDENT',       'ACTIVE',   105,  2),
    (30, 'student6',      'Phạm Quốc Bảo',      'student6@englishpath.local',      '0900000030', DATE '2009-05-05', 'MALE',   'STUDENT',       'ACTIVE',   105,  2),
    (31, 'parent6',       'Trần Văn Vắng',      'parent6@englishpath.local',       '0911000006', DATE '1980-01-01', 'MALE',   'PARENT',        'ACTIVE',    70, 10),
    (32, 'student7',      'Trần Hải Đăng',       'student7@englishpath.local',      '0900000032', DATE '2010-08-08', 'MALE',   'STUDENT',       'ACTIVE',    65,  3),
    (33, 'parent7',       'Bùi Thị Ngọc',       'parent7@englishpath.local',       '0911000007', DATE '1987-03-27', 'FEMALE', 'PARENT',        'ACTIVE',    80, 12),
    (34, 'student8',      'Bùi Khánh Linh',     'student8@englishpath.local',      '0900000034', DATE '2011-11-11', 'FEMALE', 'STUDENT',       'ACTIVE',    75,  2),
    (35, 'parent8',       'Nguyễn Văn Dũng',    'parent8@englishpath.local',       '0911000008', DATE '1981-06-06', 'MALE',   'PARENT',        'ACTIVE',    60,  9),
    (36, 'student9',      'Nguyễn Thu Trang',   'student9@englishpath.local',      '0900000036', DATE '2012-02-02', 'FEMALE', 'STUDENT',       'ACTIVE',    55,  1),
    (37, 'parent9',       'Lê Thị Hồng',        'parent9@englishpath.local',       '0911000009', DATE '1989-02-02', 'FEMALE', 'PARENT',        'ACTIVE',    40, 20),
    (38, 'student10',     'Lê Minh Châu',       'student10@englishpath.local',     NULL,         DATE '2013-04-04', 'FEMALE', 'STUDENT',       'INACTIVE',  45, 20)
) AS v(id, username, full_name, email, phone, dob, gender, role, status, created_age, updated_age);

-- Nhân sự vận hành có mã nhân sự; admin không nằm trong danh mục nhân sự quản lý.
INSERT INTO employees (id, employee_code, hired_date) VALUES
(2,  'NV-0001', CURRENT_DATE - 750),
(3,  'NV-0002', CURRENT_DATE - 720),
(18, 'NV-0003', CURRENT_DATE - 200),
(19, 'NV-0004', NULL),
(20, 'NV-0005', CURRENT_DATE - 90),
(21, 'NV-0006', NULL);

-- =====================================================================
-- 2. Phụ huynh, học sinh và hồ sơ cá nhân
-- =====================================================================
INSERT INTO parents (id, full_name, phone, email, address, user_id, purpose, province, district, ward,
                     created_at, updated_at)
SELECT v.id, v.full_name, v.phone, v.email, v.address, v.user_id, v.purpose, v.province, v.district, v.ward,
       NOW() - (v.created_age * INTERVAL '1 day'), NOW() - (v.updated_age * INTERVAL '1 day')
FROM (VALUES
    (1, 'Đỗ Văn Phương',    '0911000001', 'parent@englishpath.local',   '123 Nguyễn Trãi, Thanh Xuân, Hà Nội',              10,   'Luyện IELTS cho con',                 'Hà Nội', 'Thanh Xuân',  'Khương Trung', 390,  4),
    (2, 'Nguyễn Thu Hà',    '0911000002', 'parent2@englishpath.local',  '45 Cầu Giấy, Quan Hoa, Cầu Giấy, Hà Nội',          22,   'Cải thiện giao tiếp cho con',          'Hà Nội', 'Cầu Giấy',    'Quan Hoa',     150,  3),
    (3, 'Lê Anh Tuấn',      '0911000003', 'parent3@englishpath.local',  '12 Nguyễn Phong Sắc, Dịch Vọng Hậu, Cầu Giấy, Hà Nội', 24, 'Ôn thi vào lớp 10 môn Tiếng Anh',      'Hà Nội', 'Cầu Giấy',    'Dịch Vọng Hậu', 80, 5),
    (4, 'Trần Thị Mai',     '0911000004', 'parent4@englishpath.local',  '88 Trần Duy Hưng, Trung Hòa, Cầu Giấy, Hà Nội',    26,   'Luyện IELTS 6.5 cho con',              'Hà Nội', 'Cầu Giấy',    'Trung Hòa',    120,  8),
    (5, 'Phạm Văn Hùng',    '0911000005', 'parent5@englishpath.local',  '27 Nguyễn Trãi, Thanh Xuân, Hà Nội',               28,   'Học tiếng Anh cho hai con',            'Hà Nội', 'Thanh Xuân',  'Khương Trung', 100,  6),
    (6, 'Trần Văn Vắng',    '0911000006', 'parent6@englishpath.local',  '10 Tây Sơn, Đống Đa, Hà Nội',                      31,   'Tìm gia sư cho con',                   'Hà Nội', 'Đống Đa',     'Nam Đồng',      60, 10),
    (7, 'Bùi Thị Ngọc',     '0911000007', 'parent7@englishpath.local',  '56 Lê Văn Lương, Thanh Xuân, Hà Nội',              33,   'Luyện giao tiếp cho con',              'Hà Nội', 'Thanh Xuân',  'Nhân Chính',    70, 12),
    (8, 'Nguyễn Văn Dũng',  '0911000008', 'parent8@englishpath.local',  '19 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội',              35,   'Ôn thi TOEIC cho con',                 'Hà Nội', 'Hoàn Kiếm',   'Phan Chu Trinh',50,  9),
    (9, 'Lê Thị Hồng',      '0911000009', 'parent9@englishpath.local',  '33 Giải Phóng, Hai Bà Trưng, Hà Nội',              37,   'Làm quen tiếng Anh cho con',           'Hà Nội', 'Hai Bà Trưng','Đồng Tâm',      40, 20)
) AS v(id, full_name, phone, email, address, user_id, purpose, province, district, ward, created_age, updated_age);

INSERT INTO students (id, parent_id, school, grade, learning_goal, elo, updated_at)
SELECT v.id, v.parent_id, v.school, v.grade, v.learning_goal, v.elo,
       NOW() - (v.updated_age * INTERVAL '1 day')
FROM (VALUES
    (5,  1, 'THPT Việt Đức',        'Lớp 10', 'Nâng IELTS từ 5.0 lên 6.5',              1180, 3),
    (23, 2, 'THCS Cầu Giấy',        'Lớp 8',  'Cải thiện giao tiếp và ngữ pháp',         1050, 2),
    (25, 3, 'THCS Dịch Vọng',       'Lớp 9',  'Ôn thi vào lớp 10 môn Tiếng Anh',         1120, 4),
    (27, 4, 'THCS Trung Hòa',       'Lớp 7',  'Phát triển kỹ năng nghe nói',              988, 3),
    (29, 5, 'THCS Nguyễn Trãi',     'Lớp 8',  'Luyện giao tiếp tiếng Anh',               1010, 2),
    (30, 5, 'THPT Nguyễn Trãi',     'Lớp 10', 'Luyện IELTS 6.0',                          1090, 2),
    (32, 6, 'THCS Đống Đa',         'Lớp 9',  'Củng cố ngữ pháp',                          950, 3),
    (34, 7, 'THCS Thanh Xuân',      'Lớp 8',  'Luyện nghe nói',                            920, 2),
    (36, 8, 'THPT Việt Đức',        'Lớp 11', 'Luyện TOEIC 700',                          1150, 1),
    (38, 9, NULL,                   'Lớp 6',  NULL,                                        800,20)
) AS v(id, parent_id, school, grade, learning_goal, elo, updated_age);

-- Cài đặt ôn tập cho một số học sinh (học sinh khác dùng mặc định của ứng dụng).
INSERT INTO student_settings (student_id, auto_review_wrong, updated_at) VALUES
(5,  true,  NOW() - INTERVAL '10 days'),
(23, false, NOW() - INTERVAL '8 days'),
(25, true,  NOW() - INTERVAL '6 days'),
(27, true,  NOW() - INTERVAL '4 days');

-- =====================================================================
-- 3. Hồ sơ gia sư: đủ trạng thái hồ sơ (INCOMPLETE/PENDING/ACTIVE/INACTIVE/REJECTED)
-- =====================================================================
INSERT INTO tutors (id, address, university, major, education_status, bio, video_url, profile_status,
                    rejection_reason, reviewed_by, reviewed_at, updated_at, hometown, submitted_at,
                    is_open_to_teaching, storage_tier_id, storage_tier_expires_at,
                    bank_account_name, bank_name, bank_account_number)
SELECT v.id, v.address, v.university, v.major, v.education_status, v.bio, v.video_url, v.profile_status,
       v.rejection_reason, v.reviewed_by,
       CASE WHEN v.reviewed_age IS NULL THEN NULL ELSE NOW() - (v.reviewed_age * INTERVAL '1 day') END,
       NOW() - (v.updated_age * INTERVAL '1 day'), v.hometown,
       CASE WHEN v.submitted_age IS NULL THEN NULL ELSE NOW() - (v.submitted_age * INTERVAL '1 day') END,
       v.is_open, v.storage_tier_id,
       CASE WHEN v.tier_expires_in_days IS NULL THEN NULL
            ELSE NOW() + (v.tier_expires_in_days * INTERVAL '1 day') END,
       v.bank_account_name, v.bank_name, v.bank_account_number
FROM (VALUES
    (4,  'Số 8 Nguyễn Khánh Toàn, Cầu Giấy, Hà Nội', 'Đại học Ngoại ngữ – ĐHQGHN', 'Ngôn ngữ Anh', 'GRADUATED',
         'Gia sư IELTS 8.0, 5 năm kinh nghiệm luyện thi và tiếng Anh giao tiếp cho học sinh THPT.',
         'https://www.youtube.com/watch?v=englishpath-tutor-4', 'ACTIVE', NULL, 1, 520, 'Nam Định', 530, true, 2, 20,
         'PHAM NGOC LAN', 'Techcombank (TCB)', '19035551234', 7),
    (6,  'Số 12 Chùa Bộc, Đống Đa, Hà Nội', 'Đại học Sư phạm Hà Nội', 'Sư phạm Tiếng Anh', 'LECTURER',
         'Giảng viên tiếng Anh, chuyên TOEIC và tiếng Anh doanh nghiệp.',
         'https://www.youtube.com/watch?v=englishpath-tutor-6', 'ACTIVE', NULL, 1, 490, 'Thanh Hóa', 500, true, 3, 265,
         'VU THI HANG', 'MB Bank (MB)', '0369852147', 10),
    (7,  'Số 25 Nguyễn Chí Thanh, Đống Đa, Hà Nội', 'Đại học Ngoại thương', 'Ngôn ngữ Anh', 'GRADUATED',
         'Gia sư IELTS 8.5, luyện Writing và Speaking học thuật cho học sinh, sinh viên.',
         NULL, 'ACTIVE', NULL, 1, 440, 'Hải Phòng', 450, true, 1, NULL,
         'NGUYEN MINH ANH', 'Vietcombank (VCB)', '0071001234568', 12),
    (8,  'Số 40 Trần Duy Hưng, Cầu Giấy, Hà Nội', 'Đại học Kinh tế Quốc dân', 'Tiếng Anh thương mại',
         'GRADUATED', 'Gia sư giao tiếp và tiếng Anh cho người đi làm, tập trung phản xạ nghe nói.',
         'https://www.youtube.com/watch?v=englishpath-tutor-8', 'ACTIVE', NULL, 1, 410, 'Nghệ An', 420, true, 1, NULL,
         'TRAN QUOC BAO', 'MB Bank (MB)', '0369852148', 9),
    (9,  'Số 18 Bạch Mai, Hai Bà Trưng, Hà Nội', 'Đại học Sư phạm Hà Nội', 'Sư phạm Tiếng Anh', 'STUDENT',
         'Sinh viên sư phạm Anh, nhận dạy ngữ pháp và tiếng Anh THCS.',
         NULL, 'ACTIVE', NULL, 1, 320, 'Thái Bình', 330, true, 1, NULL,
         'LE THU HA', 'Vietcombank (VCB)', '0071001234569', 6),
    (11, 'Số 70 Nguyễn Trãi, Thanh Xuân, Hà Nội', 'Đại học Hà Nội', 'Tiếng Anh', 'GRADUATED',
         'Gia sư TOEIC và tiếng Anh giao tiếp cho học sinh THPT.',
         'https://www.youtube.com/watch?v=englishpath-tutor-11', 'ACTIVE', NULL, 1, 340, 'Hà Nội', 350, true, 2, 60,
         'DANG QUANG MINH', 'Techcombank (TCB)', '19035551235', 8),
    (12, 'Số 22 Lê Văn Lương, Thanh Xuân, Hà Nội', 'Học viện Ngoại giao', 'Ngôn ngữ Anh', 'GRADUATED',
         'Gia sư luyện nghe nói và phản xạ giao tiếp.',
         NULL, 'ACTIVE', NULL, 1, 290, 'Nam Định', 300, true, 1, NULL,
         NULL, NULL, NULL, 11),
    (13, 'Số 15 Cầu Giấy, Dịch Vọng, Cầu Giấy, Hà Nội', 'Đại học Sư phạm Hà Nội', 'Sư phạm Tiếng Anh',
         'GRADUATED', 'Gia sư trẻ, chuyên ngữ pháp và luyện đề cho học sinh THCS.', NULL, 'PENDING', NULL,
         NULL, NULL, 'Hưng Yên', 2, true, 1, NULL, NULL, NULL, NULL, 2),
    (14, 'Số 60 Thái Hà, Trung Liệt, Đống Đa, Hà Nội', 'Đại học Ngoại ngữ – ĐHQGHN', 'Tiếng Anh',
         'GRADUATED', 'Có kinh nghiệm dạy IELTS cơ bản và tiếng Anh giao tiếp.', NULL, 'PENDING', NULL,
         NULL, NULL, 'Bắc Ninh', 5, true, 1, NULL, NULL, NULL, NULL, 5),
    (15, NULL, NULL, NULL, NULL, NULL, NULL, 'INCOMPLETE', NULL,
         NULL, NULL, 'Hải Dương', NULL, true, 1, NULL, NULL, NULL, NULL, 1),
    (16, 'Số 9 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội', 'Đại học Thăng Long', 'Tiếng Anh', 'GRADUATED',
         'Gia sư luyện thi IELTS và tiếng Anh học thuật.', NULL, 'REJECTED',
         'Chứng chỉ IELTS tải lên bị mờ, vui lòng nộp lại bản rõ hơn.',
         1, 25, 'Hà Nội', 30, false, 1, NULL, NULL, NULL, NULL, 20),
    (17, 'Số 33 Giải Phóng, Đồng Tâm, Hai Bà Trưng, Hà Nội', 'Đại học Sư phạm Hà Nội', 'Sư phạm Tiếng Anh',
         'GRADUATED', 'Từng dạy tiếng Anh giao tiếp và luyện thi TOEIC.', NULL, 'INACTIVE', NULL,
         1, 190, 'Hà Nam', 200, false, 1, NULL,
         'PHAN VAN PHUC', 'Techcombank (TCB)', '19035551236', 150)
) AS v(id, address, university, major, education_status, bio, video_url, profile_status, rejection_reason,
       reviewed_by, reviewed_age, hometown, submitted_age, is_open, storage_tier_id, tier_expires_in_days,
       bank_account_name, bank_name, bank_account_number, updated_age);

INSERT INTO tutor_storage_subscriptions (tutor_id, tier_id, duration_months, granted_at, expires_at, granted_by)
VALUES
(4,  2, 1,  NOW() - INTERVAL '10 days',  NOW() + INTERVAL '20 days', 1),
(6,  3, 12, NOW() - INTERVAL '100 days', NOW() + INTERVAL '265 days', 1),
(7,  2, 1,  NOW() - INTERVAL '60 days',  NOW() - INTERVAL '30 days', 1),
(11, 2, 3,  NOW() - INTERVAL '30 days',  NOW() + INTERVAL '60 days', 18);

INSERT INTO tutor_credentials (id, tutor_id, credential_type, title, score, description, issued_at, file_url,
                               is_verified, verified_by, verified_at, created_at)
VALUES
(1, 4,  'CERTIFICATE', 'IELTS Academic', '8.0',  'IELTS Academic overall 8.0, Speaking 8.5.', DATE '2024-06-15',
 'credentials/seed-tutor4-ielts.pdf', true, 1, NOW() - INTERVAL '515 days', NOW() - INTERVAL '520 days'),
(2, 4,  'ACHIEVEMENT', 'Giải nhì Olympic Tiếng Anh sinh viên', 'Nhì', 'Giải nhì khu vực phía Bắc.', DATE '2022-05-20',
 'credentials/seed-tutor4-olympic.pdf', false, NULL, NULL, NOW() - INTERVAL '520 days'),
(3, 6,  'CERTIFICATE', 'TOEIC Listening & Reading', '990', 'TOEIC Listening & Reading 990.', DATE '2023-11-20',
 'credentials/seed-tutor6-toeic.pdf', true, 1, NOW() - INTERVAL '485 days', NOW() - INTERVAL '500 days'),
(4, 6,  'CERTIFICATE', 'TESOL', NULL, 'Chứng chỉ giảng dạy tiếng Anh TESOL.', DATE '2022-08-20',
 'credentials/seed-tutor6-tesol.pdf', true, 1, NOW() - INTERVAL '485 days', NOW() - INTERVAL '500 days'),
(5, 7,  'CERTIFICATE', 'IELTS Academic', '8.5', 'IELTS Academic overall 8.5.', DATE '2025-03-10',
 'credentials/seed-tutor7-ielts.pdf', true, 1, NOW() - INTERVAL '445 days', NOW() - INTERVAL '450 days'),
(6, 8,  'CERTIFICATE', 'TESOL', NULL, 'Chứng chỉ TESOL dành cho giảng dạy tiếng Anh giao tiếp.', DATE '2024-08-20',
 'credentials/seed-tutor8-tesol.pdf', true, 1, NOW() - INTERVAL '415 days', NOW() - INTERVAL '420 days'),
(7, 9,  'CERTIFICATE', 'TOEIC Listening & Reading', '850', 'TOEIC 850, chuyên luyện ngữ pháp THCS.', DATE '2025-01-15',
 'credentials/seed-tutor9-toeic.pdf', true, 1, NOW() - INTERVAL '325 days', NOW() - INTERVAL '330 days'),
(8, 11, 'CERTIFICATE', 'TOEIC Listening & Reading', '950', 'TOEIC 950, chuyên tiếng Anh giao tiếp.', DATE '2024-09-01',
 'credentials/seed-tutor11-toeic.pdf', true, 1, NOW() - INTERVAL '345 days', NOW() - INTERVAL '350 days'),
(9, 12, 'CERTIFICATE', 'IELTS Academic', '7.5', 'IELTS 7.5, tập trung nghe nói.', DATE '2025-02-01',
 'credentials/seed-tutor12-ielts.pdf', false, NULL, NULL, NOW() - INTERVAL '295 days'),
(10, 13,'CERTIFICATE', 'IELTS Academic', '7.5', 'Hồ sơ đang chờ duyệt.', DATE '2025-06-01',
 'credentials/seed-tutor13-ielts.pdf', false, NULL, NULL, NOW() - INTERVAL '2 days'),
(11, 14,'CERTIFICATE', 'TESOL', NULL, 'Hồ sơ đang chờ duyệt.', DATE '2024-12-01',
 'credentials/seed-tutor14-tesol.pdf', false, NULL, NULL, NOW() - INTERVAL '5 days'),
(12, 16,'CERTIFICATE', 'IELTS Academic', '7.0', 'Bản tải lên bị mờ, đã bị trả hồ sơ.', DATE '2024-04-01',
 'credentials/seed-tutor16-ielts.pdf', false, NULL, NULL, NOW() - INTERVAL '30 days'),
(13, 17,'CERTIFICATE', 'TOEIC Listening & Reading', '850', 'Chứng chỉ đã xác minh trước khi khóa hồ sơ.', DATE '2023-03-01',
 'credentials/seed-tutor17-toeic.pdf', true, 1, NOW() - INTERVAL '195 days', NOW() - INTERVAL '200 days');

INSERT INTO tutor_experiences (id, tutor_id, role, organization, period, created_at) VALUES
(1,  4,  'Gia sư IELTS',                 'Trung tâm Anh ngữ Sunrise', '2021 - 2024', NOW() - INTERVAL '520 days'),
(2,  4,  'Trợ giảng tiếng Anh',          'Đại học Ngoại ngữ – ĐHQGHN', '2020 - 2021', NOW() - INTERVAL '520 days'),
(3,  6,  'Giảng viên tiếng Anh',         'Đại học Sư phạm Hà Nội', '2019 - nay', NOW() - INTERVAL '490 days'),
(4,  6,  'Chuyên viên đào tạo TOEIC',    'Công ty EduViet', '2018 - 2019', NOW() - INTERVAL '490 days'),
(5,  7,  'Gia sư IELTS Writing',         'Trung tâm IELTS Hub', '2022 - 2024', NOW() - INTERVAL '440 days'),
(6,  8,  'Gia sư tiếng Anh giao tiếp',   'Trung tâm Global Talk', '2020 - 2024', NOW() - INTERVAL '410 days'),
(7,  9,  'Gia sư tiếng Anh THCS',        'Trung tâm Học Tốt', '2023 - nay', NOW() - INTERVAL '320 days'),
(8,  11, 'Gia sư TOEIC và giao tiếp',    'Trung tâm BizEnglish', '2021 - 2024', NOW() - INTERVAL '345 days'),
(9,  12, 'Gia sư luyện nghe nói',        'Trung tâm Speak Up', '2022 - 2024', NOW() - INTERVAL '290 days'),
(10, 13, 'Gia sư ngữ pháp',              'Trung tâm Anh ngữ Nhỏ', '2024 - nay', NOW() - INTERVAL '2 days');

INSERT INTO tutor_prices (id, tutor_id, teaching_mode, price_per_session, program) VALUES
(1,  4,  'ONLINE',   250000, 'IELTS'),
(2,  4,  'AT_HOME',  300000, 'IELTS / Giao tiếp'),
(3,  6,  'ONLINE',   260000, 'TOEIC / Business English'),
(4,  6,  'AT_HOME',  320000, 'TOEIC / Giao tiếp'),
(5,  7,  'ONLINE',   220000, 'IELTS'),
(6,  7,  'AT_HOME',  280000, 'IELTS'),
(7,  8,  'ONLINE',   300000, 'Giao tiếp'),
(8,  8,  'AT_HOME',  350000, 'Giao tiếp'),
(9,  9,  'ONLINE',   200000, 'Tiếng Anh THCS'),
(10, 9,  'AT_HOME',  250000, 'Tiếng Anh THCS'),
(11, 11, 'ONLINE',   260000, 'TOEIC / Giao tiếp'),
(12, 11, 'AT_HOME',  300000, 'TOEIC / Giao tiếp'),
(13, 12, 'ONLINE',   230000, 'Giao tiếp'),
(14, 12, 'AT_HOME',  280000, 'Giao tiếp'),
(15, 13, 'ONLINE',   200000, 'Ngữ pháp'),
(16, 14, 'ONLINE',   210000, 'IELTS cơ bản');

INSERT INTO tutor_service_areas (id, tutor_id, province, district) VALUES
(1,  4,  'Hà Nội', 'Cầu Giấy'),
(2,  4,  'Hà Nội', 'Thanh Xuân'),
(3,  4,  'Hà Nội', NULL),
(4,  6,  'Hà Nội', 'Đống Đa'),
(5,  6,  'Hà Nội', 'Cầu Giấy'),
(6,  7,  'Hà Nội', 'Đống Đa'),
(7,  7,  'Hà Nội', 'Ba Đình'),
(8,  8,  'Hà Nội', 'Cầu Giấy'),
(9,  8,  'Hà Nội', 'Thanh Xuân'),
(10, 9,  'Hà Nội', 'Hai Bà Trưng'),
(11, 11, 'Hà Nội', 'Thanh Xuân'),
(12, 12, 'Hà Nội', 'Thanh Xuân'),
(13, 13, 'Hà Nội', 'Cầu Giấy'),
(14, 14, 'Hà Nội', 'Đống Đa');

INSERT INTO tutor_specialties (id, tutor_id, specialty, grade_level, credential_id, is_verified, verified_by, verified_at) VALUES
(1,  4,  'IELTS',                     'Lớp 10 - 12',       1, true,  1, NOW() - INTERVAL '515 days'),
(2,  4,  'Tiếng Anh giao tiếp',       'THCS - Người lớn',  2, true,  1, NOW() - INTERVAL '515 days'),
(3,  6,  'TOEIC',                     'Sinh viên - Người đi làm', 3, true, 1, NOW() - INTERVAL '485 days'),
(4,  6,  'Business English',          'Người đi làm',       4, true,  1, NOW() - INTERVAL '485 days'),
(5,  7,  'IELTS',                     'Lớp 10 - 12',        5, true,  1, NOW() - INTERVAL '445 days'),
(6,  7,  'Tiếng Anh học thuật',       'THPT - Sinh viên',   5, true,  1, NOW() - INTERVAL '445 days'),
(7,  8,  'Tiếng Anh giao tiếp',       'THCS - Người lớn',   6, true,  1, NOW() - INTERVAL '415 days'),
(8,  9,  'Ngữ pháp',                  'THCS',               7, true,  1, NOW() - INTERVAL '325 days'),
(9,  11, 'TOEIC',                     'THPT - Sinh viên',   8, true,  1, NOW() - INTERVAL '345 days'),
(10, 12, 'Luyện nghe nói',            'THCS - THPT',        9, false, NULL, NULL),
(11, 13, 'Ngữ pháp',                  'THCS',               10, false, NULL, NULL),
(12, 14, 'IELTS cơ bản',              'THCS - THPT',        11, false, NULL, NULL);

INSERT INTO tutor_availabilities (id, tutor_id, day_of_week, time_slot) VALUES
(1,  4,  1, 'EVENING'),
(2,  4,  2, 'EVENING'),
(3,  4,  4, 'EVENING'),
(4,  4,  6, 'MORNING'),
(5,  6,  1, 'AFTERNOON'),
(6,  6,  2, 'EVENING'),
(7,  6,  4, 'EVENING'),
(8,  6,  5, 'AFTERNOON'),
(9,  7,  1, 'EVENING'),
(10, 7,  2, 'EVENING'),
(11, 7,  3, 'EVENING'),
(12, 7,  5, 'EVENING'),
(13, 8,  1, 'EVENING'),
(14, 8,  3, 'EVENING'),
(15, 8,  5, 'EVENING'),
(16, 8,  7, 'MORNING'),
(17, 9,  1, 'EVENING'),
(18, 9,  2, 'EVENING'),
(19, 9,  3, 'EVENING'),
(20, 11, 1, 'EVENING'),
(21, 11, 2, 'EVENING'),
(22, 11, 3, 'EVENING'),
(23, 11, 4, 'EVENING'),
(24, 12, 2, 'EVENING'),
(25, 12, 3, 'EVENING'),
(26, 12, 5, 'EVENING'),
(27, 12, 7, 'AFTERNOON');

-- =====================================================================
-- 4. Lớp cần gia sư: đủ trạng thái NEW / WORKING / OPEN / MATCHED / REMATCH / CANCELLED
-- =====================================================================
-- R1: tin phụ huynh tự đăng, đang chờ nhân viên hỗ trợ xử lý (NEW, chưa gán).
INSERT INTO class_requests (
    id, parent_id, student_id, class_requirement, teaching_mode, price_per_session, preferred_schedule,
    tutor_requirement, status, created_by, created_at, updated_at, sessions_per_week, fee_percentage,
    student_name, student_grade, student_school, student_learning_goal, source, purpose,
    province, district, ward, address, gender_requirement, duration_type, session_duration_minutes)
VALUES (
    1, 1, NULL, 'Luyện IELTS 6.5 cho học sinh lớp 10, tập trung Speaking và ngữ pháp.',
    'ONLINE', 250000, 'Tối thứ 3 và thứ 5, 19:00 - 20:30',
    'Gia sư IELTS 7.5 trở lên, kiên nhẫn với học sinh lớp 10.', 'NEW', 10,
    NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', 2, 35,
    'Đỗ Anh Khoa', 'Lớp 10', 'THPT Việt Đức', 'IELTS 6.5', 'POSTING', 'Luyện thi IELTS',
    'Hà Nội', 'Thanh Xuân', 'Khương Trung', 'Học trực tuyến', 'ANY', 'REGULAR', 90);

-- R2: phụ huynh đăng tin, nhân viên hỗ trợ đang xử lý (WORKING).
INSERT INTO class_requests (
    id, parent_id, student_id, class_requirement, teaching_mode, price_per_session, preferred_schedule,
    tutor_requirement, status, created_by, handled_by, created_at, updated_at, sessions_per_week,
    fee_percentage, source, purpose, province, district, ward, address, gender_requirement, duration_type,
    assigned_staff_id, assigned_at, session_duration_minutes)
VALUES (
    2, 2, 23, 'Luyện giao tiếp tiếng Anh cho học sinh lớp 8, ưu tiên phản xạ nghe nói.',
    'AT_HOME', 280000, 'Tối thứ 2 và thứ 4, 17:30 - 19:00',
    'Gia sư có kinh nghiệm dạy THCS, có thể đến nhà tại Cầu Giấy.', 'WORKING', 22, 2,
    NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 days', 2, 35,
    'POSTING', 'Giao tiếp', 'Hà Nội', 'Cầu Giấy', 'Quan Hoa',
    '45 Cầu Giấy, Quan Hoa, Cầu Giấy, Hà Nội', 'FEMALE', 'REGULAR', 2, NOW() - INTERVAL '2 days', 90);

-- R3: lớp đang mở, có ứng viên và một đề xuất đang chờ ký.
INSERT INTO class_requests (
    id, parent_id, student_id, class_requirement, teaching_mode, price_per_session, preferred_schedule,
    tutor_requirement, status, created_by, handled_by, created_at, updated_at, sessions_per_week,
    fee_percentage, source, purpose, province, district, ward, address, duration_type,
    assigned_staff_id, assigned_at, applicant_notified_at, session_duration_minutes)
VALUES (
    3, 5, 30, 'Luyện IELTS Speaking và Writing, mục tiêu 6.0.',
    'ONLINE', 300000, 'Tối thứ 3 và thứ 6, 19:00 - 20:30', 'Gia sư IELTS 7.5 trở lên.',
    'OPEN', 2, 2, NOW() - INTERVAL '5 days', NOW() - INTERVAL '4 days', 2, 35,
    'STAFF', 'Luyện thi IELTS', 'Hà Nội', 'Thanh Xuân', 'Khương Trung', 'Học trực tuyến', 'REGULAR',
    2, NOW() - INTERVAL '4 days', NOW() - INTERVAL '1 day', 90);

-- R4: lớp đang mở nhưng chưa có ứng viên, đã quá 14 ngày để job nhắc phụ huynh.
INSERT INTO class_requests (
    id, parent_id, student_id, class_requirement, teaching_mode, price_per_session, preferred_schedule,
    tutor_requirement, status, created_by, handled_by, created_at, updated_at, sessions_per_week,
    fee_percentage, source, purpose, province, district, ward, address, gender_requirement, duration_type,
    assigned_staff_id, assigned_at, session_duration_minutes)
VALUES (
    4, 4, 27, 'Củng cố ngữ pháp và luyện nghe cho học sinh lớp 7.',
    'ONLINE', 200000, 'Chiều thứ 7 và Chủ nhật, 15:00 - 16:30', 'Gia sư kiên nhẫn, có kinh nghiệm THCS.',
    'OPEN', 26, 18, NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days', 2, 35,
    'POSTING', 'Củng cố ngữ pháp', 'Hà Nội', 'Cầu Giấy', 'Trung Hòa', 'Học trực tuyến', 'ANY', 'REGULAR',
    18, NOW() - INTERVAL '8 days', 90);

-- R5 - R13: các đơn đã ghép được gia sư, tương ứng với lớp học bên dưới.
INSERT INTO class_requests (
    id, parent_id, student_id, class_requirement, teaching_mode, price_per_session, preferred_schedule,
    tutor_requirement, status, created_by, handled_by, created_at, updated_at, sessions_per_week,
    fee_percentage, source, purpose, province, district, ward, address, duration_type,
    assigned_staff_id, assigned_at, applicant_notified_at, session_duration_minutes)
VALUES
(5, 1, 5, 'Luyện IELTS 6.0, tập trung Speaking và ngữ pháp nền.', 'ONLINE', 240000,
 'Tối thứ 2 và thứ 4, 18:00 - 19:30', 'Gia sư IELTS 8.0, có kinh nghiệm THPT.', 'MATCHED', 2, 2,
 NOW() - INTERVAL '70 days', NOW() - INTERVAL '64 days', 2, 25, 'STAFF', 'Luyện thi IELTS',
 'Hà Nội', 'Thanh Xuân', 'Khương Trung', 'Học trực tuyến', 'SHORT_TERM', 2, NOW() - INTERVAL '64 days',
 NOW() - INTERVAL '65 days', 90),
(6, 2, 23, 'Luyện TOEIC/ngữ pháp cơ bản cho học sinh lớp 8.', 'ONLINE', 230000,
 'Tối thứ 3 và thứ 5, 18:30 - 20:00', 'Gia sư có kinh nghiệm TOEIC.', 'MATCHED', 2, 2,
 NOW() - INTERVAL '152 days', NOW() - INTERVAL '145 days', 2, 25, 'STAFF', 'Luyện thi TOEIC',
 'Hà Nội', 'Cầu Giấy', 'Quan Hoa', 'Học trực tuyến', 'SHORT_TERM', 2, NOW() - INTERVAL '145 days',
 NOW() - INTERVAL '146 days', 90),
(7, 3, 25, 'Luyện IELTS Writing và Speaking học thuật.', 'ONLINE', 220000,
 'Tối thứ 2 và thứ 4, 20:00 - 21:30', 'Gia sư IELTS 8.0 trở lên.', 'MATCHED', 18, 2,
 NOW() - INTERVAL '85 days', NOW() - INTERVAL '76 days', 2, 35, 'STAFF', 'Luyện thi IELTS',
 'Hà Nội', 'Cầu Giấy', 'Dịch Vọng Hậu', 'Học trực tuyến', 'REGULAR', 2, NOW() - INTERVAL '76 days',
 NOW() - INTERVAL '77 days', 90),
(8, 4, 27, 'Luyện tiếng Anh giao tiếp cho học sinh lớp 7.', 'ONLINE', 300000,
 'Sáng thứ 7 và Chủ nhật, 09:00 - 11:00', 'Gia sư giao tiếp có kinh nghiệm THCS.', 'MATCHED', 26, 2,
 NOW() - INTERVAL '65 days', NOW() - INTERVAL '60 days', 2, 25, 'POSTING', 'Giao tiếp',
 'Hà Nội', 'Cầu Giấy', 'Trung Hòa', 'Học trực tuyến', 'SHORT_TERM', 2, NOW() - INTERVAL '60 days',
 NOW() - INTERVAL '61 days', 120),
(9, 5, 30, 'Luyện IELTS 6.0, ưu tiên Speaking.', 'ONLINE', 260000,
 'Tối thứ 3 và thứ 6, 19:00 - 20:30', 'Gia sư IELTS 7.5 trở lên.', 'MATCHED', 2, 2,
 NOW() - INTERVAL '16 days', NOW() - INTERVAL '14 days', 2, 35, 'STAFF', 'Luyện thi IELTS',
 'Hà Nội', 'Thanh Xuân', 'Khương Trung', 'Học trực tuyến', 'REGULAR', 2, NOW() - INTERVAL '14 days',
 NOW() - INTERVAL '15 days', 90),
(10, 6, 32, 'Củng cố ngữ pháp lớp 9, chuẩn bị thi vào 10.', 'ONLINE', 210000,
 'Tối thứ 2 và thứ 4, 19:00 - 20:30', 'Gia sư có kinh nghiệm luyện thi vào 10.', 'MATCHED', 2, 2,
 NOW() - INTERVAL '18 days', NOW() - INTERVAL '14 days', 2, 35, 'STAFF', 'Luyện thi vào lớp 10',
 'Hà Nội', 'Đống Đa', 'Nam Đồng', 'Học trực tuyến', 'REGULAR', 2, NOW() - INTERVAL '14 days',
 NOW() - INTERVAL '15 days', 90),
(11, 7, 34, 'Luyện nghe nói cho học sinh lớp 8 tại nhà.', 'AT_HOME', 190000,
 'Chiều thứ 7 và Chủ nhật, 15:00 - 16:30', 'Gia sư có thể đến nhà tại Thanh Xuân.', 'MATCHED', 18, 18,
 NOW() - INTERVAL '25 days', NOW() - INTERVAL '20 days', 2, 35, 'STAFF', 'Giao tiếp',
 'Hà Nội', 'Thanh Xuân', 'Nhân Chính', '56 Lê Văn Lương, Thanh Xuân, Hà Nội', 'REGULAR',
 18, NOW() - INTERVAL '20 days', NOW() - INTERVAL '21 days', 90),
(12, 8, 36, 'Luyện TOEIC 700 cho học sinh lớp 11.', 'ONLINE', 250000,
 'Tối thứ 2 và thứ 5, 19:30 - 21:00', 'Gia sư TOEIC 900 trở lên.', 'CANCELLED', 2, 2,
 NOW() - INTERVAL '45 days', NOW() - INTERVAL '8 days', 2, 35, 'STAFF', 'Luyện thi TOEIC',
 'Hà Nội', 'Hoàn Kiếm', 'Phan Chu Trinh', 'Học trực tuyến', 'REGULAR', 2, NOW() - INTERVAL '38 days',
 NOW() - INTERVAL '39 days', 90),
(13, 6, 32, 'Luyện IELTS 5.5 cho học sinh lớp 9.', 'ONLINE', 210000,
 'Tối thứ 7 và Chủ nhật, 15:00 - 16:30', 'Gia sư IELTS có kinh nghiệm.', 'REMATCH', 2, 2,
 NOW() - INTERVAL '38 days', NOW() - INTERVAL '20 days', 2, 35, 'STAFF', 'Luyện thi IELTS',
 'Hà Nội', 'Đống Đa', 'Nam Đồng', 'Học trực tuyến', 'REGULAR', 2, NOW() - INTERVAL '33 days',
 NOW() - INTERVAL '34 days', 90);

UPDATE class_requests SET cancel_reason = 'Gia đình thay đổi kế hoạch học tập.' WHERE id = 12;
UPDATE class_requests SET student_name = 'Phạm Quốc Bảo', student_grade = 'Lớp 10',
       student_school = 'THPT Nguyễn Trãi', student_learning_goal = 'IELTS 6.0' WHERE id = 3;
UPDATE class_requests SET student_name = 'Trần Gia Bảo', student_grade = 'Lớp 7',
       student_school = 'THCS Trung Hòa', student_learning_goal = 'Cải thiện ngữ pháp' WHERE id = 4;

-- R14: tin của phụ huynh đã bị hủy và ẩn khỏi danh sách của phụ huynh.
INSERT INTO class_requests (
    id, parent_id, student_id, class_requirement, teaching_mode, price_per_session, preferred_schedule,
    tutor_requirement, status, cancel_reason, created_by, handled_by, created_at, updated_at,
    sessions_per_week, fee_percentage, source, purpose, province, district, ward, address, duration_type,
    assigned_staff_id, assigned_at, parent_hidden_at, session_duration_minutes)
VALUES (
    14, 2, 23, 'Tìm gia sư giao tiếp cho học sinh lớp 8.', 'ONLINE', 210000,
    'Tối thứ 3 và thứ 5, 19:00 - 20:30', 'Gia sư giao tiếp.', 'CANCELLED',
    'Phụ huynh đã chọn hình thức học khác.', 22, 2, NOW() - INTERVAL '50 days', NOW() - INTERVAL '42 days',
    2, 35, 'POSTING', 'Giao tiếp', 'Hà Nội', 'Cầu Giấy', 'Quan Hoa', 'Học trực tuyến', 'REGULAR',
    2, NOW() - INTERVAL '45 days', NOW() - INTERVAL '40 days', 90);

-- R15 - R17: khách tư vấn (CONSULT): không bắt buộc parent_id/student_id, bắt buộc contact_phone.
INSERT INTO class_requests (
    id, parent_id, student_id, class_requirement, status, created_at, updated_at, source, purpose,
    province, district, contact_name, contact_phone)
VALUES
(15, NULL, NULL, NULL, 'NEW', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', 'CONSULT',
 'Tư vấn IELTS cho con lớp 11', 'Hà Nội', 'Thanh Xuân', 'Chị Lan', '0988000099');

INSERT INTO class_requests (
    id, parent_id, student_id, class_requirement, status, created_by, handled_by, created_at, updated_at,
    source, purpose, province, district, contact_name, contact_phone, assigned_staff_id, assigned_at)
VALUES
(16, NULL, NULL, 'Tư vấn lớp học thử IELTS cho học sinh lớp 10.', 'WORKING', 2, 2,
 NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day', 'CONSULT', 'Tư vấn lớp học thử',
 'Hà Nội', 'Cầu Giấy', 'Anh Nam', '0988000098', 2, NOW() - INTERVAL '1 day'),
(17, NULL, NULL, 'Tư vấn lớp học thử.', 'CANCELLED', 2, 2,
 NOW() - INTERVAL '12 days', NOW() - INTERVAL '8 days', 'CONSULT', 'Tư vấn lớp học thử',
 'Hà Nội', 'Đống Đa', 'Chị Hương', '0988000097', 2, NOW() - INTERVAL '10 days');

UPDATE class_requests SET cancel_reason = 'Khách không liên hệ lại.' WHERE id = 17;

-- Ứng tuyển của gia sư: đủ APPLIED / SELECTED / REJECTED / TERMINATED.
INSERT INTO class_applications (id, class_request_id, tutor_id, message, status, applied_at) VALUES
(1,  5,  4,  'Em có chứng chỉ IELTS 8.0 và 5 năm kinh nghiệm luyện thi cho học sinh THPT.', 'SELECTED',   NOW() - INTERVAL '69 days'),
(2,  6,  11, 'Em có kinh nghiệm dạy TOEIC và ngữ pháp cho học sinh THCS.', 'SELECTED',   NOW() - INTERVAL '151 days'),
(3,  7,  7,  'Em chuyên luyện IELTS Writing và Speaking học thuật, có thể bắt đầu ngay.', 'SELECTED',   NOW() - INTERVAL '84 days'),
(4,  8,  8,  'Em có kinh nghiệm dạy giao tiếp cho học sinh lớp 7, lịch cuối tuần phù hợp.', 'SELECTED',   NOW() - INTERVAL '64 days'),
(5,  9,  11, 'Em nhận lớp IELTS Speaking cho học sinh lớp 10, có thể học tối thứ 3 và thứ 6.', 'SELECTED',   NOW() - INTERVAL '15 days'),
(6,  10, 7,  'Em có kinh nghiệm luyện thi vào lớp 10, nắm rõ cấu trúc đề của Hà Nội.', 'SELECTED',   NOW() - INTERVAL '17 days'),
(7,  11, 8,  'Em có thể đến nhà tại Thanh Xuân vào chiều thứ 7 và Chủ nhật.', 'SELECTED',   NOW() - INTERVAL '24 days'),
(8,  12, 9,  'Em nhận luyện TOEIC cho học sinh lớp 11, lịch tối thứ 2 và thứ 5 phù hợp.', 'SELECTED',   NOW() - INTERVAL '44 days'),
(9,  13, 8,  'Em có thể dạy IELTS cơ bản cho học sinh lớp 9.', 'TERMINATED', NOW() - INTERVAL '37 days'),
(10, 3,  4,  'Em nhận lớp IELTS Speaking và Writing, lịch tối thứ 3 và thứ 6 phù hợp.', 'APPLIED',   NOW() - INTERVAL '3 days'),
(11, 3,  7,  'Em có kinh nghiệm luyện IELTS 6.0, có thể bắt đầu trong tuần.', 'APPLIED',   NOW() - INTERVAL '3 days'),
(12, 3,  8,  NULL, 'REJECTED', NOW() - INTERVAL '2 days'),
(13, 14, 9,  'Em nhận lớp giao tiếp cho học sinh lớp 8.', 'REJECTED', NOW() - INTERVAL '48 days'),
(14, 7,  6,  'Em đã dạy nhiều lớp IELTS Writing, xin được ứng tuyển.', 'REJECTED', NOW() - INTERVAL '83 days'),
(15, 5,  11, 'Em có kinh nghiệm dạy IELTS cơ bản.', 'REJECTED', NOW() - INTERVAL '68 days'),
(16, 8,  11, 'Em có thể dạy giao tiếp cuối tuần.', 'REJECTED', NOW() - INTERVAL '63 days'),
(17, 6,  4,  'Em có kinh nghiệm luyện TOEIC.', 'REJECTED', NOW() - INTERVAL '150 days');

-- Lịch sử gán/chuyển đơn cho nhân viên hỗ trợ.
INSERT INTO class_request_events (class_request_id, actor_id, target_staff_id, action, created_at) VALUES
(1,  NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '20 hours'),
(1,  2,    NULL, 'RELEASE',     NOW() - INTERVAL '18 hours'),
(2,  NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '2 days'),
(2,  2,    2,    'START',       NOW() - INTERVAL '2 days'),
(3,  NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '4 days'),
(3,  2,    2,    'START',       NOW() - INTERVAL '4 days'),
(4,  NULL, 18,   'AUTO_ASSIGN', NOW() - INTERVAL '8 days'),
(4,  18,   18,   'START',       NOW() - INTERVAL '8 days'),
(5,  NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '64 days'),
(5,  2,    2,    'START',       NOW() - INTERVAL '64 days'),
(6,  NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '145 days'),
(6,  2,    2,    'START',       NOW() - INTERVAL '145 days'),
(7,  NULL, 18,   'AUTO_ASSIGN', NOW() - INTERVAL '76 days'),
(7,  18,   18,   'START',       NOW() - INTERVAL '76 days'),
(7,  1,    2,    'TRANSFER',    NOW() - INTERVAL '75 days'),
(8,  NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '60 days'),
(8,  2,    2,    'START',       NOW() - INTERVAL '60 days'),
(9,  NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '14 days'),
(9,  2,    2,    'START',       NOW() - INTERVAL '14 days'),
(10, NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '14 days'),
(10, 2,    2,    'START',       NOW() - INTERVAL '14 days'),
(11, NULL, 18,   'AUTO_ASSIGN', NOW() - INTERVAL '20 days'),
(11, 18,   18,   'START',       NOW() - INTERVAL '20 days'),
(12, NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '38 days'),
(12, 2,    2,    'START',       NOW() - INTERVAL '38 days'),
(13, NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '33 days'),
(13, 2,    2,    'START',       NOW() - INTERVAL '33 days'),
(14, NULL, 2,    'AUTO_ASSIGN', NOW() - INTERVAL '45 days'),
(14, 2,    2,    'START',       NOW() - INTERVAL '45 days'),
(16, 2,    2,    'CLAIM',       NOW() - INTERVAL '1 day'),
(16, 2,    2,    'START',       NOW() - INTERVAL '1 day'),
(17, 2,    2,    'CLAIM',       NOW() - INTERVAL '10 days');

-- =====================================================================
-- 5. Phòng chat phụ huynh - gia sư (DIRECT + APPLICATION)
-- rocket_room_id tạm có tiền tố "seed-pending-room-" và được module
-- provisioning Rocket.Chat cập nhật bằng ID phòng thật khi backend khởi động.
-- =====================================================================
INSERT INTO chat_rooms (
    id, room_type, parent_id, tutor_id, class_application_id, rocket_room_id, status,
    last_message_at, created_at, updated_at, assigned_staff_id, assigned_at, assigned_by,
    disabled_at, disabled_by, disabled_reason, parent_hidden_at)
SELECT v.id, v.room_type, v.parent_id, v.tutor_id, v.class_application_id,
       'seed-pending-room-' || v.id, v.status, NULL,
       NOW() - (v.created_age * INTERVAL '1 day'), NOW(),
       v.assigned_staff_id,
       CASE WHEN v.assigned_age IS NULL THEN NULL ELSE NOW() - (v.assigned_age * INTERVAL '1 day') END,
       v.assigned_by,
       CASE WHEN v.disabled_age IS NULL THEN NULL ELSE NOW() - (v.disabled_age * INTERVAL '1 day') END,
       v.disabled_by, v.disabled_reason,
       CASE WHEN v.parent_hidden_age IS NULL THEN NULL ELSE NOW() - (v.parent_hidden_age * INTERVAL '1 day') END
FROM (VALUES
    (1,  'DIRECT', 1,  4,  NULL, 'ACTIVE', 75,  2,  74,  1,    NULL, NULL, NULL, NULL, NULL),
    (2,  'DIRECT', 2,  11, NULL, 'ACTIVE', 40,  2,  39,  1,    NULL, NULL, NULL, NULL, NULL),
    (3,  'DIRECT', 5,  4,  NULL, 'ACTIVE', 20,  18, 19,  1,    NULL, NULL, NULL, NULL, NULL),
    (4,  'DIRECT', 5,  8,  NULL, 'ACTIVE', 20,  2,  19,  1,    NULL, NULL, NULL, NULL, NULL),
    (5,  'DIRECT', 5,  9,  NULL, 'ACTIVE', 40,  2,  39,  1,    NULL, NULL, NULL, NULL, NULL),
    (6,  'DIRECT', 4,  6,  NULL, 'ACTIVE', 50,  NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
    (7,  'DIRECT', 8,  4,  NULL, 'ACTIVE', 70,  2,  69,  1,    NULL, NULL, NULL, NULL, NULL),
    (8,  'DIRECT', 7,  11, NULL, 'ACTIVE', 30,  2,  29,  1,    NULL, NULL, NULL, NULL, NULL),
    (9,  'DIRECT', 1,  11, NULL, 'ACTIVE', 160, 2,  159, 1,    NULL, NULL, NULL, NULL, NULL),
    (10, 'DIRECT', 1,  7,  NULL, 'ACTIVE', 30,  18, 29,  1,    NULL, NULL, NULL, NULL, NULL),
    (11, 'DIRECT', 3,  4,  NULL, 'ACTIVE', 200, 2,  199, 1,    NULL, NULL, NULL, NULL, NULL),
    (12, 'DIRECT', 2,  7,  NULL, 'ACTIVE', 20,  2,  19,  1,    NULL, NULL, NULL, NULL, NULL),
    (13, 'DIRECT', 2,  8,  NULL, 'ACTIVE', 60,  18, 59,  1,    NULL, NULL, NULL, NULL, NULL),
    (14, 'DIRECT', 4,  12, NULL, 'ACTIVE', 55,  2,  54,  1,    NULL, NULL, NULL, NULL, NULL),
    (15, 'DIRECT', 2,  4,  NULL, 'ACTIVE', 5,   18, 4,   1,    NULL, NULL, NULL, NULL, NULL),
    (16, 'DIRECT', 5,  7,  NULL, 'ACTIVE', 10,  2,  9,   1,    NULL, NULL, NULL, NULL, NULL),
    (17, 'DIRECT', 4,  11, NULL, 'ACTIVE', 20,  2,  19,  1,    15,   NULL, NULL, NULL, NULL),
    (18, 'DIRECT', 3,  11, NULL, 'ACTIVE', 40,  18, 39,  1,    NULL, NULL, NULL, NULL, NULL),
    (19, 'DIRECT', 6,  9,  NULL, 'CLOSED', 100, 2,  99,  1,    NULL, 60,   2,    'Phòng trao đổi đã kết thúc, tạm khóa.', NULL),
    (20, 'DIRECT', 7,  4,  NULL, 'ACTIVE', 5,   NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
    (30, 'APPLICATION', 1,  4,  1, 'ACTIVE', 215, 2,  214, 1,    NULL, NULL, NULL, NULL, NULL),
    (31, 'APPLICATION', 2,  11, 2, 'ACTIVE', 153, 2,  152, 1,    NULL, NULL, NULL, NULL, NULL),
    (32, 'APPLICATION', 3,  7,  3, 'ACTIVE', 86,  2,  85,  1,    NULL, NULL, NULL, NULL, NULL),
    (33, 'APPLICATION', 4,  8,  4, 'ACTIVE', 66,  2,  65,  1,    NULL, NULL, NULL, NULL, NULL),
    (34, 'APPLICATION', 5,  11, 5, 'ACTIVE', 17,  2,  16,  1,    NULL, NULL, NULL, NULL, NULL),
    (35, 'APPLICATION', 6,  7,  6, 'ACTIVE', 19,  2,  18,  1,    NULL, NULL, NULL, NULL, NULL),
    (36, 'APPLICATION', 7,  8,  7, 'ACTIVE', 26,  18, 25,  1,    NULL, NULL, NULL, NULL, NULL),
    (37, 'APPLICATION', 8,  9,  8, 'ACTIVE', 46,  2,  45,  1,    NULL, NULL, NULL, NULL, NULL),
    (38, 'APPLICATION', 6,  8,  9, 'ACTIVE', 40,  2,  39,  1,    NULL, NULL, NULL, NULL, NULL),
    (39, 'APPLICATION', 5,  4,  10,'ACTIVE', 5,   2,  4,   2,    NULL, NULL, NULL, NULL, NULL),
    (40, 'APPLICATION', 5,  7,  11,'ACTIVE', 5,   2,  4,   2,    NULL, NULL, NULL, NULL, NULL)
) AS v(id, room_type, parent_id, tutor_id, class_application_id, status, created_age,
       assigned_staff_id, assigned_age, assigned_by, parent_hidden_age,
       disabled_age, disabled_by, disabled_reason, _unused);

-- Lịch sử phân công nhân viên phụ trách phòng.
INSERT INTO chat_room_assignments (room_id, staff_id, assigned_by, action, reason, created_at) VALUES
(1,  2,  1, 'ASSIGNED',   'Tự động chia việc theo hàng đợi.', NOW() - INTERVAL '74 days'),
(2,  2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '39 days'),
(3,  18, 1, 'ASSIGNED',   NULL, NOW() - INTERVAL '19 days'),
(4,  2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '19 days'),
(5,  2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '39 days'),
(6,  2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '49 days'),
(6,  2,  1, 'RELEASED',   'Phòng đã đóng theo yêu cầu của trung tâm.', NOW() - INTERVAL '41 days'),
(7,  2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '69 days'),
(8,  2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '29 days'),
(9,  2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '159 days'),
(10, 18, 1, 'ASSIGNED',   NULL, NOW() - INTERVAL '29 days'),
(11, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '199 days'),
(12, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '19 days'),
(13, 18, 1, 'ASSIGNED',   NULL, NOW() - INTERVAL '59 days'),
(14, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '54 days'),
(15, 18, 1, 'ASSIGNED',   NULL, NOW() - INTERVAL '4 days'),
(16, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '9 days'),
(17, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '19 days'),
(18, 18, 1, 'ASSIGNED',   NULL, NOW() - INTERVAL '39 days'),
(19, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '99 days'),
(30, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '214 days'),
(31, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '152 days'),
(32, 18, 1, 'ASSIGNED',   NULL, NOW() - INTERVAL '85 days'),
(32, 1,  1, 'REASSIGNED', 'Chuyển phòng sang nhân viên phụ trách đơn hiện tại.', NOW() - INTERVAL '75 days'),
(33, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '65 days'),
(34, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '16 days'),
(35, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '18 days'),
(36, 18, 1, 'ASSIGNED',   NULL, NOW() - INTERVAL '25 days'),
(37, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '45 days'),
(38, 2,  1, 'ASSIGNED',   NULL, NOW() - INTERVAL '39 days'),
(39, 2,  2, 'ASSIGNED',   'Nhân viên tự nhận xử lý đơn.', NOW() - INTERVAL '4 days'),
(40, 2,  2, 'ASSIGNED',   'Nhân viên tự nhận xử lý đơn.', NOW() - INTERVAL '4 days');

-- =====================================================================
-- 6. Chính sách phí và nội dung điều khoản hợp đồng hiện hành
-- =====================================================================
INSERT INTO platform_fee_policies (id, class_type, fee_percentage, effective_from, active, created_by, created_at) VALUES
(1, 'SHORT_TERM', 20.00, TIMESTAMPTZ '2023-01-01 00:00:00+07', false, 1, TIMESTAMPTZ '2023-01-01 00:00:00+07'),
(2, 'REGULAR',    30.00, TIMESTAMPTZ '2023-01-01 00:00:00+07', false, 1, TIMESTAMPTZ '2023-01-01 00:00:00+07'),
(3, 'SHORT_TERM', 25.00, TIMESTAMPTZ '2024-01-01 00:00:00+07', true,  1, TIMESTAMPTZ '2024-01-01 00:00:00+07'),
(4, 'REGULAR',    35.00, TIMESTAMPTZ '2024-01-01 00:00:00+07', true,  1, TIMESTAMPTZ '2024-01-01 00:00:00+07');

INSERT INTO contract_policy_versions (id, version, content, note, created_by, created_at)
VALUES (1, 1, $pol$
{
  "serviceFeeOnline": "Tháng đầu tiên, trung tâm đứng ra thu học phí; gia sư không tự nhận học phí từ phụ huynh trong tháng này.\nDạy xong buổi đầu, gia sư có trách nhiệm báo lại cho trung tâm để trung tâm liên hệ thu học phí 1 tháng.\n!Lưu ý: nếu gia sư không báo lại sau buổi đầu, gia sư chịu toàn bộ rủi ro nếu sau đó phụ huynh không thanh toán.\nKhi dạy đủ số buổi của 1 tháng (số buổi/tuần × 4 tuần), gia sư liên hệ trung tâm để nhận lương, đã trừ **{fee}%** phí dịch vụ.",
  "serviceFeeAtHome": "Phụ huynh thanh toán học phí trực tiếp cho gia sư; gia sư đóng lại **{fee}%** học phí mỗi buổi dạy cho trung tâm làm phí dịch vụ.",
  "trialSession": "Buổi học thử miễn phí nếu học sinh không hiểu bài và không học tiếp. Nếu học sinh đồng ý học tiếp, buổi này vẫn được tính lương như bình thường.",
  "clauses": [
    {
      "titleOnline": "Quyền và nghĩa vụ của trung tâm",
      "titleAtHome": null,
      "bodyOnline": "Kiểm tra hồ sơ, giấy tờ của gia sư trước khi cho nhận lớp; công khai quy định, mức phí; thu, chi đúng số tiền, đúng thời hạn.\nCung cấp chức năng theo dõi lịch học, nhật ký buổi học, tài liệu và bài tập; tiếp nhận, xác minh, trả lời khiếu nại.\nĐược tạm khóa hoặc khóa tài khoản vi phạm hợp đồng, sau khi thông báo lý do cho người vi phạm.",
      "bodyAtHome": null
    },
    {
      "titleOnline": "Quyền và nghĩa vụ của phụ huynh",
      "titleAtHome": null,
      "bodyOnline": "Cung cấp đúng thông tin về con, lịch học, địa điểm; thanh toán đủ, đúng hạn.\nĐược kiểm tra giấy tờ của gia sư; được theo dõi quá trình học của con; được yêu cầu đổi gia sư, hủy lớp, hoàn tiền theo điều khoản chấm dứt và quyết toán bên dưới.",
      "bodyAtHome": null
    },
    {
      "titleOnline": "Quyền và nghĩa vụ của gia sư",
      "titleAtHome": null,
      "bodyOnline": "Dạy đúng lịch, đúng nội dung phù hợp mục tiêu học tập của học sinh; cập nhật nhật ký buổi học, tài liệu, bài tập trên nền tảng.\nChịu trách nhiệm về tính trung thực của bằng cấp, chứng chỉ đã khai; tuân thủ quy định về dạy thêm, học thêm.\nBuổi học đầu tiên: đến đúng giờ, mang đầy đủ căn cước, thẻ sinh viên/giáo viên, bằng cấp, chứng chỉ đã khai để phụ huynh kiểm tra; đánh giá trình độ học sinh và xây dựng kế hoạch dạy.\n!Ngay sau buổi dạy đầu tiên, phải báo trung tâm tình hình học tập và việc phụ huynh có đồng ý học tiếp hay không. Với lớp trực tuyến, gia sư không báo thì tự chịu rủi ro nếu sau đó phụ huynh không thanh toán.\nKhi gặp sự kiện bất khả kháng, phải thông báo và trao đổi với phụ huynh trước, đồng thời báo trung tâm để xác minh.\nKhông có hành vi xâm phạm thân thể, danh dự, nhân phẩm của học sinh.",
      "bodyAtHome": null
    },
    {
      "titleOnline": "Bảo vệ dữ liệu cá nhân và trẻ em",
      "titleAtHome": null,
      "bodyOnline": "Trung tâm chỉ xử lý dữ liệu của các bên và học sinh cho mục đích lập, thực hiện hợp đồng, quản lý lớp, thanh toán, giải quyết khiếu nại.\nPhụ huynh, với tư cách người đại diện theo pháp luật, đồng ý cho xử lý dữ liệu của con trong phạm vi trên; có quyền được biết, xem, chỉnh sửa, rút lại sự đồng ý, yêu cầu xóa theo quy định pháp luật.\nGia sư chỉ dùng thông tin của phụ huynh và học sinh để giảng dạy, không chia sẻ cho người khác kể cả sau khi hợp đồng kết thúc. Phụ huynh chỉ dùng bản sao giấy tờ của gia sư để xác minh, quản lý việc học.",
      "bodyAtHome": null
    },
    {
      "titleOnline": "Chấm dứt hợp đồng",
      "titleAtHome": null,
      "bodyOnline": "Hợp đồng chấm dứt khi: lớp kết thúc theo thời hạn hoặc các bên thỏa thuận; một bên từ chối học tiếp sau buổi dạy thử; một bên đơn phương chấm dứt theo hợp đồng này (phải báo trước các bên còn lại trong thời gian hợp lý).\nTrong tháng đầu: phụ huynh được yêu cầu đổi gia sư hoặc hủy lớp; gia sư được yêu cầu hủy lớp hoặc đổi gia sư khi có lỗi của phụ huynh hoặc gặp bất khả kháng, sau khi trung tâm xác minh.\nTrường hợp đổi gia sư, đổi học phí, số buổi, hình thức: phải lập hợp đồng mới để thay thế.",
      "bodyAtHome": null
    },
    {
      "titleOnline": "Quyết toán khi hủy lớp trong tháng đầu (lớp online)",
      "titleAtHome": "Quyết toán khi hủy lớp trong tháng đầu (lớp tại nhà)",
      "bodyOnline": "Phụ huynh hoặc gia sư yêu cầu hủy (do lỗi của phụ huynh): hoàn phụ huynh **70%** học phí các buổi chưa học; gia sư nhận tiền các buổi đã dạy sau khi trừ phí.\nGia sư gặp bất khả kháng: hoàn phụ huynh **100%** học phí các buổi chưa học; gia sư nhận tiền các buổi đã dạy sau khi trừ phí.\n!Gia sư tự ý bỏ dạy: hoàn phụ huynh 100% học phí đã nộp, khóa tài khoản gia sư.\nKhoản 30% học phí các buổi chưa học không hoàn (trường hợp đầu) do trung tâm giữ lại để bù đắp chi phí kết nối, quản lý lớp; gia sư không được hưởng khoản này.",
      "bodyAtHome": "Phụ huynh hoặc gia sư yêu cầu hủy, hoặc gia sư gặp bất khả kháng: phụ huynh trả gia sư các buổi đã dạy; gia sư nộp phí dịch vụ theo số buổi đã dạy.\n!Gia sư tự ý bỏ dạy: phí đã nộp không hoàn, khóa tài khoản gia sư."
    },
    {
      "titleOnline": "Khiếu nại và giải quyết tranh chấp",
      "titleAtHome": null,
      "bodyOnline": "Khiếu nại được thực hiện qua điện thoại hoặc trực tiếp với trung tâm; các bên ưu tiên thương lượng, hòa giải.\nKhông giải quyết được thì một bên có quyền yêu cầu cơ quan bảo vệ quyền lợi người tiêu dùng hỗ trợ hoặc khởi kiện tại Tòa án có thẩm quyền. Không điều khoản nào của hợp đồng này làm mất hoặc hạn chế quyền khiếu nại, khởi kiện của người tiêu dùng theo pháp luật.",
      "bodyAtHome": null
    },
    {
      "titleOnline": "Trách nhiệm do vi phạm và giao kết điện tử",
      "titleAtHome": null,
      "bodyOnline": "Bên vi phạm gây thiệt hại phải bồi thường thiệt hại thực tế; trung tâm không được miễn trách nhiệm đối với lỗi của chính mình.\nHợp đồng được lập dưới dạng thông điệp dữ liệu, giao kết bằng xác nhận điện tử trên nền tảng (đăng nhập tài khoản, đọc toàn văn và bấm xác nhận) thay cho chữ ký trên giấy. Nền tảng lưu người xác nhận, thời điểm, và nội dung đã xác nhận không được sửa.",
      "bodyAtHome": null
    }
  ]
}
$pol$::jsonb, 'Phiên bản điều khoản hợp đồng hiện hành.', 1, NOW() - INTERVAL '400 days');

-- Hàm dựng snapshot điều khoản hợp đồng theo đúng cách backend render (chỉ dùng trong seed).
CREATE OR REPLACE FUNCTION public.seed_policy_segments(p_body text) RETURNS jsonb
LANGUAGE sql IMMUTABLE AS $$
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'tone', CASE WHEN btrim(line) LIKE '!%' THEN 'warning' ELSE 'normal' END,
               'text', CASE WHEN btrim(line) LIKE '!%' THEN btrim(substr(btrim(line), 2)) ELSE btrim(line) END
           ) ORDER BY ord), '[]'::jsonb)
    FROM (
        SELECT btrim(part) AS line, ord
        FROM unnest(regexp_split_to_array(COALESCE(p_body, ''), E'\n')) WITH ORDINALITY AS t(part, ord)
        WHERE btrim(part) <> ''
    ) s;
$$;

CREATE OR REPLACE FUNCTION public.seed_render_contract_policy(
    p_version integer, p_mode text, p_fee numeric) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
    v_content jsonb;
    v_service text;
    v_terms jsonb;
    v_fee text;
BEGIN
    SELECT content INTO v_content FROM contract_policy_versions WHERE version = p_version;
    IF v_content IS NULL THEN
        RAISE EXCEPTION 'Contract policy version % not found', p_version;
    END IF;
    v_fee := trim_scale(p_fee)::text;
    IF p_mode = 'ONLINE' THEN
        v_service := replace(v_content->>'serviceFeeOnline', '**{fee}%**', '**' || v_fee || '%**');
    ELSE
        v_service := replace(v_content->>'serviceFeeAtHome', '**{fee}%**', '**' || v_fee || '%**');
    END IF;
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'title', CASE WHEN p_mode = 'ONLINE' OR (c->>'titleAtHome') IS NULL
                             THEN c->>'titleOnline' ELSE c->>'titleAtHome' END,
               'segments', public.seed_policy_segments(
                   CASE WHEN p_mode = 'ONLINE' OR (c->>'bodyAtHome') IS NULL
                        THEN c->>'bodyOnline' ELSE c->>'bodyAtHome' END)
           ) ORDER BY ord), '[]'::jsonb)
    INTO v_terms
    FROM jsonb_array_elements(v_content->'clauses') WITH ORDINALITY AS t(c, ord);
    RETURN jsonb_build_object(
        'serviceFee', public.seed_policy_segments(v_service),
        'trialSession', public.seed_policy_segments(v_content->>'trialSession'),
        'standardTerms', v_terms);
END;
$$;

-- =====================================================================
-- 7. Hợp đồng lớp học: 23 hợp đồng đã ACCEPTED (mỗi lớp một hợp đồng)
--    và 5 hợp đồng PENDING/REJECTED/CANCELLED/EXPIRED.
-- =====================================================================
INSERT INTO contracts (
    id, room_id, tutor_id, version, student_id, class_type, fee_percentage, price_per_session,
    trial_date, trial_time_from, trial_time_to, class_mode, note, status, created_at, expires_at,
    learning_address, start_date, created_by, staff_id, tutor_confirmed_at, parent_confirmed_at,
    decided_at, policy_version)
SELECT v.id, v.room_id, v.tutor_id, 1, v.student_id, v.class_type, v.fee, v.price,
       v.trial_date, v.from_time, v.to_time, v.mode, v.note, 'ACCEPTED',
       (v.trial_date - 5)::timestamptz,
       (v.trial_date + 2)::timestamptz,
       v.address, v.trial_date, v.creator, v.staff_id,
       CASE WHEN v.creator = 'TUTOR' THEN (v.trial_date - 5)::timestamptz
            ELSE (v.trial_date - 2)::timestamptz END,
       (v.trial_date - 2)::timestamptz,
       (v.trial_date - 2)::timestamptz,
       1
FROM (VALUES
    (1,  1,  4,  5,  'REGULAR',    35, 250000, date_trunc('week', CURRENT_DATE)::date - 56,       TIME '19:00', TIME '20:30', 'ONLINE',  'Học sinh chăm chỉ, cần tăng phản xạ Speaking.', NULL, 'TUTOR', NULL),
    (2,  2,  11, 23, 'REGULAR',    35, 300000, date_trunc('week', CURRENT_DATE)::date - 35 + 1,   TIME '17:30', TIME '19:00', 'AT_HOME', NULL, '45 Cầu Giấy, Quan Hoa, Cầu Giấy, Hà Nội', 'TUTOR', NULL),
    (3,  32, 7,  25, 'REGULAR',    35, 220000, date_trunc('week', CURRENT_DATE)::date - 77,       TIME '20:00', TIME '21:30', 'ONLINE',  'Luyện Writing và Speaking học thuật.', NULL, 'STAFF', 2),
    (4,  33, 8,  27, 'SHORT_TERM', 25, 300000, date_trunc('week', CURRENT_DATE)::date - 63 + 5,   TIME '09:00', TIME '11:00', 'ONLINE',  'Lớp ngắn hạn 3 tháng, học cuối tuần.', NULL, 'STAFF', 2),
    (5,  4,  8,  29, 'REGULAR',    35, 180000, date_trunc('week', CURRENT_DATE)::date - 21 + 1,   TIME '17:00', TIME '18:30', 'AT_HOME', NULL, '27 Nguyễn Trãi, Thanh Xuân, Hà Nội', 'TUTOR', NULL),
    (6,  5,  9,  30, 'SHORT_TERM', 25, 150000, date_trunc('week', CURRENT_DATE)::date - 35,       TIME '19:30', TIME '21:00', 'AT_HOME', NULL, '27 Nguyễn Trãi, Thanh Xuân, Hà Nội', 'TUTOR', NULL),
    (7,  30, 4,  5,  'SHORT_TERM', 25, 240000, date_trunc('week', CURRENT_DATE)::date - 203,      TIME '18:00', TIME '19:30', 'ONLINE',  'Khóa ngắn hạn luyện nền trước khi vào IELTS.', NULL, 'STAFF', 2),
    (8,  31, 11, 23, 'SHORT_TERM', 25, 230000, date_trunc('week', CURRENT_DATE)::date - 147 + 1,  TIME '18:30', TIME '20:00', 'ONLINE',  NULL, NULL, 'STAFF', 2),
    (9,  38, 8,  32, 'REGULAR',    35, 210000, date_trunc('week', CURRENT_DATE)::date - 35 + 5,   TIME '15:00', TIME '16:30', 'ONLINE',  NULL, NULL, 'STAFF', 2),
    (10, 6,  6,  27, 'REGULAR',    35, 200000, date_trunc('week', CURRENT_DATE)::date - 49,       TIME '18:00', TIME '19:30', 'AT_HOME', NULL, '88 Trần Duy Hưng, Trung Hòa, Cầu Giấy, Hà Nội', 'TUTOR', NULL),
    (11, 3,  4,  29, 'REGULAR',    35, 200000, date_trunc('week', CURRENT_DATE)::date + 8,        TIME '19:00', TIME '20:30', 'ONLINE',  'Buổi học thử dự kiến tuần sau.', NULL, 'TUTOR', NULL),
    (12, 34, 11, 30, 'REGULAR',    35, 260000, date_trunc('week', CURRENT_DATE)::date - 7 + 1,    TIME '19:00', TIME '20:30', 'ONLINE',  'Chờ phụ huynh đóng học phí tháng đầu.', NULL, 'STAFF', 2),
    (13, 35, 7,  32, 'REGULAR',    35, 210000, date_trunc('week', CURRENT_DATE)::date - 14,       TIME '19:00', TIME '20:30', 'ONLINE',  'Báo cáo dạy thử chưa thành công, chờ xử lý.', NULL, 'STAFF', 2),
    (14, 36, 8,  34, 'REGULAR',    35, 190000, date_trunc('week', CURRENT_DATE)::date - 21 + 5,   TIME '15:00', TIME '16:30', 'AT_HOME', 'Học sinh cần luyện nghe nói.', '56 Lê Văn Lương, Thanh Xuân, Hà Nội', 'STAFF', 18),
    (15, 37, 9,  36, 'REGULAR',    35, 250000, date_trunc('week', CURRENT_DATE)::date - 42,       TIME '19:30', TIME '21:00', 'ONLINE',  'Lớp đã hủy theo khiếu nại trong tháng đầu.', NULL, 'STAFF', 2),
    (16, 7,  4,  36, 'REGULAR',    35, 300000, date_trunc('week', CURRENT_DATE)::date - 70,       TIME '20:00', TIME '21:30', 'ONLINE',  'Lớp hủy do phụ huynh chưa thanh toán học phí.', NULL, 'TUTOR', NULL),
    (17, 8,  11, 34, 'REGULAR',    35, 260000, date_trunc('week', CURRENT_DATE)::date - 28,       TIME '18:30', TIME '20:00', 'ONLINE',  NULL, NULL, 'TUTOR', NULL),
    (18, 9,  11, 5,  'SHORT_TERM', 25, 200000, date_trunc('week', CURRENT_DATE)::date - 147 + 1,  TIME '17:30', TIME '19:00', 'AT_HOME', 'Khóa ngắn hạn luyện nền.', '123 Nguyễn Trãi, Thanh Xuân, Hà Nội', 'TUTOR', NULL),
    (19, 10, 7,  5,  'REGULAR',    35, 230000, date_trunc('week', CURRENT_DATE)::date - 14 + 1,   TIME '19:30', TIME '21:00', 'ONLINE',  'Báo cáo dạy thử thành công bị trả lại để học tiếp.', NULL, 'TUTOR', NULL),
    (20, 11, 4,  25, 'SHORT_TERM', 25, 280000, date_trunc('week', CURRENT_DATE)::date - 189,      TIME '18:00', TIME '19:30', 'ONLINE',  NULL, NULL, 'TUTOR', NULL),
    (21, 12, 7,  23, 'REGULAR',    35, 230000, date_trunc('week', CURRENT_DATE)::date - 7 + 1,    TIME '18:00', TIME '19:30', 'ONLINE',  'Gia sư báo không thể tiếp tục, lớp hủy trước khi thanh toán.', NULL, 'TUTOR', NULL),
    (22, 13, 8,  23, 'REGULAR',    35, 200000, date_trunc('week', CURRENT_DATE)::date - 57,       TIME '19:00', TIME '20:30', 'AT_HOME', NULL, '45 Cầu Giấy, Quan Hoa, Cầu Giấy, Hà Nội', 'TUTOR', NULL),
    (23, 14, 12, 27, 'REGULAR',    35, 250000, date_trunc('week', CURRENT_DATE)::date - 52 + 1,   TIME '19:00', TIME '20:30', 'ONLINE',  NULL, NULL, 'TUTOR', NULL)
) AS v(id, room_id, tutor_id, student_id, class_type, fee, price, trial_date, from_time, to_time,
       mode, note, address, creator, staff_id);

-- Hợp đồng chưa chốt/đã bị từ chối/đã hủy/hết hạn.
INSERT INTO contracts (
    id, room_id, tutor_id, version, student_id, student_name, student_grade, student_learning_goal,
    class_type, fee_percentage, price_per_session, trial_date, trial_time_from, trial_time_to,
    class_mode, note, status, rejection_reason, decided_at, created_at, expires_at, learning_address,
    start_date, created_by, staff_id, tutor_confirmed_at, parent_confirmed_at, policy_version)
VALUES
(24, 15, 4,  1, NULL, 'Nguyễn Minh Khôi', 'Lớp 8', 'Luyện giao tiếp', 'REGULAR', 35, 260000,
 CURRENT_DATE + 4, TIME '18:00', TIME '19:30', 'ONLINE', 'Đề xuất học thử do gia sư gửi.', 'PENDING', NULL,
 NULL, NOW() - INTERVAL '1 day', NOW() + INTERVAL '6 days', NULL, CURRENT_DATE + 4, 'TUTOR', NULL,
 NOW() - INTERVAL '1 day', NULL, 1),
(25, 16, 7,  1, 30, NULL, NULL, NULL, 'REGULAR', 35, 240000,
 CURRENT_DATE + 5, TIME '09:00', TIME '11:00', 'AT_HOME', 'Phụ huynh muốn học cuối tuần.', 'REJECTED',
 'Lịch học cuối tuần không phù hợp với gia đình.', NOW() - INTERVAL '2 days', NOW() - INTERVAL '3 days',
 NOW() + INTERVAL '4 days', '27 Nguyễn Trãi, Thanh Xuân, Hà Nội', CURRENT_DATE + 5, 'TUTOR', NULL,
 NOW() - INTERVAL '3 days', NULL, 1),
(26, 17, 11, 1, 27, NULL, NULL, NULL, 'REGULAR', 35, 220000,
 CURRENT_DATE - 7, TIME '19:00', TIME '20:30', 'ONLINE', 'Gia sư xin rút đề xuất.', 'CANCELLED',
 'Gia sư bận lịch đột xuất, xin rút đề xuất.', NOW() - INTERVAL '10 days', NOW() - INTERVAL '12 days',
 NOW() - INTERVAL '5 days', NULL, CURRENT_DATE - 7, 'TUTOR', NULL,
 NOW() - INTERVAL '12 days', NULL, 1),
(27, 18, 11, 1, 25, NULL, NULL, NULL, 'REGULAR', 35, 230000,
 CURRENT_DATE - 21, TIME '17:30', TIME '19:00', 'ONLINE', NULL, 'EXPIRED', NULL,
 NOW() - INTERVAL '28 days', NOW() - INTERVAL '35 days', NOW() - INTERVAL '28 days', NULL,
 CURRENT_DATE - 21, 'TUTOR', NULL, NOW() - INTERVAL '35 days', NULL, 1),
(28, 39, 4,  1, 30, NULL, NULL, NULL, 'REGULAR', 35, 240000,
 CURRENT_DATE + 4, TIME '17:30', TIME '19:00', 'ONLINE', 'Trung tâm đề xuất cho hồ sơ ứng tuyển đang mở.',
 'PENDING', NULL, NULL, NOW() - INTERVAL '2 days', NOW() + INTERVAL '5 days', NULL, CURRENT_DATE + 4,
 'STAFF', 2, NULL, NULL, 1);

UPDATE contracts SET policy_snapshot = public.seed_render_contract_policy(1, class_mode, fee_percentage);

-- Căn lại mốc thời gian của đơn R5 (lớp C7 đã hoàn thành cách đây gần 7 tháng).
UPDATE class_requests
SET created_at = NOW() - INTERVAL '210 days',
    assigned_at = NOW() - INTERVAL '209 days',
    applicant_notified_at = NOW() - INTERVAL '206 days',
    updated_at = NOW() - INTERVAL '205 days'
WHERE id = 5;
UPDATE class_applications SET applied_at = NOW() - INTERVAL '209 days' WHERE id = 1;
UPDATE class_applications SET applied_at = NOW() - INTERVAL '208 days' WHERE id = 15;
UPDATE chat_rooms SET assigned_at = NOW() - INTERVAL '75 days' WHERE id = 32;

INSERT INTO contract_schedule_slots (contract_id, day_of_week, start_time, end_time) VALUES
(1,  1, '19:00', '20:30'), (1,  4, '19:00', '20:30'),
(2,  2, '17:30', '19:00'), (2,  5, '17:30', '19:00'),
(3,  1, '20:00', '21:30'), (3,  3, '20:00', '21:30'),
(4,  6, '09:00', '11:00'), (4,  7, '09:00', '11:00'),
(5,  2, '17:00', '18:30'), (5,  4, '17:00', '18:30'),
(6,  1, '19:30', '21:00'), (6,  3, '19:30', '21:00'), (6,  5, '19:30', '21:00'),
(7,  1, '18:00', '19:30'), (7,  3, '18:00', '19:30'),
(8,  2, '18:30', '20:00'), (8,  4, '18:30', '20:00'),
(9,  6, '15:00', '16:30'), (9,  7, '15:00', '16:30'),
(10, 1, '18:00', '19:30'), (10, 4, '18:00', '19:30'),
(11, 2, '19:00', '20:30'), (11, 4, '19:00', '20:30'),
(12, 2, '19:00', '20:30'), (12, 5, '19:00', '20:30'),
(13, 1, '19:00', '20:30'), (13, 3, '19:00', '20:30'),
(14, 6, '15:00', '16:30'), (14, 7, '15:00', '16:30'),
(15, 1, '19:30', '21:00'), (15, 4, '19:30', '21:00'),
(16, 1, '20:00', '21:30'), (16, 4, '20:00', '21:30'),
(17, 1, '18:30', '20:00'), (17, 3, '18:30', '20:00'),
(18, 2, '17:30', '19:00'), (18, 4, '17:30', '19:00'),
(19, 2, '19:30', '21:00'), (19, 5, '19:30', '21:00'),
(20, 1, '18:00', '19:30'), (20, 3, '18:00', '19:30'),
(21, 2, '18:00', '19:30'), (21, 5, '18:00', '19:30'),
(22, 1, '19:00', '20:30'), (22, 3, '19:00', '20:30'),
(23, 2, '19:00', '20:30'), (23, 4, '19:00', '20:30'),
(24, 1, '18:00', '19:30'), (24, 3, '18:00', '19:30'),
(25, 6, '09:00', '11:00'), (25, 7, '09:00', '11:00'),
(26, 2, '19:00', '20:30'), (26, 4, '19:00', '20:30'),
(27, 1, '17:30', '19:00'), (27, 3, '17:30', '19:00'),
(28, 1, '17:30', '19:00'), (28, 3, '17:30', '19:00');

-- =====================================================================
-- 8. Lớp học: ACTIVE / TRIAL / TRIAL_FAIL / COMPLETED / CANCELLED
-- =====================================================================
INSERT INTO classes (
    id, class_request_id, contract_id, tutor_id, student_id, class_name, status, teaching_mode,
    active_from, price_per_session, tutor_note, created_at, updated_at, trial_date,
    trial_start_time, trial_end_time, class_type, end_date, learning_goal, grade)
SELECT v.id, v.request_id, c.id, c.tutor_id, c.student_id, v.class_name, v.status, c.class_mode,
       CASE WHEN v.has_active THEN c.trial_date + 7 ELSE NULL END,
       c.price_per_session, v.tutor_note, c.decided_at, NOW(), c.trial_date,
       c.trial_time_from, c.trial_time_to, c.class_type,
       CASE WHEN v.has_active AND c.class_type = 'SHORT_TERM' THEN c.trial_date + 7 + 90 ELSE NULL END,
       v.learning_goal, v.grade
FROM (VALUES
    -- Mục tiêu học/khối lớp dưới đây riêng theo từng lớp (classes.learning_goal/grade), khác với hồ sơ
    -- chung của học sinh ở bảng students — nhất là các học sinh có nhiều lớp (5, 23, 27) để minh họa.
    (1,  NULL, 'IELTS 6.5 - Đỗ Anh Khoa',                 'ACTIVE',     true,  'Học sinh chăm chỉ, cần tăng phản xạ Speaking.', 'Luyện Speaking lên IELTS 6.5', 'Lớp 10'),
    (2,  NULL, 'Giao tiếp THCS - Nguyễn Minh Khôi',       'ACTIVE',     true,  'Học sinh nhút, cần khuyến khích khi nói.', 'Tăng phản xạ giao tiếp hàng ngày', 'Lớp 8'),
    (3,  7,    'IELTS Writing & Speaking - Lê Hoàng Nam', 'ACTIVE',     true,  'Tập trung Writing Task 2 và Speaking Part 2.', 'Writing Task 2 và Speaking Part 2', NULL),
    (4,  8,    'Giao tiếp cuối tuần - Trần Gia Bảo',      'ACTIVE',     true,  'Lớp ngắn hạn, học cuối tuần.', 'Giao tiếp cuối tuần, phản xạ nghe nói', 'Lớp 7'),
    (5,  NULL, 'Tiếng Anh THCS - Phạm Minh Anh',          'ACTIVE',     true,  'Củng cố ngữ pháp và phản xạ nghe nói.', 'Củng cố ngữ pháp và phản xạ nghe nói', 'Lớp 8'),
    (6,  NULL, 'Speaking Booster - Phạm Quốc Bảo',        'ACTIVE',     true,  'Lớp ngắn hạn 3 tháng, 3 buổi mỗi tuần.', 'Luyện phản xạ Speaking ngắn hạn', NULL),
    (7,  5,    'Luyện nền IELTS - Đỗ Anh Khoa',           'COMPLETED',  true,  'Đã kết thúc khóa ngắn hạn.', 'Luyện nền ngữ pháp trước khi vào IELTS', NULL),
    (8,  6,    'Luyện nền tiếng Anh - Nguyễn Minh Khôi',  'COMPLETED',  true,  'Đã kết thúc khóa ngắn hạn.', 'Ôn tập ngữ pháp nền tảng', NULL),
    (9,  13,   'Luyện IELTS 5.5 - Trần Hải Đăng',         'CANCELLED',  false, 'Dạy thử không thành công, đơn đang ghép lại.', 'Luyện IELTS 5.5', NULL),
    (10, NULL, 'Giao tiếp THCS - Trần Gia Bảo',           'CANCELLED',  true,  'Lớp hủy theo khiếu nại trong tháng đầu.', 'Tăng cường kỹ năng nói', 'Lớp 7'),
    (11, NULL, 'IELTS 6.0 - Phạm Minh Anh',               'TRIAL',      false, 'Buổi học thử dự kiến diễn ra trong tuần tới.', 'Làm quen định dạng đề IELTS', NULL),
    (12, 9,    'IELTS 6.0 - Phạm Quốc Bảo',               'TRIAL',      false, 'Chờ phụ huynh đóng học phí tháng đầu.', 'Luyện IELTS 6.0 tổng quát', 'Lớp 10'),
    (13, 10,   'Ngữ pháp vào 10 - Trần Hải Đăng',         'TRIAL_FAIL', false, 'Gia sư báo dạy thử chưa thành công.', 'Ôn ngữ pháp thi vào lớp 10', 'Lớp 9'),
    (14, 11,   'Nghe nói THCS - Bùi Khánh Linh',          'TRIAL_FAIL', false, 'Gia sư báo dạy thử chưa thành công.', 'Luyện nghe nói cơ bản', 'Lớp 8'),
    (15, 12,   'TOEIC 700 - Nguyễn Thu Trang',            'CANCELLED',  true,  'Lớp hủy theo khiếu nại, chờ kế toán hoàn tiền.', 'Luyện TOEIC 700', NULL),
    (16, NULL, 'TOEIC 700 - Nguyễn Thu Trang',            'CANCELLED',  true,  'Lớp hủy do phụ huynh chưa thanh toán học phí.', 'Ôn luyện TOEIC Reading & Listening', NULL),
    (17, NULL, 'Tiếng Anh giao tiếp - Bùi Khánh Linh',    'ACTIVE',     true,  'Học sinh tiến bộ nhanh, cần luyện phát âm.', 'Luyện phát âm và giao tiếp', 'Lớp 8'),
    (18, NULL, 'Tiếng Anh THCS - Đỗ Anh Khoa',            'COMPLETED',  true,  'Đã kết thúc khóa ngắn hạn.', 'Củng cố ngữ pháp THCS', 'Lớp 9'),
    (19, NULL, 'IELTS 6.5 - Đỗ Anh Khoa',                 'TRIAL',      false, 'Báo cáo dạy thử thành công bị trả lại để học tiếp.', 'Luyện Speaking & Writing IELTS 6.5', 'Lớp 10'),
    (20, NULL, 'IELTS nền - Lê Hoàng Nam',                'COMPLETED',  true,  'Đã kết thúc khóa ngắn hạn.', 'Xây nền IELTS trước khi vào khóa chính', NULL),
    (21, NULL, 'IELTS 6.0 - Nguyễn Minh Khôi',            'CANCELLED',  false, 'Gia sư xin dừng lớp trước khi thanh toán.', 'Làm quen IELTS cơ bản', 'Lớp 8'),
    (22, NULL, 'Giao tiếp THCS - Nguyễn Minh Khôi',       'CANCELLED',  true,  'Gia sư gặp sự cố bất khả kháng.', 'Luyện phản xạ nghe nói', 'Lớp 8'),
    (23, NULL, 'Tiếng Anh giao tiếp - Trần Gia Bảo',      'CANCELLED',  true,  'Lớp hủy theo khiếu nại, chờ kế toán hoàn tiền.', 'Luyện giao tiếp cơ bản', 'Lớp 7')
) AS v(id, request_id, class_name, status, has_active, tutor_note, learning_goal, grade)
JOIN contracts c ON c.id = v.id;

-- R18 (bổ sung): lớp dạy thử tại nhà (offline) cho gia sư "tutor" (tutor_id = 4).
INSERT INTO chat_rooms (
    id, room_type, parent_id, tutor_id, rocket_room_id, status, created_at, updated_at,
    assigned_staff_id, assigned_at, assigned_by)
VALUES (
    41, 'DIRECT', 9, 4, 'seed-pending-room-41', 'ACTIVE',
    NOW() - INTERVAL '3 days', NOW() - INTERVAL '1 day', 2, NOW() - INTERVAL '2 days', 1);

INSERT INTO chat_room_assignments (room_id, staff_id, assigned_by, action, reason, created_at) VALUES
(41, 2, 1, 'ASSIGNED', NULL, NOW() - INTERVAL '2 days');

INSERT INTO contracts (
    id, room_id, tutor_id, version, student_id, class_type, fee_percentage, price_per_session,
    trial_date, trial_time_from, trial_time_to, class_mode, note, status, created_at, expires_at,
    learning_address, start_date, created_by, staff_id, tutor_confirmed_at, parent_confirmed_at,
    decided_at, policy_version)
VALUES (
    29, 41, 4, 1, 38, 'REGULAR', 35, 220000,
    date_trunc('week', CURRENT_DATE)::date + 7 + 1, TIME '18:00', TIME '19:30', 'AT_HOME',
    'Buổi học thử tại nhà, làm quen tiếng Anh cho học sinh lớp 6.', 'ACCEPTED',
    NOW() - INTERVAL '2 days', NOW() + INTERVAL '5 days',
    '33 Giải Phóng, Hai Bà Trưng, Hà Nội', date_trunc('week', CURRENT_DATE)::date + 7 + 1,
    'TUTOR', NULL, NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', 1);

UPDATE contracts SET policy_snapshot = public.seed_render_contract_policy(1, class_mode, fee_percentage)
WHERE id = 29;

INSERT INTO contract_schedule_slots (contract_id, day_of_week, start_time, end_time) VALUES
(29, 2, '18:00', '19:30'), (29, 4, '18:00', '19:30');

INSERT INTO classes (
    id, class_request_id, contract_id, tutor_id, student_id, class_name, status, teaching_mode,
    active_from, price_per_session, tutor_note, created_at, updated_at, trial_date,
    trial_start_time, trial_end_time, class_type, end_date, learning_goal, grade)
VALUES (
    24, NULL, 29, 4, 38, 'Làm quen tiếng Anh tại nhà - Lê Gia Hân', 'TRIAL', 'AT_HOME',
    NULL, 220000, 'Buổi học thử dự kiến diễn ra tại nhà học sinh.',
    NOW() - INTERVAL '2 days', NOW(), date_trunc('week', CURRENT_DATE)::date + 7 + 1,
    TIME '18:00', TIME '19:30', 'REGULAR', NULL, 'Làm quen tiếng Anh cơ bản', 'Lớp 6');

-- Lịch học cố định sinh từ lịch hợp đồng (giống ContractAcceptService).
INSERT INTO class_schedules (class_id, day_of_week, start_time, end_time, valid_from, valid_to)
SELECT c.id, s.day_of_week, s.start_time, s.end_time, c.trial_date,
       CASE WHEN c.class_type = 'SHORT_TERM' THEN c.end_date ELSE NULL END
FROM classes c
JOIN contract_schedule_slots s ON s.contract_id = c.contract_id;

-- Ngoại lệ lịch học: CANCELLED và RESCHEDULED.
INSERT INTO schedule_exceptions (class_id, schedule_id, exception_date, exception_type, new_date,
                                 new_start_time, new_end_time, reason, created_by, created_at)
SELECT 1, cs.id, date_trunc('week', CURRENT_DATE)::date - 28, 'CANCELLED', NULL, NULL, NULL,
       'Gia sư có việc đột xuất, lớp nghỉ một buổi.', 4, NOW() - INTERVAL '30 days'
FROM class_schedules cs
WHERE cs.class_id = 1 AND cs.day_of_week = 1 AND cs.start_time = TIME '19:00';

INSERT INTO schedule_exceptions (class_id, schedule_id, exception_date, exception_type, new_date,
                                 new_start_time, new_end_time, reason, created_by, created_at)
SELECT 2, cs.id, date_trunc('week', CURRENT_DATE)::date - 7 + 4, 'RESCHEDULED',
       date_trunc('week', CURRENT_DATE)::date - 7 + 5, TIME '18:00', TIME '19:30',
       'Phụ huynh xin đổi buổi học sang sáng thứ Bảy.', 11, NOW() - INTERVAL '9 days'
FROM class_schedules cs
WHERE cs.class_id = 2 AND cs.day_of_week = 5 AND cs.start_time = TIME '17:30';

INSERT INTO schedule_exceptions (class_id, schedule_id, exception_date, exception_type, new_date,
                                 new_start_time, new_end_time, reason, created_by, created_at)
SELECT 3, cs.id, date_trunc('week', CURRENT_DATE)::date - 28, 'RESCHEDULED',
       date_trunc('week', CURRENT_DATE)::date - 27, TIME '18:00', TIME '19:30',
       'Gia sư có lịch họp, đổi buổi học sang tối thứ Ba.', 7, NOW() - INTERVAL '30 days'
FROM class_schedules cs
WHERE cs.class_id = 3 AND cs.day_of_week = 1 AND cs.start_time = TIME '20:00';

INSERT INTO schedule_exceptions (class_id, schedule_id, exception_date, exception_type, new_date,
                                 new_start_time, new_end_time, reason, created_by, created_at)
SELECT 17, cs.id, date_trunc('week', CURRENT_DATE)::date - 7 + 2, 'CANCELLED', NULL, NULL, NULL,
       'Học sinh bận kiểm tra ở trường.', 11, NOW() - INTERVAL '9 days'
FROM class_schedules cs
WHERE cs.class_id = 17 AND cs.day_of_week = 3 AND cs.start_time = TIME '18:30';

-- Nhật ký dạy học (teaching_logs): có bản ghi đủ thông tin, có bản ghi thiếu knowledge/homework.
INSERT INTO teaching_logs (class_id, log_date, start_time, end_time, knowledge, homework, created_at, updated_at)
SELECT v.class_id, CURRENT_DATE - v.age_days, v.start_time, v.end_time, v.knowledge, v.homework,
       NOW() - (v.age_days * INTERVAL '1 day'), NOW() - ((v.age_days - 1) * INTERVAL '1 day')
FROM (VALUES
    (1, 35, TIME '19:00', TIME '20:30', 'Past Simple: cấu trúc và dấu hiệu nhận biết.', 'Viết 8 câu kể về kỳ nghỉ hè.', NULL),
    (1, 28, TIME '19:00', TIME '20:30', 'Luyện đọc đoạn văn chủ đề du lịch, từ vựng về nơi lưu trú.', 'Hoàn thành worksheet Unit 1.', NULL),
    (1, 21, TIME '19:00', TIME '20:30', 'Sửa bài tập về nhà, luyện nghe hội thoại ngắn.', 'Nghe lại audio track 1 và ghi chú 5 từ mới.', NULL),
    (1, 14, TIME '19:00', TIME '20:30', NULL, 'Ôn tập cho bài kiểm tra thử.', NULL),
    (2, 14, TIME '17:30', TIME '19:00', 'Từ vựng chủ đề giới thiệu bản thân.', 'Viết đoạn 5 câu giới thiệu về gia đình.', NULL),
    (2, 7,  TIME '17:30', TIME '19:00', 'Hội thoại chào hỏi, phản xạ ngắn.', 'Ghi âm phần tự giới thiệu 1 phút.', NULL),
    (3, 28, TIME '20:00', TIME '21:30', 'Speaking Part 1: Hometown, cấu trúc câu trả lời.', 'Trả lời 10 câu Part 1 theo mẫu.', NULL),
    (3, 21, TIME '20:00', TIME '21:30', 'Writing Task 2: cấu trúc Opinion Essay.', 'Lập dàn ý cho đề Advantages/Disadvantages.', NULL),
    (3, 14, TIME '20:00', TIME '21:30', 'Chữa bài Writing, từ vựng học thuật.', 'Viết mở bài và kết luận cho đề tuần trước.', NULL),
    (4, 14, TIME '09:00', TIME '11:00', 'Present Perfect: have/has + V3.', 'Làm 10 câu trắc nghiệm Present Perfect.', NULL),
    (4, 7,  TIME '09:00', TIME '11:00', 'Listening: biển báo và thông báo ngắn.', 'Nghe 2 đoạn hội thoại và điền từ còn thiếu.', NULL),
    (5, 5,  TIME '17:00', TIME '18:30', 'Ngữ pháp: thì hiện tại đơn và hiện tại tiếp diễn.', 'Đặt 6 câu hỏi và trả lời về thói quen hằng ngày.', NULL),
    (6, 14, TIME '19:30', TIME '21:00', 'Chủ đề Daily Life, luyện phản xạ hỏi đáp.', 'Chuẩn bị 1 phút nói về buổi sáng của em.', NULL),
    (6, 7,  TIME '19:30', TIME '21:00', 'Phát âm /θ/ và /ð/, luyện hội thoại.', 'Ghi âm 5 câu có chứa âm /θ/.', NULL),
    (7, 160,TIME '18:00', TIME '19:30', 'Tổng hợp các thì cơ bản.', 'Làm đề ôn tập 30 câu.', NULL),
    (7, 150,TIME '18:00', TIME '19:30', 'Từ vựng chủ đề du lịch, mua sắm.', NULL, NULL),
    (8, 110,TIME '18:30', TIME '20:00', 'Ngữ pháp bị động, câu điều kiện.', 'Hoàn thành phiếu bài tập số 2.', NULL),
    (8, 100,TIME '18:30', TIME '20:00', 'TOEIC Listening Part 1, 2.', 'Làm 20 câu luyện nghe TOEIC.', NULL),
    (10, 40,TIME '18:00', TIME '19:30', 'Từ vựng chủ đề trường học.', 'Làm bài tập về nhà chủ đề School.', NULL),
    (10, 36,TIME '18:00', TIME '19:30', 'Ngữ pháp: câu hỏi yes/no.', 'Viết 5 câu hỏi về trường học của em.', NULL),
    (10, 32,TIME '18:00', TIME '19:30', 'Luyện đọc đoạn thông báo ngắn.', 'Đọc lại bài và gạch chân từ mới.', NULL),
    (10, 28,TIME '18:00', TIME '19:30', NULL, NULL, NULL),
    (12, 6, TIME '19:00', TIME '20:30', 'Buổi học thử: kiểm tra Speaking và nghe hiểu.', 'Chuẩn bị giới thiệu bản thân trong 1 phút.', NULL),
    (13, 14,TIME '19:00', TIME '20:30', 'Buổi học thử: ngữ pháp thì hiện tại hoàn thành.', 'Làm 5 câu bài tập về nhà.', NULL),
    (14, 16,TIME '15:00', TIME '16:30', 'Buổi học thử: nghe hội thoại và phản xạ.', 'Ghi chú 5 từ mới trong bài.', NULL),
    (15, 30,TIME '19:30', TIME '21:00', 'TOEIC Listening Part 1.', 'Làm 10 câu nghe.', NULL),
    (15, 23,TIME '19:30', TIME '21:00', 'TOEIC Reading Part 5.', 'Ôn tập các dạng câu hỏi từ vựng.', NULL),
    (15, 16,TIME '19:30', TIME '21:00', 'Chữa bài Reading, luyện quản lý thời gian.', 'Làm 15 câu Reading trong 15 phút.', NULL),
    (15, 9, TIME '19:30', TIME '21:00', 'Ôn tập tổng hợp trước khi kiểm tra.', NULL, NULL),
    (17, 14,TIME '18:30', TIME '20:00', 'Business vocabulary: meetings và deadlines.', 'Viết 5 câu về công việc hằng ngày.', NULL),
    (17, 7, TIME '18:30', TIME '20:00', 'Luyện nghe hội thoại nơi làm việc.', 'Nghe lại và trả lời 3 câu hỏi.', NULL),
    (18, 110,TIME '17:30', TIME '19:00', 'Tiếng Anh THCS: câu so sánh.', 'Làm 10 câu bài tập so sánh.', NULL),
    (18, 100,TIME '17:30', TIME '19:00', 'Từ vựng chủ đề gia đình.', 'Viết đoạn 6 câu về gia đình em.', NULL),
    (19, 13,TIME '19:30', TIME '21:00', 'Conditionals: câu điều kiện loại 1 và 2.', 'Làm 8 câu điều kiện, điền dạng đúng của động từ.', NULL),
    (20, 140,TIME '18:00', TIME '19:30', 'IELTS nền: từ loại và cấu trúc câu.', 'Làm phiếu bài tập số 1.', NULL),
    (20, 125,TIME '18:00', TIME '19:30', 'Đọc hiểu đoạn văn ngắn.', 'Tóm tắt đoạn văn 80 từ.', NULL),
    (20, 110,TIME '18:00', TIME '19:30', 'Chữa bài và tổng kết khóa ngắn hạn.', NULL, NULL),
    (22, 40,TIME '19:00', TIME '20:30', 'Ngữ pháp THCS: câu so sánh.', 'Làm 8 câu so sánh.', NULL),
    (22, 36,TIME '19:00', TIME '20:30', 'Từ vựng chủ đề du lịch.', 'Viết 5 câu về chuyến đi.', NULL),
    (22, 32,TIME '19:00', TIME '20:30', 'Luyện đọc và ghi chú.', 'Đọc lại bài và học 10 từ mới.', NULL),
    (22, 24,TIME '19:00', TIME '20:30', NULL, NULL, NULL),
    (23, 40,TIME '19:00', TIME '20:30', 'Giao tiếp: chủ đề sở thích.', 'Chuẩn bị 1 phút nói về sở thích.', NULL),
    (23, 36,TIME '19:00', TIME '20:30', 'Luyện phát âm các âm khó.', NULL, NULL),
    (23, 32,TIME '19:00', TIME '20:30', 'Từ vựng chủ đề công việc.', 'Viết 5 câu về công việc mơ ước.', NULL),
    (23, 28,TIME '19:00', TIME '20:30', 'Luyện phản xạ theo cặp.', 'Ghi âm đoạn hội thoại 2 phút.', NULL)
) AS v(class_id, age_days, start_time, end_time, knowledge, homework, _unused);

-- =====================================================================
-- 9. Bài giảng, tài liệu, kỹ năng lớp học
-- =====================================================================
INSERT INTO lessons (id, class_id, title, status, created_at, updated_at)
SELECT v.id, v.class_id, v.title, v.status,
       NOW() - (v.created_age * INTERVAL '1 day'), NOW() - (v.updated_age * INTERVAL '1 day')
FROM (VALUES
    (1,  1,  'Unit 1 – Past Simple và kể chuyện quá khứ', 'PUBLISHED', 50, 45),
    (2,  1,  'Unit 2 – Travel & Holidays',                 'PUBLISHED', 40, 30),
    (3,  1,  'Unit 3 – Reported Speech',                   'HIDDEN',    15, 10),
    (4,  2,  'Lesson 1 – Greetings & Introductions',       'PUBLISHED', 35, 30),
    (5,  2,  'Lesson 2 – My Daily Routine',                'PUBLISHED', 25, 20),
    (6,  3,  'IELTS Speaking Part 1 – Hometown',           'PUBLISHED', 80, 70),
    (7,  3,  'IELTS Writing Task 2 – Opinion Essay',       'PUBLISHED', 60, 50),
    (8,  4,  'Present Perfect – Trải nghiệm và kết quả',   'PUBLISHED', 55, 50),
    (9,  4,  'Listening Practice – Announcements',         'HIDDEN',    30, 25),
    (10, 7,  'Ôn tập 1 – Grammar Foundation',              'PUBLISHED', 200, 190),
    (11, 7,  'Ôn tập 2 – Everyday Vocabulary',             'PUBLISHED', 180, 170),
    (12, 12, 'Buổi học thử – IELTS Speaking',              'PUBLISHED', 8, 6),
    (13, 17, 'Business Email Writing',                     'PUBLISHED', 30, 25),
    (14, 17, 'Meeting Vocabulary',                         'PUBLISHED', 20, 15),
    (15, 18, 'Grammar for Daily Life',                     'PUBLISHED', 150, 140),
    (16, 19, 'Conditionals Review',                        'PUBLISHED', 18, 14),
    (17, 5,  'Everyday English',                           'PUBLISHED', 18, 14),
    (18, 6,  'Speaking Booster – Short Term',              'PUBLISHED', 40, 35),
    (19, 2,  'Lesson 3 – Family & Friends',                'HIDDEN',    20, 15),
    (20, 3,  'IELTS Listening – Section 1',                'PUBLISHED', 25, 20)
) AS v(id, class_id, title, status, created_age, updated_age);

INSERT INTO lesson_materials (id, lesson_id, uploaded_by, file_name, file_url, file_type, file_size, created_at) VALUES
(1,  1,  4,  'past-simple-worksheet.pdf',       'lesson-materials/1/seed-past-simple-worksheet.pdf',       'PDF',   245760, NOW() - INTERVAL '49 days'),
(2,  1,  4,  'Timeline_Past_Simple.png',        'lesson-materials/1/seed-timeline-past-simple.png',        'IMAGE',  51200, NOW() - INTERVAL '49 days'),
(3,  1,  4,  'Listening track 1.mp3',           'lesson-materials/1/seed-listening-track-1.mp3',           'AUDIO',1048576, NOW() - INTERVAL '49 days'),
(4,  2,  4,  'travel-vocabulary.docx',           'lesson-materials/2/seed-travel-vocabulary.docx',          'DOCX',   87040, NOW() - INTERVAL '39 days'),
(5,  2,  4,  'Unit 2 slides.pdf',                'lesson-materials/2/seed-unit-2-slides.pdf',               'PDF',   524288, NOW() - INTERVAL '39 days'),
(6,  4,  11, 'greetings-audio.mp3',              'lesson-materials/4/seed-greetings-audio.mp3',             'AUDIO',   NULL, NOW() - INTERVAL '34 days'),
(7,  4,  11, 'introductions-worksheet.pdf',      'lesson-materials/4/seed-introductions-worksheet.pdf',     'PDF',   189000, NOW() - INTERVAL '34 days'),
(8,  6,  7,  'ielts-speaking-part1.pdf',         'lesson-materials/6/seed-ielts-speaking-part1.pdf',        'PDF',   350000, NOW() - INTERVAL '79 days'),
(9,  6,  7,  'hometown-sample-answers.docx',     'lesson-materials/6/seed-hometown-sample-answers.docx',    'DOCX',   45000, NOW() - INTERVAL '79 days'),
(10, 8,  8,  'present-perfect-explained.pdf',    'lesson-materials/8/seed-present-perfect-explained.pdf',   'PDF',   280000, NOW() - INTERVAL '54 days'),
(11, 12, 11, 'trial-lesson-plan.pdf',            'lesson-materials/12/seed-trial-lesson-plan.pdf',          'PDF',   150000, NOW() - INTERVAL '8 days'),
(12, 13, 11, 'business-email-template.docx',     'lesson-materials/13/seed-business-email-template.docx',   'DOCX',   65000, NOW() - INTERVAL '29 days'),
(13, 16, 7,  'conditionals-infographic.png',     'lesson-materials/16/seed-conditionals-infographic.png',   'IMAGE', 320000, NOW() - INTERVAL '17 days'),
(14, 18, 9,  'speaking-booster.pdf',             'lesson-materials/18/seed-speaking-booster.pdf',           'PDF',   210000, NOW() - INTERVAL '39 days'),
(15, 3,  4,  'Đề cương ôn tập – Reported Speech.docx', 'lesson-materials/3/seed-reported-speech-review.docx', 'DOCX', NULL, NOW() - INTERVAL '14 days');

INSERT INTO class_skills (id, class_id, name, description, status, created_by, created_at, updated_at) VALUES
(1,  1,  'Past Simple',                 'Sử dụng thì quá khứ đơn trong câu kể và câu hỏi.', 'ACTIVE',   4,  NOW() - INTERVAL '52 days', NOW() - INTERVAL '45 days'),
(2,  1,  'Travel Vocabulary',           'Từ vựng về chuyến đi, phương tiện và nơi lưu trú.', 'ACTIVE', 4,  NOW() - INTERVAL '42 days', NOW() - INTERVAL '30 days'),
(3,  1,  'Reported Speech',             'Chuyển lời nói trực tiếp sang gián tiếp.', 'ARCHIVED', 4, NOW() - INTERVAL '16 days', NOW() - INTERVAL '10 days'),
(4,  2,  'Daily Conversation',          'Chào hỏi, giới thiệu bản thân và sinh hoạt hằng ngày.', 'ACTIVE', 11, NOW() - INTERVAL '36 days', NOW() - INTERVAL '30 days'),
(5,  3,  'IELTS Speaking Part 1',       'Trả lời câu hỏi Part 1 tự nhiên, có mở rộng.', 'ACTIVE', 7,  NOW() - INTERVAL '82 days', NOW() - INTERVAL '70 days'),
(6,  3,  'IELTS Writing Task 2',        'Lập luận và bố cục bài Opinion Essay.', 'ACTIVE', 7,  NOW() - INTERVAL '62 days', NOW() - INTERVAL '50 days'),
(7,  4,  'Present Perfect',             'Diễn tả trải nghiệm và kết quả ở hiện tại.', 'ACTIVE', 8,  NOW() - INTERVAL '57 days', NOW() - INTERVAL '50 days'),
(8,  4,  'Listening – Announcements',   'Nghe thông báo ngắn và điền thông tin.', 'ACTIVE', 8,  NOW() - INTERVAL '32 days', NOW() - INTERVAL '20 days'),
(9,  17, 'Business Vocabulary',         'Từ vựng email, cuộc họp và hạn chót công việc.', 'ACTIVE', 11, NOW() - INTERVAL '31 days', NOW() - INTERVAL '25 days'),
(10, 19, 'Conditionals',                'Câu điều kiện loại 1 và loại 2.', 'ACTIVE', 7,  NOW() - INTERVAL '19 days', NOW() - INTERVAL '14 days'),
(11, 12, 'IELTS Speaking',              'Đánh giá phản xạ nói ở mức cơ bản.', 'ACTIVE', 11, NOW() - INTERVAL '9 days', NOW() - INTERVAL '6 days'),
(12, 6,  'Speaking – Short Term',       'Phản xạ hỏi đáp chủ đề đời sống trong 3 tháng.', 'ACTIVE', 9, NOW() - INTERVAL '41 days', NOW() - INTERVAL '35 days'),
(13, 7,  'Grammar Foundation',          'Các thì cơ bản và cấu trúc câu.', 'ACTIVE', 4,  NOW() - INTERVAL '201 days', NOW() - INTERVAL '190 days'),
(14, 7,  'Everyday Vocabulary',         'Từ vựng thông dụng trong đời sống.', 'ACTIVE', 4,  NOW() - INTERVAL '181 days', NOW() - INTERVAL '170 days');

-- =====================================================================
-- 10. Quiz, câu hỏi, lượt làm bài và câu trả lời
-- =====================================================================
INSERT INTO quizzes (id, lesson_id, title, status, source, total_questions, created_at, updated_at, deadline, tutor_note)
SELECT v.id, v.lesson_id, v.title, v.status, v.source, v.total_questions,
       NOW() - (v.created_age * INTERVAL '1 day'), NOW() - (v.updated_age * INTERVAL '1 day'),
       CASE WHEN v.deadline_in_days IS NULL THEN NULL
            ELSE NOW() + (v.deadline_in_days * INTERVAL '1 day') END,
       v.tutor_note
FROM (VALUES
    (1, 1,  'Quiz 1 – Past Simple & Travel',            'ASSIGNED', 'IMPORTED', 4, 30,  5,  7,    'Hoàn thành trước buổi học tuần sau.'),
    (2, 3,  'Quiz nháp – Reported Speech',              'DRAFT',    'AI_DIRECT',2, 3,   3,  NULL, 'Bản nháp do AI đề xuất, cần rà soát.'),
    (3, 6,  'IELTS Speaking & Writing Practice',        'ASSIGNED', 'AI_DIRECT',3, 20,  8,  10,   NULL),
    (4, 8,  'Present Perfect & Listening',              'ASSIGNED', 'IMPORTED', 2, 12,  6,  NULL, 'Làm trong giờ học.'),
    (5, 10, 'Ôn tập nền – Grammar & Vocabulary',        'ASSIGNED', 'IMPORTED', 2, 172, 165,-160, NULL),
    (6, 4,  'Greetings & Routines',                     'ASSIGNED', 'IMPORTED', 2, 12,  6,  5,    'Làm sau buổi học.'),
    (7, 12, 'Trial IELTS Speaking',                     'DRAFT',    'AI_DIRECT',2, 5,   5,  NULL, 'Dùng để kiểm tra trình độ sau buổi học thử.'),
    (8, 13, 'Business Vocabulary Check',                'ASSIGNED', 'IMPORTED', 2, 10,  4,  3,    NULL),
    (9, 16, 'Conditionals Practice',                    'ASSIGNED', 'AI_DIRECT',2, 10,  5,  4,    'Ôn lại trước buổi học tiếp theo.')
) AS v(id, lesson_id, title, status, source, total_questions, created_age, updated_age, deadline_in_days, tutor_note);

INSERT INTO quiz_questions (id, quiz_id, question_number, question_text, option_a, option_b, option_c, option_d,
                            correct_answer, explanation, cefr_level, class_skill_id, created_at) VALUES
(1, 1, 1, 'My family ___ a trip to Da Nang last summer.', 'go', 'went', 'goes', 'gone', 'B',
 'Last summer là dấu hiệu của thì quá khứ đơn; dạng quá khứ của go là went.', 'A2', 1, NOW() - INTERVAL '30 days'),
(2, 1, 2, 'We ___ the museum yesterday afternoon.', 'visit', 'visited', 'visiting', 'visits', 'B',
 'Yesterday afternoon chỉ thời gian quá khứ đã kết thúc, dùng visited.', 'A2', 1, NOW() - INTERVAL '30 days'),
(3, 1, 3, 'Which word means a place where tourists stay overnight?', 'Accommodation', 'Destination', 'Luggage', 'Departure', 'A',
 'Accommodation là nơi lưu trú, ví dụ khách sạn hoặc homestay.', 'B1', 2, NOW() - INTERVAL '30 days'),
(4, 1, 4, 'The flight was delayed, so we ___ wait for three hours.', 'have to', 'had to', 'must', 'has to', 'B',
 'Câu kể ở quá khứ nên dùng had to diễn tả nghĩa vụ trong quá khứ.', 'B2', NULL, NOW() - INTERVAL '30 days'),
(5, 2, 1, 'He said that he ___ tired.', 'is', 'was', 'were', 'be', 'B',
 'When reporting past speech, present tense usually shifts to past tense.', 'A2', 3, NOW() - INTERVAL '3 days'),
(6, 2, 2, 'She asked me where I ___.', 'live', 'lived', 'living', 'lives', 'B',
 NULL, 'A2', NULL, NOW() - INTERVAL '3 days'),
(7, 3, 1, 'In IELTS Speaking Part 1, which answer is most appropriate for “Where do you live?”',
 'Yes.', 'I live in a small town near Hanoi, known for its quiet streets.', 'I do not know.', 'No, sorry.', 'B',
 'Câu trả lời cần trực tiếp, có thêm thông tin và tự nhiên.', 'B1', 5, NOW() - INTERVAL '20 days'),
(8, 3, 2, 'Which sentence is the strongest topic sentence for an opinion essay?',
 'I think many people like it.', 'Online learning offers flexibility, but it also requires strong self-discipline.',
 'In conclusion, we can see the result.', 'For example, many students study at night.', 'B',
 'Topic sentence nêu rõ quan điểm và hướng phát triển của đoạn.', 'B2', 6, NOW() - INTERVAL '20 days'),
(9, 3, 3, 'Choose the best linking phrase to add a contrasting point.',
 'Furthermore', 'However', 'Therefore', 'In addition', 'B',
 'However dùng để nối ý tương phản với câu trước.', 'C1', NULL, NOW() - INTERVAL '20 days'),
(10, 4, 1, 'I ___ never been to Hue before.', 'have', 'has', 'had', 'having', 'A',
 'Chủ ngữ I đi với have; cấu trúc have been là hiện tại hoàn thành.', 'A2', 7, NOW() - INTERVAL '12 days'),
(11, 4, 2, 'The announcement says the train ___ at 8:15.', 'leaves', 'leave', 'leaving', 'left', 'A',
 'Thông báo lịch trình dùng hiện tại đơn; chủ ngữ số ít thêm -s.', 'B1', 8, NOW() - INTERVAL '12 days'),
(12, 5, 1, 'Choose the correct sentence.', 'She don''t like coffee.', 'She doesn''t like coffee.', 'She not likes coffee.', 'She isn''t like coffee.', 'B',
 'Chủ ngữ she dùng doesn''t + động từ nguyên mẫu.', 'A1', 13, NOW() - INTERVAL '172 days'),
(13, 5, 2, 'What is the opposite of “expensive”?', 'Cheap', 'Rich', 'Heavy', 'Fast', 'A',
 NULL, 'A2', 14, NOW() - INTERVAL '172 days'),
(14, 6, 1, '___ your name?', 'What is', 'What are', 'How is', 'Who are', 'A',
 'Hỏi tên dùng What is + tên.', 'A1', 4, NOW() - INTERVAL '12 days'),
(15, 6, 2, 'I usually ___ breakfast at 7 a.m.', 'have', 'has', 'having', 'had', 'A',
 'usually đi với hiện tại đơn; chủ ngữ I dùng have.', 'A2', 4, NOW() - INTERVAL '12 days'),
(16, 7, 1, 'Which question is suitable for IELTS Speaking Part 1?', 'Describe a difficult decision you made.', 'Do you prefer tea or coffee?', 'Write an essay about your hometown.', 'Listen to the recording twice.', 'B',
 'Part 1 gồm câu hỏi ngắn về chủ đề quen thuộc.', 'A2', 11, NOW() - INTERVAL '5 days'),
(17, 7, 2, 'Choose the best response to “How often do you exercise?”', 'Yes, I do.', 'Three times a week.', 'I do not know.', 'Yesterday.', 'B',
 'Câu hỏi How often cần trả lời về tần suất.', 'A2', 11, NOW() - INTERVAL '5 days'),
(18, 8, 1, 'Choose the correct word: We need to meet the ___ for this project.', 'deadline', 'departure', 'luggage', 'receipt', 'A',
 NULL, 'B2', 9, NOW() - INTERVAL '10 days'),
(19, 8, 2, 'Which phrase is appropriate in a business email?', 'Hey, what''s up?', 'I look forward to your reply.', 'Gimme the file.', 'Whatever.', 'B',
 NULL, 'B1', 9, NOW() - INTERVAL '10 days'),
(20, 9, 1, 'If I ___ more time, I would learn another language.', 'have', 'had', 'has', 'would have', 'B',
 'Câu điều kiện loại 2 dùng had + would + V.', 'B2', 10, NOW() - INTERVAL '10 days'),
(21, 9, 2, 'Had she ___ the consequences, she would have acted differently.', 'known', 'know', 'knows', 'knowing', 'A',
 'Đảo ngữ câu điều kiện loại 3: Had + S + V3.', 'C2', 10, NOW() - INTERVAL '10 days');

INSERT INTO quiz_attempts (id, quiz_id, student_id, started_at, completed_at, status, correct_count,
                           total_questions, elo_change) VALUES
(1, 5, 5,  NOW() - INTERVAL '160 days', NOW() - INTERVAL '160 days' + INTERVAL '5 minutes', 'COMPLETED', 2, 2, 16),
(2, 1, 5,  NOW() - INTERVAL '10 days',  NOW() - INTERVAL '10 days'  + INTERVAL '8 minutes', 'COMPLETED', 3, 4, 12),
(3, 3, 25, NOW() - INTERVAL '20 days',  NOW() - INTERVAL '20 days'  + INTERVAL '6 minutes', 'COMPLETED', 2, 3, 4),
(4, 4, 27, NOW() - INTERVAL '1 day',    NULL,                                               'ACTIVE',    1, 2, 8),
(5, 6, 23, NOW() - INTERVAL '6 days',   NOW() - INTERVAL '6 days'   + INTERVAL '4 minutes', 'COMPLETED', 2, 2, 16);

INSERT INTO quiz_answers (id, question_id, student_id, selected_answer, is_correct, elo_before, elo_after,
                          elo_change, next_review, review_count, easiness_factor, answered_at, last_reviewed_at,
                          last_rating, review_interval_seconds, attempt_id) VALUES
(1,  12, 5,  'B', true,  1152, 1160,  8, NOW() + INTERVAL '5 days',  2, 2.50, NOW() - INTERVAL '160 days', NOW() - INTERVAL '2 days', 'GOOD', 604800, 1),
(2,  13, 5,  'A', true,  1160, 1168,  8, NOW() + INTERVAL '10 days', 3, 2.50, NOW() - INTERVAL '160 days', NOW() - INTERVAL '1 day',  'EASY', 864000, 1),
(3,  1,  5,  'B', true,  1168, 1176,  8, NOW() + INTERVAL '2 days',  1, 2.30, NOW() - INTERVAL '10 days',  NOW() - INTERVAL '3 days', 'HARD', 259200, 2),
(4,  2,  5,  'B', true,  1176, 1184,  8, NOW() + INTERVAL '4 days',  2, 2.50, NOW() - INTERVAL '10 days',  NOW() - INTERVAL '2 days', 'GOOD', 345600, 2),
(5,  3,  5,  'A', true,  1184, 1192,  8, NULL,                        0, 2.50, NOW() - INTERVAL '10 days',  NULL,                      NULL,   NULL,   2),
(6,  4,  5,  'A', false, 1192, 1180, -12, NOW() - INTERVAL '1 day',   1, 2.50, NOW() - INTERVAL '10 days',  NOW() - INTERVAL '1 day',  'AGAIN', 60,    2),
(7,  7,  25, 'B', true,  1116, 1124,  8, NULL,                        0, 2.50, NOW() - INTERVAL '20 days',  NULL,                      NULL,   NULL,   3),
(8,  8,  25, 'B', true,  1124, 1132,  8, NULL,                        0, 2.50, NOW() - INTERVAL '20 days',  NULL,                      NULL,   NULL,   3),
(9,  9,  25, 'A', false, 1132, 1120, -12, NOW() - INTERVAL '2 days',  1, 2.50, NOW() - INTERVAL '20 days',  NOW() - INTERVAL '2 days', 'AGAIN', 60,    3),
(10, 10, 27, 'A', true,   980,  988,  8, NULL,                        0, 2.50, NOW() - INTERVAL '1 day',   NULL,                      NULL,   NULL,   4),
(11, 14, 23, 'A', true,  1034, 1042,  8, NULL,                        0, 2.50, NOW() - INTERVAL '6 days',  NULL,                      NULL,   NULL,   5),
(12, 15, 23, 'A', true,  1042, 1050,  8, NULL,                        0, 2.50, NOW() - INTERVAL '6 days',  NULL,                      NULL,   NULL,   5);

-- =====================================================================
-- 11. Ôn tập ngắt quãng: bộ thẻ, thẻ ôn và lịch sử ôn
-- =====================================================================
INSERT INTO review_decks (student_id, name, is_default, created_at) VALUES
(5,  'IELTS Speaking',        false, NOW() - INTERVAL '30 days'),
(5,  'Ngữ pháp trọng tâm',    false, NOW() - INTERVAL '20 days'),
(25, 'IELTS Writing',         false, NOW() - INTERVAL '25 days'),
(23, 'Giao tiếp hằng ngày',   false, NOW() - INTERVAL '15 days'),
(27, 'Ngữ pháp lớp 7',        false, NOW() - INTERVAL '10 days');

INSERT INTO review_cards (id, student_id, deck_id, question_text, option_a, option_b, option_c, option_d,
                          correct_answer, explanation, skill_name, cefr_level, next_review, review_count,
                          last_reviewed_at, last_rating, review_interval_seconds, created_at,
                          easiness_factor, repetitions, lapses)
VALUES
(1, 5, (SELECT id FROM review_decks WHERE student_id = 5 AND is_default),
 'The flight was delayed, so we ___ wait for three hours.', 'have to', 'had to', 'must', 'has to', 'B',
 'Câu kể ở quá khứ nên dùng had to diễn tả nghĩa vụ trong quá khứ.', 'Ngữ pháp', 'B2',
 NOW() - INTERVAL '2 days', 3, NOW() - INTERVAL '5 days', 'HARD', 259200, NOW() - INTERVAL '20 days', 2.30, 2, 1),
(2, 5, (SELECT id FROM review_decks WHERE student_id = 5 AND is_default),
 'Which word means a place where tourists stay overnight?', 'Accommodation', 'Destination', 'Luggage', 'Departure', 'A',
 'Accommodation là nơi lưu trú, ví dụ khách sạn hoặc homestay.', 'Travel Vocabulary', 'B1',
 NOW(), 1, NOW() - INTERVAL '1 day', 'GOOD', 86400, NOW() - INTERVAL '20 days', 2.50, 1, 0),
(3, 5, (SELECT id FROM review_decks WHERE student_id = 5 AND is_default),
 'We ___ the museum yesterday afternoon.', 'visit', 'visited', 'visiting', 'visits', 'B',
 'Yesterday afternoon chỉ thời gian quá khứ đã kết thúc, dùng visited.', 'Past Simple', 'A2',
 NULL, 0, NULL, NULL, NULL, NOW() - INTERVAL '3 days', 2.50, 0, 0),
(4, 5, (SELECT id FROM review_decks WHERE student_id = 5 AND name = 'IELTS Speaking'),
 'Describe a place you have visited. Which detail is best to include?',
 'The weather was nice.', 'I visited Hoi An last summer and was impressed by the ancient town.',
 'I do not remember.', 'It was a place.', 'B',
 'Chi tiết cụ thể giúp câu trả lời tự nhiên và có chiều sâu hơn.', 'IELTS Speaking', 'B2',
 NOW() - INTERVAL '5 days', 2, NOW() - INTERVAL '5 days', 'AGAIN', 60, NOW() - INTERVAL '15 days', 1.90, 0, 1),
(5, 5, (SELECT id FROM review_decks WHERE student_id = 5 AND name = 'IELTS Speaking'),
 'Which is a good way to start IELTS Speaking Part 2?',
 'I will talk about a trip I took last year.', 'Hmm, I do not know.', 'Sorry, what?', 'Nothing.', 'A',
 NULL, 'IELTS Speaking', 'B1',
 NULL, 0, NULL, NULL, NULL, NOW() - INTERVAL '2 days', 2.50, 0, 0),
(6, 5, (SELECT id FROM review_decks WHERE student_id = 5 AND name = 'Ngữ pháp trọng tâm'),
 'If I ___ you, I would study harder.', 'am', 'was', 'were', 'be', 'C',
 'Câu điều kiện loại 2 dùng were cho tất cả chủ ngữ.', 'Conditionals', 'B1',
 NOW() + INTERVAL '7 days', 4, NOW() - INTERVAL '3 days', 'EASY', 864000, NOW() - INTERVAL '25 days', 2.50, 4, 0),
(7, 25, (SELECT id FROM review_decks WHERE student_id = 25 AND name = 'IELTS Writing'),
 'Which sentence is a thesis statement for an opinion essay?',
 'I think online learning is good.', 'Online learning has more advantages than disadvantages for high school students.',
 'Many students use computers.', 'In conclusion, I agree.', 'B',
 'Thesis statement nêu rõ quan điểm và phạm vi bài viết.', 'IELTS Writing', 'C1',
 NOW() - INTERVAL '1 day', 1, NOW() - INTERVAL '2 days', 'GOOD', 86400, NOW() - INTERVAL '10 days', 2.50, 1, 0),
(8, 25, (SELECT id FROM review_decks WHERE student_id = 25 AND is_default),
 'He ___ to the gym every morning.', 'goes', 'go', 'going', 'went', 'A',
 NULL, 'Present Simple', 'B1',
 NULL, 0, NULL, NULL, NULL, NOW() - INTERVAL '2 days', 2.50, 0, 0),
(9, 23, (SELECT id FROM review_decks WHERE student_id = 23 AND is_default),
 'Which phrase is used to ask about frequency?', 'How often', 'How many', 'How much', 'How long', 'A',
 'How often dùng để hỏi tần suất.', 'Daily Conversation', 'A2',
 NOW() - INTERVAL '1 hour', 0, NULL, NULL, NULL, NOW() - INTERVAL '1 day', 2.50, 0, 0),
(10, 27, (SELECT id FROM review_decks WHERE student_id = 27 AND name = 'Ngữ pháp lớp 7'),
 'Choose the correct comparison: This book is ___ than that one.',
 'interesting', 'more interesting', 'most interesting', 'interestingly', 'B',
 'So sánh hơn với tính từ dài dùng more + tính từ.', 'Comparatives', 'A2',
 NOW() + INTERVAL '1 day', 1, NOW() - INTERVAL '1 day', 'GOOD', 86400, NOW() - INTERVAL '7 days', 2.50, 1, 0),
(11, 23, (SELECT id FROM review_decks WHERE student_id = 23 AND is_default),
 '___ you like some tea?', 'Do', 'Would', 'Are', 'Is', 'B',
 'Would you like... là lời mời lịch sự.', 'Politeness', NULL,
 NULL, 0, NULL, NULL, NULL, NOW() - INTERVAL '5 days', 2.50, 0, 0);

-- Thẻ vừa được chấm bởi luồng ôn tập hiện tại (rating để trống, quality/time có giá trị).
INSERT INTO review_cards (id, student_id, deck_id, question_text, option_a, option_b, option_c, option_d,
                          correct_answer, explanation, skill_name, cefr_level, next_review, review_count,
                          last_reviewed_at, last_rating, review_interval_seconds, created_at,
                          easiness_factor, repetitions, lapses)
VALUES
(12, 23, (SELECT id FROM review_decks WHERE student_id = 23 AND is_default),
 'She ___ a student.', 'is', 'are', 'be', 'being', 'A',
 'Chủ ngữ she đi với is.', 'Present Simple', 'A1',
 NOW() + INTERVAL '1 day', 1, NOW() - INTERVAL '1 hour', NULL, 86400, NOW() - INTERVAL '2 days', 2.50, 1, 0);

INSERT INTO spaced_repetition_reviews (id, student_id, card_id, selected_answer, is_correct, quality, response_ms,
                                       rating, answered_at, rated_at, next_review, interval_seconds) VALUES
(1, 5, 1, 'B', true,  4, 4200, 'GOOD',  NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days', NOW() - INTERVAL '19 days', 86400),
(2, 5, 1, 'B', true,  3, 6100, 'HARD',  NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days', NOW() - INTERVAL '7 days',  259200),
(3, 5, 1, 'B', true,  3, 5800, 'HARD',  NOW() - INTERVAL '5 days',  NOW() - INTERVAL '5 days',  NOW() - INTERVAL '2 days',  259200),
(4, 5, 2, 'A', true,  4, 3900, 'GOOD',  NOW() - INTERVAL '1 day',   NOW() - INTERVAL '1 day',   NOW(),                       86400),
(5, 5, 4, 'B', true,  4, 3500, 'GOOD',  NOW() - INTERVAL '12 days', NOW() - INTERVAL '12 days', NOW() - INTERVAL '11 days', 86400),
(6, 5, 4, 'A', false, 1, 1800, 'AGAIN', NOW() - INTERVAL '5 days',  NOW() - INTERVAL '5 days',  NOW() - INTERVAL '5 days',  60),
(7, 5, 6, 'C', true,  5, 2500, 'EASY',  NOW() - INTERVAL '3 days',  NOW() - INTERVAL '3 days',  NOW() + INTERVAL '7 days',  864000),
(8, 25, 7, 'B', true, 4, 3800, 'GOOD',  NOW() - INTERVAL '2 days',  NOW() - INTERVAL '2 days',  NOW() - INTERVAL '1 day',   86400),
(9, 27, 10, 'B', true,4, 4000, 'GOOD',  NOW() - INTERVAL '1 day',   NOW() - INTERVAL '1 day',   NOW() + INTERVAL '1 day',   86400),
(10, 23, 12, 'A', true, 4, 3000, NULL, NOW() - INTERVAL '1 hour', NOW() - INTERVAL '1 hour', NOW() + INTERVAL '1 day', 86400);

-- =====================================================================
-- 12. Khiếu nại: đủ 6 trạng thái, 6 tình huống (gồm cả tình huống cũ),
--     đủ vai trò người gửi và loại hoàn tiền / không hoàn tiền.
-- =====================================================================
INSERT INTO complaints (id, class_id, complainant_name, complainant_phone, complainant_role, complaint_type,
                        complaint_content, status, resolution, received_by, resolved_by, resolved_at,
                        created_at, updated_at, class_request_id, request_outcome, case_type,
                        desired_outcome, sessions_taught, reject_reason)
VALUES
(1, 15, 'Nguyễn Văn Dũng', '0911000008', 'PARENT', 'REFUND',
 'Gia đình muốn dừng lớp TOEIC trong tháng đầu do thay đổi lịch học. Đề nghị hoàn học phí các buổi chưa học.',
 'RESOLVED', 'Đã chốt 4 buổi đã dạy, hoàn học phí các buổi còn lại.', 2, 2, NOW() - INTERVAL '8 days',
 NOW() - INTERVAL '12 days', NOW() - INTERVAL '8 days', 12, 'CANCELLED', 'PARENT_REQUEST', 'CANCELLED', 4, NULL),
(2, 10, 'Vũ Thị Hằng', '0900000006', 'TUTOR', 'REFUND',
 'Phụ huynh dừng lớp giữa tháng, gia sư đề nghị quyết toán phí nhận lớp theo 4 buổi đã dạy.',
 'RESOLVED', 'Đã chốt 4 buổi; hoàn phần phí nhận lớp chênh lệch.', 2, 2, NOW() - INTERVAL '25 days',
 NOW() - INTERVAL '30 days', NOW() - INTERVAL '25 days', NULL, 'CANCELLED', 'FIRST_MONTH_CANCEL', 'CANCELLED', 4, NULL),
(3, 21, 'Nguyễn Minh Khôi', '0900000023', 'STUDENT', 'NON_REFUND',
 'Gia sư báo không thể tiếp tục dạy trước khi lớp chính thức bắt đầu. Em muốn hủy lớp.',
 'RESOLVED', 'Gia sư xin dừng lớp; phụ huynh chưa đóng học phí nên hủy lớp, không phát sinh hoàn tiền.',
 2, 2, NOW() - INTERVAL '7 days', NOW() - INTERVAL '8 days', NOW() - INTERVAL '7 days',
 NULL, 'CANCELLED', 'TUTOR_ABANDONED', 'CANCELLED', 0, NULL),
(4, 22, 'Trần Quốc Bảo', '0900000008', 'TUTOR', 'REFUND',
 'Gia sư gặp sự cố sức khỏe, không thể tiếp tục lớp tại nhà. Đề nghị hoàn phí nhận lớp theo số buổi đã dạy.',
 'NEEDS_INFO', 'Đã chốt 4 buổi, đề nghị hoàn phí nhận lớp.', 18, NULL, NULL,
 NOW() - INTERVAL '21 days', NOW() - INTERVAL '17 days', NULL, 'CANCELLED', 'TUTOR_FORCE_MAJEURE', 'CANCELLED', 4, NULL),
(5, 17, 'Bùi Thị Ngọc', '0911000007', 'PARENT', 'REFUND',
 'Học sinh không phù hợp với phương pháp dạy, phụ huynh đề nghị hủy lớp trong tháng đầu.',
 'PENDING', NULL, 2, NULL, NULL, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days',
 NULL, NULL, 'FIRST_MONTH_CANCEL', 'CANCELLED', 3, NULL),
(6, 12, 'Phạm Văn Hùng', '0911000005', 'PARENT', 'NON_REFUND',
 'Sau buổi học thử, gia đình muốn đổi gia sư khác phù hợp hơn.',
 'PENDING', NULL, 2, NULL, NULL, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day',
 9, NULL, 'TRIAL', 'REMATCH', 0, NULL),
(7, 5, 'Trần Quốc Bảo', '0900000008', 'TUTOR', 'NON_REFUND',
 'Gia sư phản ánh phụ huynh thường xuyên đổi lịch học.',
 'REJECTED', NULL, 2, 2, NOW() - INTERVAL '4 days', NOW() - INTERVAL '5 days', NOW() - INTERVAL '4 days',
 NULL, NULL, 'FIRST_MONTH_CANCEL', 'CANCELLED', 2, 'Chưa đủ căn cứ: hai bên đã thống nhất lịch học.'),
(8, 6, 'Phạm Văn Hùng', '0911000005', 'PARENT', 'NON_REFUND',
 'Phụ huynh cân nhắc lại, muốn rút yêu cầu hủy lớp.',
 'CANCELLED', NULL, 18, NULL, NULL, NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days',
 NULL, NULL, 'FIRST_MONTH_CANCEL', 'CANCELLED', 3, NULL),
(9, 9, 'Trần Quốc Bảo', '0900000008', 'TUTOR', 'NON_REFUND',
 'Gia sư báo phụ huynh không hợp tác trong buổi học thử, đề nghị ghép lại gia sư.',
 'RESOLVED', 'Ghép lại gia sư mới cho học sinh.', 2, 2, NOW() - INTERVAL '20 days',
 NOW() - INTERVAL '22 days', NOW() - INTERVAL '20 days', 13, 'REMATCH', 'TUTOR_PARENT_FAULT', 'REMATCH', 0, NULL),
(10, 23, 'Trần Thị Mai', '0911000004', 'PARENT', 'REFUND',
 'Gia đình muốn hủy lớp trong tháng đầu, đề nghị hoàn học phí các buổi chưa học.',
 'PROCESSING', 'Đã tính 4 buổi thực tế, chờ kế toán hoàn tiền.', 2, NULL, NULL,
 NOW() - INTERVAL '20 days', NOW() - INTERVAL '19 days', NULL, 'CANCELLED', 'FIRST_MONTH_CANCEL', 'CANCELLED', 4, NULL);

INSERT INTO complaint_attachments (id, complaint_id, file_url, file_name, uploaded_by, created_at) VALUES
(1, 1, 'complaints/seed-k1-bien-lai-chuyen-khoan.png', 'bien-lai-chuyen-khoan.png', 2, NOW() - INTERVAL '12 days'),
(2, 4, 'complaints/seed-k4-giay-xac-nhan.png', 'giay-xac-nhan-su-co.png', 18, NOW() - INTERVAL '21 days'),
(3, 5, 'complaints/seed-k5-lich-hoc.png', 'lich-hoc-dinh-kem.png', 2, NOW() - INTERVAL '2 days'),
(4, 10, 'complaints/seed-k10-bang-chung.png', 'bang-chung-buoi-hoc.png', 2, NOW() - INTERVAL '20 days');

-- =====================================================================
-- 13. Giao dịch bất thường: PENDING / AWAITING_REFUND / NEEDS_INFO / REJECTED / REFUNDED
-- =====================================================================
INSERT INTO abnormal_transactions (id, class_id, requester_role, requester_name, requester_phone, amount, reason,
                                   recipient_name, bank_name, bank_account_number, status, verify_proof_url,
                                   reject_reason, created_by, verified_by, verified_at, created_at, updated_at)
VALUES
(1, 6, 'PARENT', 'Phạm Văn Hùng', '0911000005', 300000,
 'Phụ huynh chuyển nhầm học phí vào tài khoản trung tâm, đề nghị hoàn.',
 'Phạm Văn Hùng', 'Vietcombank (VCB)', '001100010005', 'PENDING', NULL, NULL,
 3, NULL, NULL, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
(2, 2, 'TUTOR', 'Đặng Quang Minh', '0900000011', 450000,
 'Gia sư chuyển trùng phí nhận lớp, đề nghị xác minh và hoàn lại.',
 'Đặng Quang Minh', 'Techcombank (TCB)', '19035551235', 'AWAITING_REFUND', 'abnormal/seed-ab2-proof.png', NULL,
 2, 3, NOW() - INTERVAL '2 days', NOW() - INTERVAL '4 days', NOW() - INTERVAL '2 days'),
(3, 1, 'PARENT', 'Đỗ Văn Phương', '0911000001', 200000,
 'Phụ huynh chuyển thừa học phí, đề nghị hoàn phần chênh.',
 'Đỗ Văn Phương', 'MB Bank (MB)', '0123456789', 'NEEDS_INFO', 'abnormal/seed-ab3-proof.png', NULL,
 18, 3, NOW() - INTERVAL '1 day', NOW() - INTERVAL '3 days', NOW() - INTERVAL '1 day'),
(4, 5, 'TUTOR', 'Trần Quốc Bảo', '0900000008', 100000,
 'Báo chuyển nhầm nhưng không có giao dịch trên sao kê.',
 'Trần Quốc Bảo', 'MB Bank (MB)', '0369852148', 'REJECTED', NULL,
 'Sao kê không có giao dịch tương ứng.', 2, 3, NOW() - INTERVAL '5 days',
 NOW() - INTERVAL '7 days', NOW() - INTERVAL '5 days'),
(5, 3, 'PARENT', 'Lê Anh Tuấn', '0911000003', 300000,
 'Phụ huynh chuyển thừa học phí, đã hoàn xong.',
 'Lê Anh Tuấn', 'Vietcombank (VCB)', '001100010003', 'REFUNDED', 'abnormal/seed-ab5-proof.png', NULL,
 2, 3, NOW() - INTERVAL '20 days', NOW() - INTERVAL '22 days', NOW() - INTERVAL '20 days');

-- =====================================================================
-- 14. Khoản phí (payments) và giao dịch PayOS
-- Những khoản PAID được tạo tạm ở UNPAID, sau đó cập nhật khi đã có
-- giao dịch tương ứng để bảo đảm ràng buộc paid_transaction_id.
-- =====================================================================
INSERT INTO payments (id, class_id, payer_type, fee_percentage, amount, status, created_at, updated_at, due_date)
VALUES
(1,  1,  'PARENT', 35, 2000000, 'UNPAID', NOW() - INTERVAL '50 days',  NOW() - INTERVAL '50 days',  CURRENT_DATE - 50),
(3,  3,  'PARENT', 35, 1760000, 'UNPAID', NOW() - INTERVAL '72 days',  NOW() - INTERVAL '72 days',  CURRENT_DATE - 72),
(4,  4,  'PARENT', 25, 2400000, 'UNPAID', NOW() - INTERVAL '58 days',  NOW() - INTERVAL '58 days',  CURRENT_DATE - 58),
(5,  5,  'TUTOR',  35, 504000,  'UNPAID', NOW() - INTERVAL '16 days',  NOW() - INTERVAL '16 days',  CURRENT_DATE - 16),
(7,  7,  'PARENT', 25, 1920000, 'UNPAID', NOW() - INTERVAL '200 days', NOW() - INTERVAL '200 days', CURRENT_DATE - 200),
(8,  8,  'PARENT', 25, 1840000, 'UNPAID', NOW() - INTERVAL '145 days', NOW() - INTERVAL '145 days', CURRENT_DATE - 145),
(9,  10, 'TUTOR',  35, 560000,  'UNPAID', NOW() - INTERVAL '44 days',  NOW() - INTERVAL '44 days',  CURRENT_DATE - 44),
(11, 15, 'PARENT', 35, 2000000, 'UNPAID', NOW() - INTERVAL '37 days',  NOW() - INTERVAL '37 days',  CURRENT_DATE - 37),
(13, 17, 'PARENT', 35, 2080000, 'UNPAID', NOW() - INTERVAL '24 days',  NOW() - INTERVAL '24 days',  CURRENT_DATE - 24),
(14, 18, 'TUTOR',  25, 400000,  'UNPAID', NOW() - INTERVAL '143 days', NOW() - INTERVAL '143 days', CURRENT_DATE - 143),
(15, 20, 'PARENT', 25, 2240000, 'UNPAID', NOW() - INTERVAL '185 days', NOW() - INTERVAL '185 days', CURRENT_DATE - 185),
(17, 22, 'TUTOR',  35, 560000,  'UNPAID', NOW() - INTERVAL '53 days',  NOW() - INTERVAL '53 days',  CURRENT_DATE - 53),
(18, 23, 'PARENT', 35, 2000000, 'UNPAID', NOW() - INTERVAL '47 days',  NOW() - INTERVAL '47 days',  CURRENT_DATE - 47);

INSERT INTO payments (id, class_id, payer_type, fee_percentage, amount, payment_method, status,
                      created_at, updated_at, public_token, due_date)
VALUES
(2,  2,  'TUTOR',  35, 840000,  NULL,       'UNPAID',    NOW() - INTERVAL '30 days', NOW() - INTERVAL '30 days',
 'seedC2TutorFeeToken2026', CURRENT_DATE + 10),
(6,  6,  'TUTOR',  25, 450000,  'PAYOS_QR', 'FAILED',    NOW() - INTERVAL '30 days', NOW() - INTERVAL '29 days',
 NULL, CURRENT_DATE - 5),
(10, 12, 'PARENT', 35, 2080000, NULL,       'UNPAID',    NOW() - INTERVAL '8 days',  NOW() - INTERVAL '8 days',
 'seedC12TuitionToken2026', CURRENT_DATE + 5),
(12, 16, 'PARENT', 35, 2400000, 'PAYOS_QR', 'EXPIRED',   NOW() - INTERVAL '65 days', NOW() - INTERVAL '63 days',
 'seedC16TuitionToken2026', CURRENT_DATE - 10),
(16, 21, 'PARENT', 35, 1840000, NULL,       'CANCELLED', NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days',
 NULL, NULL);

-- Giao dịch thành công / đã hoàn tiền.
INSERT INTO payment_transactions (id, payment_id, provider, provider_order_code, requested_amount, received_amount,
                                  payer_account, transfer_description, status, created_at, notified_at, paid_at, updated_at)
SELECT v.id, v.payment_id, 'PAYOS', v.order_code, v.amount, v.amount, 'VCB-001100010001', v.description,
       v.status, NOW() - (v.paid_age * INTERVAL '1 day') - INTERVAL '1 hour',
       NOW() - (v.paid_age * INTERVAL '1 day'),
       NOW() - (v.paid_age * INTERVAL '1 day'),
       COALESCE(NOW() - (v.updated_age * INTERVAL '1 day'), NOW() - (v.paid_age * INTERVAL '1 day'))
FROM (VALUES
    (1,  1,  'EP2026-C1',  2000000, 49,  NULL, 'PAID',     'Hoc phi thang dau - Do Anh Khoa'),
    (2,  3,  'EP2026-C3',  1760000, 71,  NULL, 'PAID',     'Hoc phi thang dau - Le Hoang Nam'),
    (3,  4,  'EP2026-C4',  2400000, 57,  NULL, 'PAID',     'Hoc phi thang dau - Tran Gia Bao'),
    (4,  5,  'EP2026-C5',  504000,  15,  NULL, 'PAID',     'Phi nhan lop - Pham Minh Anh'),
    (5,  7,  'EP2026-C7',  1920000, 199, NULL, 'PAID',     'Hoc phi thang dau - Do Anh Khoa'),
    (6,  8,  'EP2026-C8',  1840000, 144, NULL, 'PAID',     'Hoc phi thang dau - Nguyen Minh Khoi'),
    (7,  9,  'EP2026-C10', 560000,  43,  NULL, 'PAID',     'Phi nhan lop - Tran Gia Bao'),
    (8,  11, 'EP2026-C15', 2000000, 36,  8,    'REFUNDED', 'Hoc phi thang dau - Nguyen Thu Trang'),
    (9,  13, 'EP2026-C17', 2080000, 23,  NULL, 'PAID',     'Hoc phi thang dau - Bui Khanh Linh'),
    (10, 14, 'EP2026-C18', 400000,  142, NULL, 'PAID',     'Phi nhan lop - Do Anh Khoa'),
    (11, 15, 'EP2026-C20', 2240000, 184, NULL, 'PAID',     'Hoc phi thang dau - Le Hoang Nam'),
    (12, 17, 'EP2026-C22', 560000,  52,  NULL, 'PAID',     'Phi nhan lop - Nguyen Minh Khoi'),
    (13, 18, 'EP2026-C23', 2000000, 46,  NULL, 'PAID',     'Hoc phi thang dau - Tran Gia Bao')
) AS v(id, payment_id, order_code, amount, paid_age, updated_age, status, description);

INSERT INTO payment_transactions (id, payment_id, provider, provider_order_code, requested_amount, received_amount,
                                  payer_account, transfer_description, status, anomaly_note, created_at, updated_at,
                                  paid_at, cancelled_at, expires_at, checkout_url)
VALUES
(14, 10, 'PAYOS', 'EP2026-C12-PENDING', 2080000, NULL, 'VCB-0123456789', 'Hoc phi thang dau - Pham Quoc Bao',
 'PENDING', NULL, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '2 hours', NULL, NULL,
 NOW() + INTERVAL '1 day', 'https://pay.payos.vn/web/seed-c12-pending'),
(15, 12, 'PAYOS', 'EP2026-C16', 2400000, NULL, 'VCB-0123456789', 'Hoc phi thang dau - Nguyen Thu Trang',
 'EXPIRED', NULL, NOW() - INTERVAL '64 days', NOW() - INTERVAL '63 days', NULL, NULL,
 NOW() - INTERVAL '63 days', NULL),
(16, 6,  'PAYOS', 'EP2026-C6', 450000, NULL, 'VCB-0123456789', 'Phi nhan lop - Pham Quoc Bao',
 'FAILED', NULL, NOW() - INTERVAL '30 days', NOW() - INTERVAL '29 days', NULL, NULL, NULL, NULL),
(17, 16, 'PAYOS', 'EP2026-C21', 1840000, NULL, 'VCB-0123456789', 'Hoc phi thang dau - Nguyen Minh Khoi',
 'CANCELLED', NULL, NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days', NULL, NOW() - INTERVAL '9 days', NULL, NULL),
(18, NULL, 'PAYOS', 'EP-ORPHAN-2026-01', 2080000, 2080000, 'VCB-0123456789', 'Chuyen khoan khong ro ma don',
 'ORPHAN', 'Không khớp mã đơn. Số tiền đủ để gắn cho khoản học phí tháng đầu.', NOW() - INTERVAL '2 days',
 NOW() - INTERVAL '2 days', NULL, NULL, NULL, NULL),
(19, NULL, 'PAYOS', 'EP-ORPHAN-2026-02', 100000, 100000, 'VCB-0123456789', 'Chuyen khoan nho',
 'ORPHAN', 'Không khớp mã đơn; số tiền nhỏ hơn mọi khoản phí.', NOW() - INTERVAL '5 days',
 NOW() - INTERVAL '5 days', NULL, NULL, NULL, NULL),
(20, 6, 'PAYOS', 'EP-ANOMALY-2026-01', 450000, 300000, 'VCB-0123456789', 'Phi lop C6 chuyen thieu',
 'ANOMALY', 'Chuyển thiếu 150.000 so với khoản phí phải nộp.', NOW() - INTERVAL '2 days',
 NOW() - INTERVAL '2 days', NULL, NULL, NULL, NULL),
(21, 1, 'PAYOS', 'EP-ANOMALY-2026-02', 2000000, 2000000, 'VCB-0123456789', 'Thanh toan trung khoan C1',
 'ANOMALY', 'Khoản phí đã được thanh toán trước đó (trùng giao dịch).', NOW() - INTERVAL '4 days',
 NOW() - INTERVAL '4 days', NULL, NULL, NULL, NULL);

-- Lịch sử trạng thái giao dịch PayOS.
INSERT INTO payment_transaction_events (transaction_id, previous_status, new_status, event_type, idempotency_key,
                                        created_at)
SELECT id, NULL, 'PENDING', 'QR_CREATED', 'seed-qr-' || id, created_at
FROM payment_transactions WHERE status <> 'ORPHAN';

INSERT INTO payment_transaction_events (transaction_id, previous_status, new_status, event_type, idempotency_key,
                                        created_at)
SELECT id, 'PENDING', 'PAID', 'STATUS_CHANGED', 'seed-paid-' || id, paid_at
FROM payment_transactions WHERE status IN ('PAID', 'REFUNDED');

INSERT INTO payment_transaction_events (transaction_id, previous_status, new_status, event_type, idempotency_key,
                                        created_at)
SELECT id, 'PENDING', status,
       CASE WHEN status = 'ANOMALY' THEN 'ANOMALY_DETECTED' ELSE 'STATUS_CHANGED' END,
       'seed-terminal-' || id, updated_at
FROM payment_transactions WHERE status IN ('FAILED', 'CANCELLED', 'EXPIRED', 'ANOMALY');

INSERT INTO payment_transaction_events (transaction_id, previous_status, new_status, event_type, idempotency_key,
                                        created_at)
SELECT id, 'PAID', 'REFUNDED', 'STATUS_CHANGED', 'seed-refund-' || id, updated_at
FROM payment_transactions WHERE status = 'REFUNDED';

INSERT INTO payment_transaction_events (transaction_id, previous_status, new_status, event_type, idempotency_key,
                                        created_at)
SELECT id, NULL, 'ORPHAN', 'ANOMALY_DETECTED', 'seed-orphan-' || id, created_at
FROM payment_transactions WHERE status = 'ORPHAN';

-- Đánh dấu các khoản đã thanh toán và nối với giao dịch tương ứng.
UPDATE payments p SET status = 'PAID', payment_method = 'PAYOS_QR',
       paid_at = NOW() - (v.paid_age * INTERVAL '1 day'),
       paid_transaction_id = v.transaction_id,
       due_date = (NOW() - (v.paid_age * INTERVAL '1 day'))::date,
       updated_at = NOW() - (v.paid_age * INTERVAL '1 day')
FROM (VALUES
    (1,  1,  49), (3,  2,  71), (4,  3,  57), (5,  4,  15), (7,  5,  199),
    (8,  6,  144), (9,  7,  43), (11, 8,  36), (13, 9,  23), (14, 10, 142),
    (15, 11, 184), (17, 12, 52), (18, 13, 46)
) AS v(payment_id, transaction_id, paid_age)
WHERE p.id = v.payment_id;

-- =====================================================================
-- 15. Khoản chi: công gia sư, hoàn phí, hoàn phụ huynh, hoàn giao dịch bất thường
-- =====================================================================
INSERT INTO disbursements (id, payment_id, complaint_id, abnormal_transaction_id, type, amount, paid_amount,
                           recipient_name, bank_name, bank_account_number, status, reject_reason, proof_url,
                           requested_by, processed_by, processed_at, created_at, updated_at)
VALUES
(1,  1,  NULL, NULL, 'TUTOR_PAYOUT', 1300000, 1300000, 'Phạm Ngọc Lan', 'Techcombank (TCB)', '19035551234',
 'PAID', NULL, 'payouts/proofs/seed-c1.png', NULL, 3, NOW() - INTERVAL '18 days', NOW() - INTERVAL '49 days', NOW() - INTERVAL '18 days'),
(2,  3,  NULL, NULL, 'TUTOR_PAYOUT', 1144000, NULL, 'Nguyễn Minh Anh', 'Vietcombank (VCB)', '0071001234568',
 'REJECTED', 'Sai số tài khoản người nhận.', NULL, NULL, 3, NOW() - INTERVAL '55 days', NOW() - INTERVAL '70 days', NOW() - INTERVAL '55 days'),
(3,  3,  NULL, NULL, 'TUTOR_PAYOUT', 1144000, 1144000, 'Nguyễn Minh Anh', 'Vietcombank (VCB)', '0071001234568',
 'PAID', NULL, 'payouts/proofs/seed-c3.png', 2, 3, NOW() - INTERVAL '54 days', NOW() - INTERVAL '70 days', NOW() - INTERVAL '54 days'),
(4,  4,  NULL, NULL, 'TUTOR_PAYOUT', 1800000, NULL, NULL, NULL, NULL,
 'PENDING', NULL, NULL, NULL, NULL, NULL, NOW() - INTERVAL '51 days', NOW() - INTERVAL '51 days'),
(5,  7,  NULL, NULL, 'TUTOR_PAYOUT', 1440000, 1440000, 'Phạm Ngọc Lan', 'Techcombank (TCB)', '19035551234',
 'PAID', NULL, 'payouts/proofs/seed-c7.png', NULL, 3, NOW() - INTERVAL '164 days', NOW() - INTERVAL '196 days', NOW() - INTERVAL '164 days'),
(6,  8,  NULL, NULL, 'TUTOR_PAYOUT', 1380000, 1380000, 'Đặng Quang Minh', 'Techcombank (TCB)', '19035551235',
 'PAID', NULL, 'payouts/proofs/seed-c8.png', NULL, 3, NOW() - INTERVAL '109 days', NOW() - INTERVAL '139 days', NOW() - INTERVAL '109 days'),
(7,  11, 1,    NULL, 'TUTOR_PAYOUT', 650000, 650000, 'Lê Thu Hà', 'Vietcombank (VCB)', '0071001234569',
 'PAID', NULL, 'payouts/proofs/seed-c15.png', 2, 3, NOW() - INTERVAL '8 days', NOW() - INTERVAL '35 days', NOW() - INTERVAL '8 days'),
(8,  13, NULL, NULL, 'TUTOR_PAYOUT', 1352000, NULL, NULL, NULL, NULL,
 'PENDING', NULL, NULL, 2, NULL, NULL, NOW() - INTERVAL '21 days', NOW() - INTERVAL '21 days'),
(9,  15, NULL, NULL, 'TUTOR_PAYOUT', 1680000, 1680000, 'Phạm Ngọc Lan', 'Techcombank (TCB)', '19035551234',
 'PAID', NULL, 'payouts/proofs/seed-c20.png', NULL, 3, NOW() - INTERVAL '154 days', NOW() - INTERVAL '182 days', NOW() - INTERVAL '154 days'),
(10, 18, 10,   NULL, 'TUTOR_PAYOUT', 650000, NULL, NULL, NULL, NULL,
 'PENDING', NULL, NULL, 2, NULL, NULL, NOW() - INTERVAL '44 days', NOW() - INTERVAL '19 days'),
(11, 9,  2,    NULL, 'TUTOR_FEE_REFUND', 280000, 280000, 'Vũ Thị Hằng', 'MB Bank (MB)', '0369852147',
 'PAID', NULL, 'refunds/proofs/seed-c10.png', 2, 3, NOW() - INTERVAL '25 days', NOW() - INTERVAL '30 days', NOW() - INTERVAL '25 days'),
(12, 17, 4,    NULL, 'TUTOR_FEE_REFUND', 280000, NULL, 'Trần Quốc Bảo', 'MB Bank (MB)', '0369852148',
 'REJECTED', 'Số tài khoản không khớp tên chủ tài khoản.', NULL, 18, 3, NOW() - INTERVAL '17 days', NOW() - INTERVAL '21 days', NOW() - INTERVAL '17 days'),
(13, 11, 1,    NULL, 'PARENT_REFUND', 1000000, 1000000, 'Nguyễn Văn Dũng', 'Vietcombank (VCB)', '001100010008',
 'PAID', NULL, 'refunds/proofs/seed-c15-parent.png', 2, 3, NOW() - INTERVAL '8 days', NOW() - INTERVAL '12 days', NOW() - INTERVAL '8 days'),
(14, 18, 10,   NULL, 'PARENT_REFUND', 1000000, NULL, 'Trần Thị Mai', 'Techcombank (TCB)', '19035551004',
 'PENDING', NULL, NULL, 2, NULL, NULL, NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days'),
(15, NULL, NULL, 2, 'ABNORMAL_REFUND', 450000, NULL, 'Đặng Quang Minh', 'Techcombank (TCB)', '19035551235',
 'PENDING', NULL, NULL, 2, NULL, NULL, NOW() - INTERVAL '4 days', NOW() - INTERVAL '2 days'),
(16, NULL, NULL, 3, 'ABNORMAL_REFUND', 200000, NULL, 'Đỗ Văn Phương', 'MB Bank (MB)', '0123456789',
 'REJECTED', 'Sai tên chủ tài khoản.', NULL, 18, 3, NOW() - INTERVAL '1 day', NOW() - INTERVAL '3 days', NOW() - INTERVAL '1 day'),
(17, NULL, NULL, 5, 'ABNORMAL_REFUND', 300000, 300000, 'Lê Anh Tuấn', 'Vietcombank (VCB)', '001100010003',
 'PAID', NULL, 'refunds/proofs/seed-ab5.png', 2, 3, NOW() - INTERVAL '18 days', NOW() - INTERVAL '22 days', NOW() - INTERVAL '18 days');

UPDATE disbursements d
SET due_date = (c.active_from + INTERVAL '1 month')::date
FROM payments p
JOIN classes c ON c.id = p.class_id
WHERE d.payment_id = p.id AND d.type = 'TUTOR_PAYOUT';

-- =====================================================================
-- 16. Báo cáo dạy thử và hàng đợi xử lý báo cáo thất bại
-- =====================================================================
INSERT INTO trial_reports (id, class_id, reported_by, outcome, note, created_at) VALUES
(1,  1,  4,  'SUCCESS', 'Học sinh tiếp thu tốt, phụ huynh đồng ý học tiếp.', NOW() - INTERVAL '54 days'),
(2,  2,  11, 'SUCCESS', 'Cháu phản xạ tốt hơn sau buổi đầu.', NOW() - INTERVAL '33 days'),
(3,  3,  7,  'SUCCESS', 'Phụ huynh đồng ý tiếp tục học.', NOW() - INTERVAL '76 days'),
(4,  4,  8,  'SUCCESS', 'Học sinh hào hứng với hình thức học cuối tuần.', NOW() - INTERVAL '56 days'),
(5,  5,  8,  'SUCCESS', 'Học sinh hợp tác, nắm được nội dung cơ bản.', NOW() - INTERVAL '19 days'),
(6,  6,  9,  'SUCCESS', 'Học sinh tiếp thu nhanh, phụ huynh đồng ý.', NOW() - INTERVAL '34 days'),
(7,  7,  4,  'SUCCESS', 'Đạt yêu cầu, phụ huynh đồng ý học tiếp.', NOW() - INTERVAL '201 days'),
(8,  8,  11, 'SUCCESS', 'Đạt yêu cầu, phụ huynh đồng ý học tiếp.', NOW() - INTERVAL '145 days'),
(9,  9,  8,  'FAILED',  'Học sinh không hợp tác, hai bên thống nhất đổi gia sư.', NOW() - INTERVAL '29 days'),
(10, 10, 6,  'SUCCESS', 'Học sinh tiến bộ, phụ huynh đồng ý học tại nhà.', NOW() - INTERVAL '47 days'),
(12, 12, 11, 'SUCCESS', 'Học sinh đạt yêu cầu, chờ phụ huynh xác nhận.', NOW() - INTERVAL '6 days'),
(13, 13, 7,  'FAILED',  'Học sinh chưa theo kịp phương pháp, chưa hứng thú.', NOW() - INTERVAL '13 days'),
(14, 14, 8,  'FAILED',  'Học sinh bận lịch học thêm, chưa thể sắp xếp buổi học tiếp.', NOW() - INTERVAL '15 days'),
(15, 15, 9,  'SUCCESS', 'Phụ huynh đồng ý cho con học tiếp TOEIC.', NOW() - INTERVAL '41 days'),
(16, 16, 4,  'SUCCESS', 'Học sinh nắm kiến thức nền tốt.', NOW() - INTERVAL '69 days'),
(17, 17, 11, 'SUCCESS', 'Học sinh tiến bộ rõ ở kỹ năng nói.', NOW() - INTERVAL '27 days'),
(18, 18, 11, 'SUCCESS', 'Học sinh tiếp thu tốt, phụ huynh đồng ý.', NOW() - INTERVAL '145 days'),
(19, 19, 7,  'SUCCESS', 'Học sinh thích phương pháp dạy, đề nghị học tiếp.', NOW() - INTERVAL '12 days'),
(20, 20, 4,  'SUCCESS', 'Học sinh hoàn thành tốt phần nền.', NOW() - INTERVAL '187 days'),
(21, 21, 7,  'SUCCESS', 'Học sinh học thử tốt nhưng gia sư xin dừng lớp.', NOW() - INTERVAL '5 days'),
(22, 22, 8,  'SUCCESS', 'Học sinh hợp tác tốt, phụ huynh đồng ý.', NOW() - INTERVAL '55 days'),
(23, 23, 12, 'SUCCESS', 'Học sinh hứng thú, phụ huynh đồng ý học tiếp.', NOW() - INTERVAL '49 days');

INSERT INTO trial_report_tasks (id, trial_report_id, status, assigned_to, resolved_by, resolved_at, resolution,
                                created_at, updated_at)
VALUES
(1, 13, 'PENDING',     NULL, NULL, NULL, NULL, NOW() - INTERVAL '13 days', NOW() - INTERVAL '13 days'),
(2, 14, 'IN_PROGRESS', 2,    NULL, NULL, NULL, NOW() - INTERVAL '15 days', NOW() - INTERVAL '14 days'),
(3, 9,  'RESOLVED',    2,    2,    NOW() - INTERVAL '20 days', 'REMATCH', NOW() - INTERVAL '29 days', NOW() - INTERVAL '20 days'),
(4, 19, 'RESOLVED',    2,    2,    NOW() - INTERVAL '10 days', 'REPORT_REJECTED', NOW() - INTERVAL '12 days', NOW() - INTERVAL '10 days');

INSERT INTO trial_report_task_histories (id, task_id, actor_id, action, details, created_at) VALUES
(1, 2, 2, 'ASSIGN_SELF',     NULL, NOW() - INTERVAL '14 days'),
(2, 2, 2, 'CHANGE_STATUS',   '{"from":"PENDING","to":"IN_PROGRESS"}'::jsonb, NOW() - INTERVAL '14 days'),
(3, 3, 2, 'ASSIGN_SELF',     NULL, NOW() - INTERVAL '29 days'),
(4, 3, 2, 'REMATCH',         '{"classRequestId":13}'::jsonb, NOW() - INTERVAL '20 days'),
(5, 4, 2, 'ASSIGN_SELF',     NULL, NOW() - INTERVAL '12 days'),
(6, 4, 2, 'REJECT_REPORT',   '{"classId":19}'::jsonb, NOW() - INTERVAL '10 days');

-- =====================================================================
-- 17. Chat lớp học, outbox và nhật ký PII (dữ liệu Rocket.Chat sẽ được
--     module provisioning tạo/cập nhật bằng API chính thức).
-- =====================================================================
INSERT INTO class_chat_rooms (class_id, rocket_room_id, created_at, last_message_at) VALUES
(1,  'seed-pending-class-1',  NOW() - INTERVAL '50 days',  NULL),
(2,  'seed-pending-class-2',  NOW() - INTERVAL '30 days',  NULL),
(3,  'seed-pending-class-3',  NOW() - INTERVAL '72 days',  NULL),
(4,  'seed-pending-class-4',  NOW() - INTERVAL '58 days',  NULL),
(7,  'seed-pending-class-7',  NOW() - INTERVAL '196 days', NULL),
(12, 'seed-pending-class-12', NOW() - INTERVAL '7 days',   NULL),
(17, 'seed-pending-class-17', NOW() - INTERVAL '22 days',  NULL),
(18, 'seed-pending-class-18', NOW() - INTERVAL '140 days', NULL),
(19, 'seed-pending-class-19', NOW() - INTERVAL '14 days',  NULL);

INSERT INTO chat_outbox (event_type, room_id, payload, status, attempts, next_attempt_at, last_error, created_at, sent_at)
VALUES
('CONTRACT_ACCEPTED', 1,  '{"text":"Đề xuất lớp học đã được hai bên xác nhận."}'::jsonb,
 'SENT',   1,  NOW() - INTERVAL '49 days', NULL, NOW() - INTERVAL '49 days', NOW() - INTERVAL '49 days'),
('CONTRACT_EXPIRED', 38,  '{"text":"Đề xuất #1 đã hết hiệu lực."}'::jsonb,
 'FAILED', 10, NOW(), 'Rocket.Chat tạm thời không khả dụng', NOW() - INTERVAL '20 days', NULL),
('CONTRACT_REJECTED', 16, '{"text":"Phụ huynh đã từ chối đề xuất #1: Lịch học cuối tuần không phù hợp."}'::jsonb,
 'PENDING', 0, NOW() + INTERVAL '5 days', NULL, NOW() - INTERVAL '2 days', NULL);

INSERT INTO chat_pii_events (id, room_id, user_id, type, detail, blocked_text, reviewed_by, reviewed_at,
                             review_note, created_at, rc_message_id) VALUES
(1, 1, 4, 'PII_BLOCKED',
 '{"types":["PHONE"],"source":"ROCKETCHAT_APP","length":42}'::jsonb,
 'Số điện thoại của em là 0912 345 678 ạ.', 2, NOW() - INTERVAL '3 days',
 'Đã xem, tin bị ẩn đúng quy định.', NOW() - INTERVAL '4 days', NULL),
(2, 32, 24, 'PII_BLOCKED',
 '{"types":["EMAIL"],"source":"ROCKETCHAT_APP","length":38}'::jsonb,
 'Email của tôi là phuhuynh@example.com.', NULL, NULL, NULL, NOW() - INTERVAL '2 days', NULL),
(3, 30, 10, 'PHONE_UNLOCKED', '{"contractId":7}'::jsonb, NULL, NULL, NULL, NULL,
 NOW() - INTERVAL '205 days', NULL),
(4, 32, 24, 'REVIEW_REINSTATED', '{"eventId":1,"reason":"Đã xác minh đủ căn cứ."}'::jsonb,
 NULL, 2, NOW() - INTERVAL '1 day', 'Khôi phục sau khi xác minh.', NOW() - INTERVAL '2 days', NULL);

-- Thông báo trong ứng dụng cho nhiều vai trò, có đọc/chưa đọc và nhiều loại liên kết.
INSERT INTO notifications (user_id, title, content, link_url, link_entity_type, link_entity_id, is_read, created_at) VALUES
(2,  'Tin đăng tìm gia sư mới', 'Phụ huynh Đỗ Văn Phương vừa đăng tin tìm gia sư cho con.', NULL, 'CLASS_REQUEST', 1, false, NOW() - INTERVAL '1 day'),
(2,  'Gia sư báo dạy thử không thành công', 'Lớp Ngữ pháp vào 10 - Trần Hải Đăng cần được xử lý.', NULL, 'CLASS', 13, false, NOW() - INTERVAL '1 day'),
(2,  'Khiếu nại mới', 'Phụ huynh Bùi Thị Ngọc vừa gửi khiếu nại cho lớp Tiếng Anh giao tiếp.', NULL, 'COMPLAINT', 5, false, NOW() - INTERVAL '2 days'),
(2,  'Giao dịch bất thường mới', 'Có đơn giao dịch bất thường cần xác minh.', NULL, 'ABNORMAL_TRANSACTION', 1, true, NOW() - INTERVAL '1 day'),
(1,  'Đơn tìm gia sư mới', 'Có tin đăng mới chưa được gán cho nhân viên hỗ trợ.', NULL, 'CLASS_REQUEST', 1, false, NOW() - INTERVAL '1 day'),
(1,  'Báo cáo dạy thử cần theo dõi', 'Gia sư báo dạy thử không thành công cho lớp Ngữ pháp vào 10.', NULL, 'TRIAL_REPORT', 13, false, NOW() - INTERVAL '1 day'),
(1,  'Giao dịch bất thường', 'Có 3 giao dịch cần kế toán xác minh.', NULL, 'ABNORMAL_TRANSACTION', 2, true, NOW() - INTERVAL '3 days'),
(3,  'Giao dịch bất thường mới', 'Có đơn chờ xác minh và khoản hoàn đang chờ chi.', NULL, 'ABNORMAL_TRANSACTION', 1, false, NOW() - INTERVAL '1 day'),
(3,  'Có khoản cần chuyển theo khiếu nại', 'Kế toán cần chi khoản hoàn cho phụ huynh lớp Tiếng Anh giao tiếp.', NULL, 'COMPLAINT', 5, false, NOW() - INTERVAL '2 days'),
(20, 'Giao dịch bất thường mới', 'Có đơn mới cần xác minh.', NULL, 'ABNORMAL_TRANSACTION', 1, false, NOW() - INTERVAL '5 hours'),
(4,  'Tin nhắn mới', 'Phụ huynh Đỗ Văn Phương vừa nhắn tin cho bạn.', NULL, 'CLASS_CHAT', 1, false, NOW() - INTERVAL '2 hours'),
(4,  'Lớp học chính thức', 'Lớp IELTS 6.5 - Đỗ Anh Khoa đã chuyển sang chính thức.', NULL, 'CLASS', 1, true, NOW() - INTERVAL '49 days'),
(5,  'Tin nhắn mới', 'Gia sư Phạm Ngọc Lan vừa nhắn tin cho bạn.', NULL, 'CLASS_CHAT', 1, false, NOW() - INTERVAL '1 hour'),
(5,  'Quiz mới được giao', 'Quiz 1 – Past Simple & Travel đã được giao.', NULL, 'CLASS', 1, true, NOW() - INTERVAL '30 days'),
(5,  'Kết quả bài kiểm tra', 'Em đã hoàn thành Quiz 1 với 3/4 câu đúng.', NULL, 'QUIZ', 1, true, NOW() - INTERVAL '10 days'),
(10, 'Hợp đồng lớp học mới', 'Trung tâm vừa tạo hợp đồng cho lớp IELTS 6.5 - Đỗ Anh Khoa.', NULL, 'CHAT_ROOM', 1, true, NOW() - INTERVAL '55 days'),
(10, 'Khoản học phí đã thanh toán', 'Học phí tháng đầu lớp IELTS 6.5 đã được ghi nhận.', NULL, 'PAYMENT', 1, true, NOW() - INTERVAL '49 days'),
(12, 'Lớp học thử sắp diễn ra', 'Lớp IELTS 6.5 - Đỗ Anh Khoa sẽ học thử tuần tới.', NULL, 'CLASS', 19, false, NOW() - INTERVAL '1 day'),
(28, 'Tin đăng đã được duyệt', 'Tin tìm gia sư IELTS cho con đang mở cho gia sư ứng tuyển.', NULL, 'CLASS_REQUEST', 3, true, NOW() - INTERVAL '4 days'),
(11, 'Khoản phí nhận lớp', 'Có khoản phí nhận lớp của lớp Giao tiếp THCS - Nguyễn Minh Khôi.', NULL, 'TUTOR_PAYOUT', NULL, false, NOW() - INTERVAL '2 days'),
(6,  'Khoản phí đã được xác nhận', 'Phí nhận lớp Giao tiếp THCS đã được ghi nhận.', NULL, 'PAYMENT', 9, true, NOW() - INTERVAL '43 days'),
(25, 'Quiz mới được giao', 'Quiz IELTS Speaking & Writing Practice đã được giao.', NULL, 'QUIZ', 3, false, NOW() - INTERVAL '20 days'),
(35, 'Yêu cầu hoàn tiền đã được xử lý', 'Yêu cầu hoàn học phí của gia đình đã được xử lý.', NULL, 'PAYMENT', 11, true, NOW() - INTERVAL '8 days'),
(18, 'Tin đăng mới được gán', 'Đơn tìm gia sư mới đã được gán cho bạn.', NULL, 'CLASS_REQUEST', 4, false, NOW() - INTERVAL '8 days'),
(13, 'Hồ sơ đang chờ duyệt', 'Hồ sơ gia sư của bạn đã được gửi và đang chờ duyệt.', NULL, NULL, NULL, false, NOW() - INTERVAL '2 days'),
(16, 'Hồ sơ bị từ chối', 'Hồ sơ gia sư bị trả lại: chứng chỉ tải lên bị mờ.', NULL, NULL, NULL, false, NOW() - INTERVAL '25 days'),
(14, 'Hồ sơ đang chờ duyệt', 'Hồ sơ gia sư của bạn đã được gửi và đang chờ duyệt.', NULL, NULL, NULL, false, NOW() - INTERVAL '5 days');

-- =====================================================================
-- 18. Nhật ký thao tác (audit), OAuth và token đã thu hồi
-- =====================================================================
INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address, created_at) VALUES
(1,  'APPROVE_TUTOR',              'TUTOR',              4,   '{"profileStatus":"ACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '520 days'),
(1,  'APPROVE_TUTOR',              'TUTOR',              6,   '{"profileStatus":"ACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '490 days'),
(1,  'APPROVE_TUTOR',              'TUTOR',              7,   '{"profileStatus":"ACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '440 days'),
(1,  'APPROVE_TUTOR',              'TUTOR',              8,   '{"profileStatus":"ACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '410 days'),
(1,  'APPROVE_TUTOR',              'TUTOR',              9,   '{"profileStatus":"ACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '320 days'),
(1,  'APPROVE_TUTOR',              'TUTOR',              11,  '{"profileStatus":"ACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '340 days'),
(1,  'APPROVE_TUTOR',              'TUTOR',              12,  '{"profileStatus":"ACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '290 days'),
(1,  'REJECT_TUTOR',               'TUTOR',              16,  '{"reason":"Chứng chỉ tải lên bị mờ."}'::jsonb, '127.0.0.1', NOW() - INTERVAL '25 days'),
(1,  'UPDATE_TUTOR_STATUS',        'TUTOR',              17,  '{"oldStatus":"ACTIVE","newStatus":"INACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '150 days'),
(1,  'CREATE_EMPLOYEE',            'EMPLOYEE',           18,  '{"employeeCode":"NV-0003","role":"SUPPORT_STAFF"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '200 days'),
(1,  'CREATE_EMPLOYEE',            'EMPLOYEE',           20,  '{"employeeCode":"NV-0005","role":"ACCOUNTANT"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '90 days'),
(10, 'CREATE_POSTING',             'CLASS_REQUEST',      1,   '{"purpose":"Luyện thi IELTS"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '1 day'),
(22, 'CREATE_POSTING',             'CLASS_REQUEST',      2,   '{"purpose":"Giao tiếp"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '3 days'),
(2,  'APPROVE_POSTING',            'CLASS_REQUEST',      3,   '{"status":"OPEN"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '4 days'),
(18, 'APPROVE_POSTING',            'CLASS_REQUEST',      4,   '{"status":"OPEN"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '8 days'),
(2,  'START_CLASS_REQUEST',        'CLASS_REQUEST',      2,   '{}'::jsonb, '127.0.0.1', NOW() - INTERVAL '2 days'),
(2,  'CLAIM_CLASS_REQUEST',        'CLASS_REQUEST',      16,  '{}'::jsonb, '127.0.0.1', NOW() - INTERVAL '1 day'),
(1,  'ASSIGN_POSTING_STAFF',       'CLASS_REQUEST',      7,   '{"fromStaffId":18,"toStaffId":2}'::jsonb, '127.0.0.1', NOW() - INTERVAL '75 days'),
(4,  'CREATE_CONTRACT',            'CONTRACT',           1,   '{"roomId":1,"classType":"REGULAR"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '61 days'),
(2,  'STAFF_CREATE_CONTRACT',      'CONTRACT',           3,   '{"roomId":32,"classType":"REGULAR"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '82 days'),
(2,  'STAFF_CREATE_CONTRACT',      'CONTRACT',           4,   '{"roomId":33,"classType":"SHORT_TERM"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '63 days'),
(10, 'ACCEPT_CONTRACT',            'CONTRACT',           1,   '{"classId":1,"studentId":5}'::jsonb, '127.0.0.1', NOW() - INTERVAL '58 days'),
(24, 'ACCEPT_CONTRACT',            'CONTRACT',           3,   '{"classId":3,"studentId":25}'::jsonb, '127.0.0.1', NOW() - INTERVAL '79 days'),
(4,  'SUBMIT_TRIAL_REPORT',        'CLASS',              1,   '{"reportId":1,"outcome":"SUCCESS","activated":false}'::jsonb, '127.0.0.1', NOW() - INTERVAL '54 days'),
(7,  'SUBMIT_TRIAL_REPORT',        'CLASS',              13,  '{"reportId":13,"outcome":"FAILED","activated":false}'::jsonb, '127.0.0.1', NOW() - INTERVAL '13 days'),
(2,  'REJECT_TRIAL_SUCCESS_REPORT','CLASS',              19,  '{"reportId":19,"reason":"Cần kiểm tra thêm."}'::jsonb, '127.0.0.1', NOW() - INTERVAL '10 days'),
(2,  'RESOLVE_COMPLAINT',          'COMPLAINT',          1,   '{"caseType":"PARENT_REQUEST","outcome":"CANCELLED"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '8 days'),
(3,  'PAY_REFUND',                 'REFUND',             13,  '{"complaintId":1,"requestedAmount":1000000,"approvedAmount":1000000}'::jsonb, '127.0.0.1', NOW() - INTERVAL '8 days'),
(3,  'PAY_TUTOR_PAYOUT',           'TUTOR_PAYOUT',       1,   '{"amount":1300000}'::jsonb, '127.0.0.1', NOW() - INTERVAL '18 days'),
(3,  'REJECT_REFUND',              'REFUND',             12,  '{"complaintId":4,"reason":"Số tài khoản không khớp tên chủ tài khoản."}'::jsonb, '127.0.0.1', NOW() - INTERVAL '17 days'),
(1,  'UPDATE_FEE_POLICY',          'FEE_POLICY',         3,   '{"classType":"SHORT_TERM","feePercentage":25}'::jsonb, '127.0.0.1', NOW() - INTERVAL '400 days'),
(1,  'UPDATE_CONTRACT_POLICY',     'CONTRACT_POLICY',    1,   '{"version":1}'::jsonb, '127.0.0.1', NOW() - INTERVAL '400 days'),
(2,  'REVIEW_PII_EVENT',           'CHAT_PII_EVENT',     1,   '{}'::jsonb, '127.0.0.1', NOW() - INTERVAL '3 days'),
(4,  'UPLOAD_LESSON_MATERIAL',     'LESSON_MATERIAL',    1,   '{"lessonId":1,"fileType":"PDF"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '49 days'),
(4,  'CREATE_QUIZ',                'QUIZ',               1,   '{"lessonId":1,"totalQuestions":4}'::jsonb, '127.0.0.1', NOW() - INTERVAL '30 days'),
(4,  'ASSIGN_QUIZ',                'QUIZ',               1,   '{"lessonId":1}'::jsonb, '127.0.0.1', NOW() - INTERVAL '25 days'),
(2,  'CANCEL_CLASS_REQUEST',       'CLASS_REQUEST',      12,  '{"reason":"Gia đình thay đổi kế hoạch học tập."}'::jsonb, '127.0.0.1', NOW() - INTERVAL '8 days'),
(2,  'REMATCH_CLASS_REQUEST',      'CLASS_REQUEST',      13,  '{"oldTutorId":8,"reason":"Dạy thử không thành công"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '20 days'),
(2,  'CREATE_COMPLAINT',           'COMPLAINT',          6,   '{"classId":12,"caseType":"TRIAL"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '1 day'),
(18, 'CREATE_ABNORMAL_TRANSACTION','ABNORMAL_TRANSACTION',3,  '{"classId":1,"amount":200000}'::jsonb, '127.0.0.1', NOW() - INTERVAL '3 days'),
(3,  'REJECT_ABNORMAL_TRANSACTION','ABNORMAL_TRANSACTION',4,  '{"reason":"Sao kê không có giao dịch tương ứng."}'::jsonb, '127.0.0.1', NOW() - INTERVAL '5 days'),
(2,  'DISABLE_CHAT_ROOM',          'CHAT_ROOM',          19,  '{"reason":"Phòng trao đổi đã kết thúc."}'::jsonb, '127.0.0.1', NOW() - INTERVAL '60 days'),
(4,  'UPDATE_TUTOR_BANK_ACCOUNT',  'TUTOR',              4,   '{"bankName":"Techcombank (TCB)"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '500 days'),
(18, 'UPDATE_STUDENT_STATUS',      'STUDENT',            38,  '{"oldStatus":"ACTIVE","newStatus":"INACTIVE"}'::jsonb, '127.0.0.1', NOW() - INTERVAL '20 days'),
(2,  'PAYMENT_REMIND',             'PAYMENT',            10,  '{}'::jsonb, '127.0.0.1', NOW() - INTERVAL '2 days');

INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, email, avatar_url, created_at) VALUES
(1, 10, 'GOOGLE', 'google-seed-100000000000000000001', 'parent@englishpath.local', NULL, NOW() - INTERVAL '300 days'),
(2, 22, 'GOOGLE', 'google-seed-100000000000000000002', 'parent2@englishpath.local', NULL, NOW() - INTERVAL '140 days');

INSERT INTO invalidated_token (id, expiry_time) VALUES
('seed-revoked-token-2026-01', (NOW() - INTERVAL '1 day')::timestamp),
('seed-revoked-token-2026-02', (NOW() + INTERVAL '1 day')::timestamp);

-- =====================================================================
-- 19. Đưa các sequence về sau giá trị lớn nhất và dọn hàm seed tạm
-- =====================================================================
DO $$
DECLARE
    t text;
    seq text;
    max_id bigint;
BEGIN
    FOR t IN
        SELECT c.table_name
        FROM information_schema.columns c
        WHERE c.table_schema = 'public'
          AND c.column_name = 'id'
          AND (c.is_identity = 'YES' OR c.column_default LIKE 'nextval(%')
    LOOP
        seq := pg_get_serial_sequence('public.' || t, 'id');
        IF seq IS NOT NULL THEN
            EXECUTE format('SELECT COALESCE(MAX(id), 0) + 1 FROM public.%I', t) INTO max_id;
            PERFORM setval(seq, max_id, false);
        END IF;
    END LOOP;
END;
$$;

DROP FUNCTION IF EXISTS public.seed_render_contract_policy(integer, text, numeric);
DROP FUNCTION IF EXISTS public.seed_policy_segments(text);

-- PostgreSQL database dump complete
