--
-- PostgreSQL database dump
--


-- Dumped from database version 16.14
-- Dumped by pg_dump version 16.14

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

SET SESSION AUTHORIZATION DEFAULT;

ALTER TABLE public.users DISABLE TRIGGER ALL;

INSERT INTO public.users VALUES (1, 'admin', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Nguyen Minh Admin', 'admin@englishpath.local', '0900000001', '1990-01-15', 'MALE', NULL, 'ADMIN', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (2, 'receptionist', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Tran Thu Le Tan', 'receptionist@englishpath.local', '0900000002', '1997-05-20', 'FEMALE', NULL, 'RECEPTIONIST', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (3, 'accountant', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Le Hoang Ke Toan', 'accountant@englishpath.local', '0900000003', '1994-08-12', 'MALE', NULL, 'ACCOUNTANT', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (4, 'tutor', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Pham Ngoc Gia Su', 'tutor@englishpath.local', '0900000004', '1999-03-08', 'FEMALE', NULL, 'TUTOR', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (5, 'student', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Do Anh Hoc Sinh', 'student@englishpath.local', '0900000005', '2010-09-10', 'MALE', NULL, 'STUDENT', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (6, 'tutor2', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Vu Thi Gia Su Hai', 'tutor2@englishpath.local', '0900000006', '1996-11-22', 'FEMALE', NULL, 'TUTOR', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (7, 'tutor3', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Nguyen Minh Anh', 'tutor3@englishpath.local', '0900000007', '1998-02-14', 'FEMALE', NULL, 'TUTOR', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (8, 'tutor4', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Tran Quoc Bao', 'tutor4@englishpath.local', '0900000008', '1995-07-30', 'MALE', NULL, 'TUTOR', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (9, 'tutor5', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Le Thu Ha', 'tutor5@englishpath.local', '0900000009', '2000-12-05', 'FEMALE', NULL, 'TUTOR', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.users ENABLE TRIGGER ALL;

--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.audit_logs DISABLE TRIGGER ALL;

INSERT INTO public.audit_logs VALUES (1, 2, 'APPROVE_TUTOR', 'TUTOR', 4, '{"profileStatus": "ACTIVE"}', '127.0.0.1', '2026-09-20 02:00:00+00');
INSERT INTO public.audit_logs VALUES (2, 3, 'APPROVE_PAYMENT', 'PAYMENT', 1, '{"receivedAmount": 960000}', '127.0.0.1', '2026-10-01 07:30:00+00');
INSERT INTO public.audit_logs VALUES (3, 3, 'PAY_REFUND', 'REFUND', 1, '{"approvedAmount": 300000}', '127.0.0.1', '2026-10-15 09:00:00+00');


ALTER TABLE public.audit_logs ENABLE TRIGGER ALL;

--
-- Data for Name: parents; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.parents DISABLE TRIGGER ALL;

INSERT INTO public.parents VALUES (1, 'Do Van Phu Huynh', '0911000001', 'parent.sample@englishpath.local', '123 Nguyen Trai, Thanh Xuan, Ha Noi', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', NULL, NULL, NULL, NULL, NULL);


ALTER TABLE public.parents ENABLE TRIGGER ALL;

--
-- Data for Name: students; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.students DISABLE TRIGGER ALL;

INSERT INTO public.students VALUES (5, 1, 'THPT Viet Duc', 'Lop 10', 'Cung co ngu phap va dat IELTS 6.5', 1000, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.students ENABLE TRIGGER ALL;

--
-- Data for Name: class_requests; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.class_requests DISABLE TRIGGER ALL;

INSERT INTO public.class_requests VALUES (1, 1, 5, 'Luyen IELTS tu 5.0 len 6.5, tap trung Speaking va Grammar.', 'ONLINE', 300000, '2 buoi/tuan, toi thu 3 va thu 6', 'Gia su IELTS 7.5 tro len, co kinh nghiem day THPT.', 'MATCHED', NULL, NULL, 2, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', NULL, 40.00, NULL, NULL, NULL, NULL, 'STAFF', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO public.class_requests VALUES (2, 1, 5, 'Luyen IELTS tu 5.0 len 6.5, tap trung Speaking va Grammar.', 'ONLINE', 300000, '2 buoi/tuan, toi thu 3 va thu 6', 'Gia su IELTS 7.5 tro len, co kinh nghiem day THPT.', 'OPEN', NULL, NULL, 2, '2026-11-29 02:24:36.325022+00', '2026-11-29 02:24:36.325022+00', NULL, 40.00, NULL, NULL, NULL, NULL, 'STAFF', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);


ALTER TABLE public.class_requests ENABLE TRIGGER ALL;

--
-- Data for Name: storage_tiers; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.storage_tiers DISABLE TRIGGER ALL;

INSERT INTO public.storage_tiers VALUES (1, 'FREE', 'Miễn phí', 1073741824, true, false);
INSERT INTO public.storage_tiers VALUES (2, 'PRO', 'Pro', 10737418240, false, true);
INSERT INTO public.storage_tiers VALUES (3, 'PREMIUM', 'Premium', 53687091200, false, true);


ALTER TABLE public.storage_tiers ENABLE TRIGGER ALL;

--
-- Data for Name: tutors; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.tutors DISABLE TRIGGER ALL;

INSERT INTO public.tutors VALUES (4, 'Cau Giay, Ha Noi', 'Dai hoc Ngoai ngu - DHQGHN', 'GRADUATED', 'Gia su tieng Anh giao tiep va luyen thi IELTS.', 'https://www.youtube.com/watch?v=sample', 'ACTIVE', NULL, 2, '2026-09-20 02:00:00+00', '2026-11-29 02:24:36.250505+00', 'Nam Dinh', '2026-09-19 13:00:00+00', true, 1, NULL, NULL, NULL, NULL, NULL);
INSERT INTO public.tutors VALUES (6, 'Dong Da, Ha Noi', 'Dai hoc Su pham Ha Noi', 'LECTURER', 'Giang vien tieng Anh, chuyen luyen giao tiep va TOEIC cho nguoi di lam.', 'https://www.youtube.com/watch?v=sample2', 'ACTIVE', NULL, 2, '2026-10-05 02:00:00+00', '2026-11-29 02:24:36.250505+00', 'Thanh Hoa', '2026-10-04 13:00:00+00', true, 1, NULL, NULL, NULL, NULL, NULL);
INSERT INTO public.tutors VALUES (7, 'Ba Dinh, Ha Noi', 'Dai hoc Ngoai thuong', 'GRADUATED', 'Gia su IELTS va tieng Anh hoc thuat cho hoc sinh, sinh vien.', 'https://www.youtube.com/watch?v=sample3', 'ACTIVE', NULL, 2, '2026-10-10 02:00:00+00', '2026-11-29 02:24:36.250505+00', 'Hai Phong', '2026-10-09 13:00:00+00', true, 1, NULL, NULL, NULL, NULL, NULL);
INSERT INTO public.tutors VALUES (8, 'Thanh Xuan, Ha Noi', 'Dai hoc Kinh te Quoc dan', 'GRADUATED', 'Chuyen day tieng Anh giao tiep va tieng Anh cho nguoi di lam.', 'https://www.youtube.com/watch?v=sample4', 'ACTIVE', NULL, 2, '2026-10-15 02:00:00+00', '2026-11-29 02:24:36.250505+00', 'Nghe An', '2026-10-14 13:00:00+00', true, 1, NULL, NULL, NULL, NULL, NULL);
INSERT INTO public.tutors VALUES (9, 'Hai Ba Trung, Ha Noi', 'Dai hoc Su pham Ha Noi', 'STUDENT', 'Sinh vien su pham Anh, nhan day ngu phap va tieng Anh THCS.', 'https://www.youtube.com/watch?v=sample5', 'ACTIVE', NULL, 2, '2026-10-20 02:00:00+00', '2026-11-29 02:24:36.250505+00', 'Thai Binh', '2026-10-19 13:00:00+00', true, 1, NULL, NULL, NULL, NULL, NULL);


ALTER TABLE public.tutors ENABLE TRIGGER ALL;

--
-- Data for Name: class_applications; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.class_applications DISABLE TRIGGER ALL;

INSERT INTO public.class_applications VALUES (1, 1, 4, 'Toi co 4 nam kinh nghiem luyen thi IELTS cho hoc sinh THPT.', 'SELECTED', '2026-09-22 12:30:00+00');


ALTER TABLE public.class_applications ENABLE TRIGGER ALL;

--
-- Data for Name: chat_rooms; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.chat_rooms DISABLE TRIGGER ALL;



ALTER TABLE public.chat_rooms ENABLE TRIGGER ALL;

--
-- Data for Name: chat_outbox; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.chat_outbox DISABLE TRIGGER ALL;



ALTER TABLE public.chat_outbox ENABLE TRIGGER ALL;

--
-- Data for Name: chat_pii_events; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.chat_pii_events DISABLE TRIGGER ALL;



ALTER TABLE public.chat_pii_events ENABLE TRIGGER ALL;

--
-- Data for Name: chat_room_assignments; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.chat_room_assignments DISABLE TRIGGER ALL;



ALTER TABLE public.chat_room_assignments ENABLE TRIGGER ALL;

--
-- Data for Name: contracts; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.contracts DISABLE TRIGGER ALL;



ALTER TABLE public.contracts ENABLE TRIGGER ALL;

--
-- Data for Name: classes; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.classes DISABLE TRIGGER ALL;

INSERT INTO public.classes VALUES (1, 1, 4, 5, 'IELTS 6.5 - Anh Hoc Sinh', 'ACTIVE', 'ONLINE', '2026-10-01', 300000, 'Hoc sinh cham chi, can cai thien phan xa Speaking.', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', NULL, '2026-09-25', '19:00:00', '20:00:00', 'ONLINE', 'https://meet.google.com/sample-trial', NULL, NULL, NULL, NULL, NULL);


ALTER TABLE public.classes ENABLE TRIGGER ALL;

--
-- Data for Name: class_chat_rooms; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.class_chat_rooms DISABLE TRIGGER ALL;



ALTER TABLE public.class_chat_rooms ENABLE TRIGGER ALL;

--
-- Data for Name: class_request_events; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.class_request_events DISABLE TRIGGER ALL;



ALTER TABLE public.class_request_events ENABLE TRIGGER ALL;

--
-- Data for Name: class_schedules; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.class_schedules DISABLE TRIGGER ALL;

INSERT INTO public.class_schedules VALUES (2, 1, 5, '19:00:00', '20:30:00', '2026-10-01', NULL);
INSERT INTO public.class_schedules VALUES (1, 1, 2, '19:00:00', '20:30:00', '2026-10-01', NULL);


ALTER TABLE public.class_schedules ENABLE TRIGGER ALL;

--
-- Data for Name: class_skills; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.class_skills DISABLE TRIGGER ALL;

INSERT INTO public.class_skills VALUES (1, 1, 'Past Simple', 'Sử dụng thì quá khứ đơn trong câu kể và câu hỏi.', 'ACTIVE', 4, '2026-12-12 09:48:31.849183+00', '2026-12-12 09:48:31.849183+00');
INSERT INTO public.class_skills VALUES (2, 1, 'Travel Vocabulary', 'Từ vựng thông dụng về chuyến đi, phương tiện và nơi lưu trú.', 'ACTIVE', 4, '2026-12-12 09:48:31.849183+00', '2026-12-12 09:48:31.849183+00');


ALTER TABLE public.class_skills ENABLE TRIGGER ALL;

--
-- Data for Name: complaints; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.complaints DISABLE TRIGGER ALL;

INSERT INTO public.complaints VALUES (1, 1, 'Do Van Phu Huynh', '0911000001', 'PARENT', 'REFUND', 'De nghi hoan mot phan hoc phi do thay doi lich hoc.', 'RESOLVED', 'Da hoan 300000 VND theo thoa thuan.', 2, 3, '2026-10-15 09:00:00+00', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', 1, NULL, NULL, NULL, NULL, NULL);


ALTER TABLE public.complaints ENABLE TRIGGER ALL;

--
-- Data for Name: complaint_attachments; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.complaint_attachments DISABLE TRIGGER ALL;

INSERT INTO public.complaint_attachments VALUES (1, 1, 'http://localhost:9000/englishpath/sample/complaint-evidence.jpg', 'complaint-evidence.jpg', 2, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.complaint_attachments ENABLE TRIGGER ALL;

--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.payments DISABLE TRIGGER ALL;



ALTER TABLE public.payments ENABLE TRIGGER ALL;

--
-- Data for Name: disbursements; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.disbursements DISABLE TRIGGER ALL;



ALTER TABLE public.disbursements ENABLE TRIGGER ALL;

--
-- Data for Name: employees; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.employees DISABLE TRIGGER ALL;

INSERT INTO public.employees VALUES (1, 'NV-0001', '2024-01-02');
INSERT INTO public.employees VALUES (2, 'NV-0002', '2025-02-10');
INSERT INTO public.employees VALUES (3, 'NV-0003', '2025-03-15');


ALTER TABLE public.employees ENABLE TRIGGER ALL;

--
-- Data for Name: invalidated_token; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.invalidated_token DISABLE TRIGGER ALL;



ALTER TABLE public.invalidated_token ENABLE TRIGGER ALL;

--
-- Data for Name: lessons; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.lessons DISABLE TRIGGER ALL;

INSERT INTO public.lessons VALUES (1, 1, 'Buoi hoc thu', 'PUBLISHED', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.lessons VALUES (2, 1, 'Past Simple va Travel Vocabulary', 'PUBLISHED', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.lessons ENABLE TRIGGER ALL;

--
-- Data for Name: lesson_materials; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.lesson_materials DISABLE TRIGGER ALL;

INSERT INTO public.lesson_materials VALUES (1, 2, 4, 'past-simple-travel.pdf', 'http://localhost:9000/englishpath/sample/past-simple-travel.pdf', 'PDF', 245760, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.lesson_materials ENABLE TRIGGER ALL;

--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.notifications DISABLE TRIGGER ALL;

INSERT INTO public.notifications VALUES (1, 5, 'Co quiz moi can on tap', 'Hay xem lai cau sai ve Travel Vocabulary.', '/student/quizzes/1', 'QUIZ', 1, false, '2026-11-29 02:24:36.250505+00');
INSERT INTO public.notifications VALUES (2, 4, 'Khoan phi da duoc xac nhan', 'Ke toan da xac nhan phi nhan lop.', '/tutor/payments/1', 'PAYMENT', 1, true, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.notifications ENABLE TRIGGER ALL;

--
-- Data for Name: oauth_accounts; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.oauth_accounts DISABLE TRIGGER ALL;



ALTER TABLE public.oauth_accounts ENABLE TRIGGER ALL;

--
-- Data for Name: payment_transactions; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.payment_transactions DISABLE TRIGGER ALL;



ALTER TABLE public.payment_transactions ENABLE TRIGGER ALL;

--
-- Data for Name: payment_transaction_events; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.payment_transaction_events DISABLE TRIGGER ALL;



ALTER TABLE public.payment_transaction_events ENABLE TRIGGER ALL;

--
-- Data for Name: platform_fee_policies; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.platform_fee_policies DISABLE TRIGGER ALL;

INSERT INTO public.platform_fee_policies VALUES (1, 'SHORT_TERM', 25.00, '1999-12-31 17:00:00+00', true, NULL, '2026-11-29 02:24:37.253265+00');
INSERT INTO public.platform_fee_policies VALUES (2, 'REGULAR', 35.00, '1999-12-31 17:00:00+00', true, NULL, '2026-11-29 02:24:37.253265+00');


ALTER TABLE public.platform_fee_policies ENABLE TRIGGER ALL;

--
-- Data for Name: contract_schedule_slots; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.contract_schedule_slots DISABLE TRIGGER ALL;



ALTER TABLE public.contract_schedule_slots ENABLE TRIGGER ALL;

--
-- Data for Name: quizzes; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.quizzes DISABLE TRIGGER ALL;

INSERT INTO public.quizzes VALUES (1, 2, 'Quiz Past Simple va Travel', 'ASSIGNED', 'AI_DIRECT', 2, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', NULL, NULL);


ALTER TABLE public.quizzes ENABLE TRIGGER ALL;

--
-- Data for Name: quiz_attempts; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.quiz_attempts DISABLE TRIGGER ALL;

INSERT INTO public.quiz_attempts VALUES (1, 1, 5, '2026-10-07 13:00:00+00', '2026-10-07 13:02:00+00', 'COMPLETED', 1, 2, 0);


ALTER TABLE public.quiz_attempts ENABLE TRIGGER ALL;

--
-- Data for Name: quiz_questions; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.quiz_questions DISABLE TRIGGER ALL;

INSERT INTO public.quiz_questions VALUES (1, 1, 1, 'She ___ to Da Nang last summer.', 'go', 'goes', 'went', 'gone', 'C', 'Last summer la dau hieu cua thi qua khu don; go co dang qua khu la went.', 'A2', '2026-11-29 02:24:36.250505+00', 1);
INSERT INTO public.quiz_questions VALUES (2, 1, 2, 'Which word means a place where tourists stay overnight?', 'Accommodation', 'Destination', 'Luggage', 'Departure', 'A', 'Accommodation means a place to stay, such as a hotel or hostel.', 'B1', '2026-11-29 02:24:36.250505+00', 2);


ALTER TABLE public.quiz_questions ENABLE TRIGGER ALL;

--
-- Data for Name: quiz_answers; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.quiz_answers DISABLE TRIGGER ALL;

INSERT INTO public.quiz_answers VALUES (1, 1, 5, 'C', true, 1000, 1016, 16, NULL, 0, 2.50, '2026-10-07 13:00:00+00', NULL, NULL, NULL, 1);
INSERT INTO public.quiz_answers VALUES (2, 2, 5, 'C', false, 1016, 1000, -16, '2026-10-23 13:00:00+00', 0, 2.30, '2026-10-07 13:02:00+00', NULL, NULL, NULL, 1);


ALTER TABLE public.quiz_answers ENABLE TRIGGER ALL;

--
-- Data for Name: review_decks; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.review_decks DISABLE TRIGGER ALL;

INSERT INTO public.review_decks VALUES (1, 5, 'Câu sai tự động', true, '2026-11-29 02:24:37.196268+00');


ALTER TABLE public.review_decks ENABLE TRIGGER ALL;

--
-- Data for Name: review_cards; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.review_cards DISABLE TRIGGER ALL;

INSERT INTO public.review_cards VALUES (1, 5, 'Which word means a place where tourists stay overnight?', 'Accommodation', 'Destination', 'Luggage', 'Departure', 'A', 'Accommodation means a place to stay, such as a hotel or hostel.', 'Travel Vocabulary', 'B1', '2026-12-12 09:48:39.533315+00', 0, NULL, NULL, NULL, '2026-11-29 02:24:37.08573+00', 1, 2.50, 0, 0);


ALTER TABLE public.review_cards ENABLE TRIGGER ALL;

--
-- Data for Name: rocket_chat_accounts; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.rocket_chat_accounts DISABLE TRIGGER ALL;



ALTER TABLE public.rocket_chat_accounts ENABLE TRIGGER ALL;

--
-- Data for Name: schedule_exceptions; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.schedule_exceptions DISABLE TRIGGER ALL;



ALTER TABLE public.schedule_exceptions ENABLE TRIGGER ALL;

--
-- Data for Name: spaced_repetition_reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.spaced_repetition_reviews DISABLE TRIGGER ALL;



ALTER TABLE public.spaced_repetition_reviews ENABLE TRIGGER ALL;

--
-- Data for Name: student_settings; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.student_settings DISABLE TRIGGER ALL;



ALTER TABLE public.student_settings ENABLE TRIGGER ALL;

--
-- Data for Name: teaching_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.teaching_logs DISABLE TRIGGER ALL;

INSERT INTO public.teaching_logs VALUES (1, 1, '2026-09-25', '19:00:00', '20:00:00', 'Danh gia trinh do dau vao va muc tieu IELTS.', 'Hoan thanh bai kiem tra ngu phap dau vao.', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.teaching_logs VALUES (2, 1, '2026-10-06', '19:00:00', '20:30:00', 'On tap thi qua khu don va tu vung chu de du lich.', 'Lam quiz va viet doan van 120 tu ve chuyen di gan nhat.', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.teaching_logs ENABLE TRIGGER ALL;

--
-- Data for Name: trial_reports; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.trial_reports DISABLE TRIGGER ALL;



ALTER TABLE public.trial_reports ENABLE TRIGGER ALL;

--
-- Data for Name: trial_report_tasks; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.trial_report_tasks DISABLE TRIGGER ALL;



ALTER TABLE public.trial_report_tasks ENABLE TRIGGER ALL;

--
-- Data for Name: trial_report_task_histories; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.trial_report_task_histories DISABLE TRIGGER ALL;



ALTER TABLE public.trial_report_task_histories ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_availabilities; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.tutor_availabilities DISABLE TRIGGER ALL;

INSERT INTO public.tutor_availabilities VALUES (1, 4, 2, 'EVENING');
INSERT INTO public.tutor_availabilities VALUES (2, 4, 5, 'EVENING');
INSERT INTO public.tutor_availabilities VALUES (3, 4, 7, 'MORNING');
INSERT INTO public.tutor_availabilities VALUES (4, 6, 1, 'AFTERNOON');
INSERT INTO public.tutor_availabilities VALUES (5, 6, 3, 'AFTERNOON');
INSERT INTO public.tutor_availabilities VALUES (6, 6, 6, 'MORNING');
INSERT INTO public.tutor_availabilities VALUES (7, 7, 2, 'EVENING');
INSERT INTO public.tutor_availabilities VALUES (8, 7, 4, 'EVENING');
INSERT INTO public.tutor_availabilities VALUES (9, 8, 1, 'EVENING');
INSERT INTO public.tutor_availabilities VALUES (10, 8, 6, 'AFTERNOON');
INSERT INTO public.tutor_availabilities VALUES (11, 9, 3, 'AFTERNOON');
INSERT INTO public.tutor_availabilities VALUES (12, 9, 7, 'MORNING');


ALTER TABLE public.tutor_availabilities ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_credentials; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.tutor_credentials DISABLE TRIGGER ALL;

INSERT INTO public.tutor_credentials VALUES (1, 4, 'CERTIFICATE', 'IELTS', '8.0', 'Chung chi IELTS Academic', '2025-06-15', 'http://localhost:9000/englishpath/sample/ielts-certificate.pdf', true, 2, '2026-09-20 02:00:00+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.tutor_credentials VALUES (2, 6, 'CERTIFICATE', 'TOEIC', '990', 'Chung chi TOEIC Listening & Reading', '2024-11-20', 'http://localhost:9000/englishpath/sample/toeic-certificate.pdf', true, 2, '2026-10-05 02:00:00+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.tutor_credentials VALUES (3, 7, 'CERTIFICATE', 'IELTS', '8.5', 'Chung chi IELTS Academic', '2025-03-10', 'http://localhost:9000/englishpath/sample/ielts-certificate-2.pdf', true, 2, '2026-10-10 02:00:00+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.tutor_credentials VALUES (4, 8, 'CERTIFICATE', 'TESOL', NULL, 'Chung chi giang day tieng Anh TESOL', '2024-08-20', 'http://localhost:9000/englishpath/sample/tesol-certificate.pdf', true, 2, '2026-10-15 02:00:00+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.tutor_credentials VALUES (5, 9, 'CERTIFICATE', 'TOEIC', '850', 'Chung chi TOEIC Listening & Reading', '2025-01-15', 'http://localhost:9000/englishpath/sample/toeic-certificate-2.pdf', true, 2, '2026-10-20 02:00:00+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.tutor_credentials ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_experiences; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.tutor_experiences DISABLE TRIGGER ALL;



ALTER TABLE public.tutor_experiences ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_prices; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.tutor_prices DISABLE TRIGGER ALL;

INSERT INTO public.tutor_prices VALUES (1, 4, 'ONLINE', 300000, 'IELTS');
INSERT INTO public.tutor_prices VALUES (2, 4, 'AT_HOME', 400000, 'IELTS');
INSERT INTO public.tutor_prices VALUES (3, 6, 'ONLINE', 250000, 'TOEIC');
INSERT INTO public.tutor_prices VALUES (4, 6, 'AT_HOME', 350000, 'TOEIC');
INSERT INTO public.tutor_prices VALUES (5, 7, 'ONLINE', 300000, 'IELTS');
INSERT INTO public.tutor_prices VALUES (6, 7, 'AT_HOME', 400000, 'IELTS');
INSERT INTO public.tutor_prices VALUES (7, 8, 'ONLINE', 250000, 'GENERAL_ENGLISH');
INSERT INTO public.tutor_prices VALUES (8, 8, 'AT_HOME', 350000, 'GENERAL_ENGLISH');
INSERT INTO public.tutor_prices VALUES (9, 9, 'ONLINE', 200000, 'GRAMMAR');
INSERT INTO public.tutor_prices VALUES (10, 9, 'AT_HOME', 300000, 'GRAMMAR');


ALTER TABLE public.tutor_prices ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_service_areas; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.tutor_service_areas DISABLE TRIGGER ALL;

INSERT INTO public.tutor_service_areas VALUES (1, 4, 'Ha Noi', 'Cau Giay');
INSERT INTO public.tutor_service_areas VALUES (2, 4, 'Ha Noi', 'Thanh Xuan');
INSERT INTO public.tutor_service_areas VALUES (3, 6, 'Ha Noi', 'Dong Da');
INSERT INTO public.tutor_service_areas VALUES (4, 6, 'Ha Noi', 'Ba Dinh');
INSERT INTO public.tutor_service_areas VALUES (5, 7, 'Ha Noi', 'Ba Dinh');
INSERT INTO public.tutor_service_areas VALUES (6, 7, 'Ha Noi', 'Hoan Kiem');
INSERT INTO public.tutor_service_areas VALUES (7, 8, 'Ha Noi', 'Thanh Xuan');
INSERT INTO public.tutor_service_areas VALUES (8, 8, 'Ha Noi', 'Cau Giay');
INSERT INTO public.tutor_service_areas VALUES (9, 9, 'Ha Noi', 'Hai Ba Trung');
INSERT INTO public.tutor_service_areas VALUES (10, 9, 'Ha Noi', 'Hoang Mai');


ALTER TABLE public.tutor_service_areas ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_specialties; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.tutor_specialties DISABLE TRIGGER ALL;

INSERT INTO public.tutor_specialties VALUES (1, 4, 'IELTS Speaking', 'THPT', 1, true, 2, '2026-09-20 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (2, 4, 'Tieng Anh Giao tiep', 'Nguoi di lam', 1, true, 2, '2026-09-20 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (3, 6, 'TOEIC', 'Nguoi di lam', 2, true, 2, '2026-10-05 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (4, 6, 'Tieng Anh Giao tiep', 'Nguoi di lam', NULL, false, NULL, NULL);
INSERT INTO public.tutor_specialties VALUES (5, 7, 'IELTS Writing', 'THPT', 3, true, 2, '2026-10-10 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (6, 7, 'Tieng Anh Hoc thuat', 'Dai hoc', 3, true, 2, '2026-10-10 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (7, 8, 'Tieng Anh Giao tiep', 'Nguoi di lam', 4, true, 2, '2026-10-15 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (8, 8, 'Business English', 'Nguoi di lam', 4, true, 2, '2026-10-15 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (9, 9, 'Ngu Phap Tieng Anh', 'THCS', 5, true, 2, '2026-10-20 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (10, 9, 'Tieng Anh Co ban', 'THCS', 5, true, 2, '2026-10-20 02:00:00+00');


ALTER TABLE public.tutor_specialties ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_storage_subscriptions; Type: TABLE DATA; Schema: public; Owner: postgres
--

ALTER TABLE public.tutor_storage_subscriptions DISABLE TRIGGER ALL;



ALTER TABLE public.tutor_storage_subscriptions ENABLE TRIGGER ALL;

--
-- Name: audit_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.audit_logs_id_seq', 3, true);


--
-- Name: chat_outbox_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chat_outbox_id_seq', 1, false);


--
-- Name: chat_pii_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chat_pii_events_id_seq', 1, false);


--
-- Name: chat_room_assignments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chat_room_assignments_id_seq', 1, false);


--
-- Name: chat_rooms_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chat_rooms_id_seq', 1, false);


--
-- Name: class_applications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.class_applications_id_seq', 1, true);


--
-- Name: class_request_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.class_request_events_id_seq', 1, false);


--
-- Name: class_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.class_requests_id_seq', 2, true);


--
-- Name: class_schedules_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.class_schedules_id_seq', 2, true);


--
-- Name: class_skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.class_skills_id_seq', 2, true);


--
-- Name: classes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.classes_id_seq', 1, true);


--
-- Name: complaint_attachments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.complaint_attachments_id_seq', 1, true);


--
-- Name: complaints_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.complaints_id_seq', 1, true);


--
-- Name: disbursements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.disbursements_id_seq', 1, true);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.notifications_id_seq', 2, true);


--
-- Name: oauth_accounts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.oauth_accounts_id_seq', 1, false);


--
-- Name: parents_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.parents_id_seq', 1, true);


--
-- Name: payment_transaction_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.payment_transaction_events_id_seq', 1, false);


--
-- Name: payment_transactions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.payment_transactions_id_seq', 1, false);


--
-- Name: payments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.payments_id_seq', 2, true);


--
-- Name: platform_fee_policies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.platform_fee_policies_id_seq', 2, true);


--
-- Name: contracts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.contracts_id_seq', 1, false);


--
-- Name: quiz_answers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_answers_id_seq', 2, true);


--
-- Name: quiz_attempts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_attempts_id_seq', 1, false);


--
-- Name: quiz_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quiz_questions_id_seq', 2, true);


--
-- Name: quizzes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.quizzes_id_seq', 1, true);


--
-- Name: review_cards_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.review_cards_id_seq', 1, true);


--
-- Name: review_decks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.review_decks_id_seq', 1, true);


--
-- Name: session_exceptions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.session_exceptions_id_seq', 1, false);


--
-- Name: session_materials_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.session_materials_id_seq', 1, true);


--
-- Name: sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.sessions_id_seq', 2, true);


--
-- Name: spaced_repetition_reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.spaced_repetition_reviews_id_seq', 1, false);


--
-- Name: storage_tiers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.storage_tiers_id_seq', 3, true);


--
-- Name: teaching_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teaching_logs_id_seq', 2, true);


--
-- Name: trial_report_task_histories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.trial_report_task_histories_id_seq', 1, false);


--
-- Name: trial_report_tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.trial_report_tasks_id_seq', 1, false);


--
-- Name: trial_reports_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.trial_reports_id_seq', 1, false);


--
-- Name: tutor_availabilities_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tutor_availabilities_id_seq', 12, true);


--
-- Name: tutor_credentials_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tutor_credentials_id_seq', 5, true);


--
-- Name: tutor_experiences_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tutor_experiences_id_seq', 1, false);


--
-- Name: tutor_prices_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tutor_prices_id_seq', 10, true);


--
-- Name: tutor_service_areas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tutor_service_areas_id_seq', 10, true);


--
-- Name: tutor_specialties_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tutor_specialties_id_seq', 10, true);


--
-- Name: tutor_storage_subscriptions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tutor_storage_subscriptions_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 9, true);


--
-- PostgreSQL database dump complete
--


