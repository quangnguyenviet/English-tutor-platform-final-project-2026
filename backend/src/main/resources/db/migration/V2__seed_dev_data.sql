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
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

SET SESSION AUTHORIZATION DEFAULT;

ALTER TABLE public.users DISABLE TRIGGER ALL;

INSERT INTO public.users VALUES (1, 'admin', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Nguyen Minh Admin', 'admin@englishpath.local', '0900000001', '1990-01-15', 'MALE', NULL, 'ADMIN', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (2, 'receptionist', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Tran Thu Le Tan', 'receptionist@englishpath.local', '0900000002', '1997-05-20', 'FEMALE', NULL, 'RECEPTIONIST', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (3, 'accountant', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Le Hoang Ke Toan', 'accountant@englishpath.local', '0900000003', '1994-08-12', 'MALE', NULL, 'ACCOUNTANT', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (4, 'tutor', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Pham Ngoc Gia Su', 'tutor@englishpath.local', '0900000004', '1999-03-08', 'FEMALE', NULL, 'TUTOR', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.users VALUES (5, 'student', '$2a$10$X1gIwy20S../Q.pBpFVTMO5HLhnfX13AtCwouq5CpRo5sQ/sHuwZK', 'Do Anh Hoc Sinh', 'student@englishpath.local', '0900000005', '2010-09-10', 'MALE', NULL, 'STUDENT', 'ACTIVE', false, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.users ENABLE TRIGGER ALL;

--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.audit_logs DISABLE TRIGGER ALL;

INSERT INTO public.audit_logs VALUES (1, 2, 'APPROVE_TUTOR', 'TUTOR', 4, '{"profileStatus": "ACTIVE"}', '127.0.0.1', '2026-09-20 02:00:00+00');
INSERT INTO public.audit_logs VALUES (2, 3, 'APPROVE_PAYMENT', 'PAYMENT', 1, '{"receivedAmount": 960000}', '127.0.0.1', '2026-10-01 07:30:00+00');
INSERT INTO public.audit_logs VALUES (3, 3, 'PAY_REFUND', 'REFUND', 1, '{"approvedAmount": 300000}', '127.0.0.1', '2026-10-15 09:00:00+00');


ALTER TABLE public.audit_logs ENABLE TRIGGER ALL;

--
-- Data for Name: parents; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.parents DISABLE TRIGGER ALL;

INSERT INTO public.parents VALUES (1, 'Do Van Phu Huynh', '0911000001', 'parent.sample@englishpath.local', '123 Nguyen Trai, Thanh Xuan, Ha Noi', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', NULL, NULL, NULL, NULL, NULL);


ALTER TABLE public.parents ENABLE TRIGGER ALL;

--
-- Data for Name: students; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.students DISABLE TRIGGER ALL;

INSERT INTO public.students VALUES (5, 1, 'THPT Viet Duc', 'Lop 10', 'Cung co ngu phap va dat IELTS 6.5', 1000, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.students ENABLE TRIGGER ALL;

--
-- Data for Name: class_requests; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.class_requests DISABLE TRIGGER ALL;

INSERT INTO public.class_requests VALUES (1, 1, 5, 'Luyen IELTS tu 5.0 len 6.5, tap trung Speaking va Grammar.', 'ONLINE', 300000, '2 buoi/tuan, toi thu 3 va thu 6', 'Gia su IELTS 7.5 tro len, co kinh nghiem day THPT.', 'MATCHED', NULL, NULL, 2, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', NULL, 40.00, NULL, NULL, NULL, NULL, 'STAFF', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO public.class_requests VALUES (2, 1, 5, 'Luyen IELTS tu 5.0 len 6.5, tap trung Speaking va Grammar.', 'ONLINE', 300000, '2 buoi/tuan, toi thu 3 va thu 6', 'Gia su IELTS 7.5 tro len, co kinh nghiem day THPT.', 'OPEN', NULL, NULL, 2, '2026-11-29 02:24:36.325022+00', '2026-11-29 02:24:36.325022+00', NULL, 40.00, NULL, NULL, NULL, NULL, 'STAFF', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);


ALTER TABLE public.class_requests ENABLE TRIGGER ALL;

--
-- Data for Name: storage_tiers; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.storage_tiers DISABLE TRIGGER ALL;

INSERT INTO public.storage_tiers VALUES (1, 'FREE', 'Miễn phí', 1073741824, true, false);
INSERT INTO public.storage_tiers VALUES (2, 'PRO', 'Pro', 10737418240, false, true);
INSERT INTO public.storage_tiers VALUES (3, 'PREMIUM', 'Premium', 53687091200, false, true);


ALTER TABLE public.storage_tiers ENABLE TRIGGER ALL;

--
-- Data for Name: tutors; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutors DISABLE TRIGGER ALL;

INSERT INTO public.tutors VALUES (4, 'Cau Giay, Ha Noi', 'Dai hoc Ngoai ngu - DHQGHN', 'GRADUATED', 4, 'Gia su tieng Anh giao tiep va luyen thi IELTS.', 'https://www.youtube.com/watch?v=sample', 'ACTIVE', NULL, 2, '2026-09-20 02:00:00+00', '2026-11-29 02:24:36.250505+00', 'Nam Dinh', '2026-09-19 13:00:00+00', true, 1, NULL);


ALTER TABLE public.tutors ENABLE TRIGGER ALL;

--
-- Data for Name: class_applications; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.class_applications DISABLE TRIGGER ALL;

INSERT INTO public.class_applications VALUES (1, 1, 4, 'Toi co 4 nam kinh nghiem luyen thi IELTS cho hoc sinh THPT.', 'SELECTED', '2026-09-22 12:30:00+00');


ALTER TABLE public.class_applications ENABLE TRIGGER ALL;

--
-- Data for Name: chat_rooms; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.chat_rooms DISABLE TRIGGER ALL;



ALTER TABLE public.chat_rooms ENABLE TRIGGER ALL;

--
-- Data for Name: chat_outbox; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.chat_outbox DISABLE TRIGGER ALL;



ALTER TABLE public.chat_outbox ENABLE TRIGGER ALL;

--
-- Data for Name: chat_pii_events; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.chat_pii_events DISABLE TRIGGER ALL;



ALTER TABLE public.chat_pii_events ENABLE TRIGGER ALL;

--
-- Data for Name: proposal_messages; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.proposal_messages DISABLE TRIGGER ALL;



ALTER TABLE public.proposal_messages ENABLE TRIGGER ALL;

--
-- Data for Name: classes; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.classes DISABLE TRIGGER ALL;

INSERT INTO public.classes VALUES (1, 1, 4, 5, 'IELTS 6.5 - Anh Hoc Sinh', 'ACTIVE', 'ONLINE', '2026-10-01', 300000, 'Hoc sinh cham chi, can cai thien phan xa Speaking.', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', NULL, '2026-09-25', '19:00:00', '20:00:00', 'ONLINE', 'https://meet.google.com/sample-trial', NULL, NULL, NULL, NULL, NULL);


ALTER TABLE public.classes ENABLE TRIGGER ALL;

--
-- Data for Name: class_schedules; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.class_schedules DISABLE TRIGGER ALL;

INSERT INTO public.class_schedules VALUES (2, 1, 5, '19:00:00', '20:30:00', '2026-10-01', NULL);
INSERT INTO public.class_schedules VALUES (1, 1, 2, '19:00:00', '20:30:00', '2026-10-01', NULL);


ALTER TABLE public.class_schedules ENABLE TRIGGER ALL;

--
-- Data for Name: complaints; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.complaints DISABLE TRIGGER ALL;

INSERT INTO public.complaints VALUES (1, 1, 'Do Van Phu Huynh', '0911000001', 'PARENT', 'REFUND', 'De nghi hoan mot phan hoc phi do thay doi lich hoc.', 'RESOLVED', 'Da hoan 300000 VND theo thoa thuan.', 2, 3, '2026-10-15 09:00:00+00', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00', 1, NULL);


ALTER TABLE public.complaints ENABLE TRIGGER ALL;

--
-- Data for Name: complaint_attachments; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.complaint_attachments DISABLE TRIGGER ALL;

INSERT INTO public.complaint_attachments VALUES (1, 1, 'http://localhost:9000/englishpath/sample/complaint-evidence.jpg', 'complaint-evidence.jpg', 2, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.complaint_attachments ENABLE TRIGGER ALL;

--
-- Data for Name: employees; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.employees DISABLE TRIGGER ALL;

INSERT INTO public.employees VALUES (1, 'NV-0001', '2024-01-02');
INSERT INTO public.employees VALUES (2, 'NV-0002', '2025-02-10');
INSERT INTO public.employees VALUES (3, 'NV-0003', '2025-03-15');


ALTER TABLE public.employees ENABLE TRIGGER ALL;

--
-- Data for Name: invalidated_token; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.invalidated_token DISABLE TRIGGER ALL;



ALTER TABLE public.invalidated_token ENABLE TRIGGER ALL;

--
-- Data for Name: lessons; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.lessons DISABLE TRIGGER ALL;

INSERT INTO public.lessons VALUES (1, 1, 'Buoi hoc thu', 'PUBLISHED', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.lessons VALUES (2, 1, 'Past Simple va Travel Vocabulary', 'PUBLISHED', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.lessons ENABLE TRIGGER ALL;

--
-- Data for Name: lesson_materials; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.lesson_materials DISABLE TRIGGER ALL;

INSERT INTO public.lesson_materials VALUES (1, 2, 4, 'past-simple-travel.pdf', 'http://localhost:9000/englishpath/sample/past-simple-travel.pdf', 'PDF', 245760, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.lesson_materials ENABLE TRIGGER ALL;

--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.notifications DISABLE TRIGGER ALL;

INSERT INTO public.notifications VALUES (1, 5, 'Co quiz moi can on tap', 'Hay xem lai cau sai ve Travel Vocabulary.', '/student/quizzes/1', 'QUIZ', 1, false, '2026-11-29 02:24:36.250505+00');
INSERT INTO public.notifications VALUES (2, 4, 'Khoan phi da duoc xac nhan', 'Ke toan da xac nhan phi nhan lop.', '/tutor/payments/1', 'PAYMENT', 1, true, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.notifications ENABLE TRIGGER ALL;

--
-- Data for Name: oauth_accounts; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.oauth_accounts DISABLE TRIGGER ALL;



ALTER TABLE public.oauth_accounts ENABLE TRIGGER ALL;

--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.payments DISABLE TRIGGER ALL;



ALTER TABLE public.payments ENABLE TRIGGER ALL;

--
-- Data for Name: payment_transactions; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.payment_transactions DISABLE TRIGGER ALL;



ALTER TABLE public.payment_transactions ENABLE TRIGGER ALL;

--
-- Data for Name: payment_transaction_events; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.payment_transaction_events DISABLE TRIGGER ALL;



ALTER TABLE public.payment_transaction_events ENABLE TRIGGER ALL;

--
-- Data for Name: platform_fee_policies; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.platform_fee_policies DISABLE TRIGGER ALL;

INSERT INTO public.platform_fee_policies VALUES (1, 'SHORT_TERM', 25.00, '1999-12-31 17:00:00+00', true, NULL, '2026-11-29 02:24:37.253265+00');
INSERT INTO public.platform_fee_policies VALUES (2, 'REGULAR', 35.00, '1999-12-31 17:00:00+00', true, NULL, '2026-11-29 02:24:37.253265+00');


ALTER TABLE public.platform_fee_policies ENABLE TRIGGER ALL;

--
-- Data for Name: proposal_schedule_slots; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.proposal_schedule_slots DISABLE TRIGGER ALL;



ALTER TABLE public.proposal_schedule_slots ENABLE TRIGGER ALL;

--
-- Data for Name: quizzes; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.quizzes DISABLE TRIGGER ALL;

INSERT INTO public.quizzes VALUES (1, 2, 'Quiz Past Simple va Travel', 'COMPLETED', 'AI_DIRECT', '2026-10-08 16:59:00+00', 2, '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.quizzes ENABLE TRIGGER ALL;

--
-- Data for Name: skills; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.skills DISABLE TRIGGER ALL;

INSERT INTO public.skills VALUES (1, 'past_simple', 'Thi qua khu don / Past Simple', 'GRAMMAR', 'Su dung thi qua khu don trong cau ke va cau hoi.');
INSERT INTO public.skills VALUES (2, 'travel_vocabulary', 'Tu vung du lich / Travel Vocabulary', 'VOCABULARY', 'Tu vung thong dung ve chuyen di, phuong tien va noi luu tru.');
INSERT INTO public.skills VALUES (3, 'present_simple', 'Thì hiện tại đơn / Present Simple', 'GRAMMAR', 'Diễn tả thói quen, sự thật, lịch trình cố định.');
INSERT INTO public.skills VALUES (4, 'present_continuous', 'Thì hiện tại tiếp diễn / Present Continuous', 'GRAMMAR', 'Diễn tả hành động đang xảy ra; phân biệt với Present Simple.');
INSERT INTO public.skills VALUES (5, 'future_tense', 'Thì tương lai đơn / Future Tense', 'GRAMMAR', 'Dùng will / be going to cho sự việc trong tương lai.');
INSERT INTO public.skills VALUES (6, 'present_perfect', 'Thì hoàn thành / Present Perfect', 'GRAMMAR', 'Kết nối quá khứ và hiện tại; has/have + V3.');
INSERT INTO public.skills VALUES (7, 'passive_voice', 'Thụ động / Passive Voice', 'GRAMMAR', 'Cấu trúc bị động: am/is/are + V3.');
INSERT INTO public.skills VALUES (8, 'relative_clauses', 'Câu định ngữ / Relative Clauses', 'GRAMMAR', 'Gom câu bằng who, which, that, where.');
INSERT INTO public.skills VALUES (9, 'modal_verbs', 'Động từ khuyết thiếu / Modal Verbs', 'GRAMMAR', 'can, could, may, might, must, should.');
INSERT INTO public.skills VALUES (10, 'common_phrases', 'Cụm từ thông dụng / Common Phrases', 'VOCABULARY', 'Thành ngữ và cụm từ cố định hay gặp.');
INSERT INTO public.skills VALUES (11, 'phrasal_verbs', 'Động từ ghép / Phrasal Verbs', 'VOCABULARY', 'look up, give up, run into...');
INSERT INTO public.skills VALUES (12, 'word_collocations', 'Cụm kết hợp / Word Collocations', 'VOCABULARY', 'make a decision, do an exercise...');
INSERT INTO public.skills VALUES (13, 'linking_words', 'Từ nối / Linking Words', 'VOCABULARY', 'however, therefore, although, moreover...');
INSERT INTO public.skills VALUES (14, 'link_throat_sounds', 'Âm /l/ và /th/', 'PRONUNCIATION', 'Phát âm /l/, /th/ (thanh, xát) chuẩn IPA.');
INSERT INTO public.skills VALUES (15, 'sentence_stress', 'Nhấn mạnh từ / Sentence Stress', 'PRONUNCIATION', 'Nhạc điệu câu, nhấn từ quan trọng.');
INSERT INTO public.skills VALUES (16, 'listening_main_idea', 'Nghe ý chính / Listening Main Idea', 'LISTENING', 'Lấy thông tin chính từ bài nghe.');
INSERT INTO public.skills VALUES (17, 'listening_detail', 'Nghe chi tiết / Listening Detail', 'LISTENING', 'Nghe thông tin cụ thể: con số, tên, thời gian.');
INSERT INTO public.skills VALUES (18, 'long_reading', 'Đọc đoạn văn / Long Reading', 'READING', 'Đọc hiểu văn bản dài; tìm từ khóa.');
INSERT INTO public.skills VALUES (19, 'vocabulary_in_context', 'Từ vựng theo ngữ cảnh / Vocabulary in Context', 'READING', 'Deduce meaning from context.');
INSERT INTO public.skills VALUES (20, 'paraphrasing', 'Paraphrase', 'READING', 'Diễn đạt lại câu/đoạn bằng từ khác cùng nghĩa.');
INSERT INTO public.skills VALUES (21, 'short_paragraph', 'Đoạn văn ngắn / Short Paragraph', 'WRITING', 'Viết đoạn 5-6 câu, ý mạch lạc, có từ nối.');
INSERT INTO public.skills VALUES (22, 'email_writing', 'Viết email / Email Writing', 'WRITING', 'Email thông dụng: mẫu mở, kết, giọng văn phù hợp.');
INSERT INTO public.skills VALUES (23, 'describing_routine', 'Mô tả hoạt động thường ngày / Describing Routine', 'SPEAKING', 'Kể hoạt động một ngày bằng thì hiện tại đơn.');
INSERT INTO public.skills VALUES (24, 'expressing_opinion', 'Thể hiện quan điểm / Expressing Opinion', 'SPEAKING', 'I think, In my opinion...; lý lẽ ngắn.');
INSERT INTO public.skills VALUES (25, 'daily_conversation', 'Thảo luận thường ngày / Daily Conversation', 'SPEAKING', 'Small talk: thời tiết, sở thích, kế hoạch.');
INSERT INTO public.skills VALUES (26, 'narrative_tense', 'Kể chuyện quá khứ / Narrative Tense', 'SPEAKING', 'Kể lại sự việc bằng thì quá khứ, từ nối thời gian.');
INSERT INTO public.skills VALUES (27, 'question_tag', 'Câu hỏi đuôi / Question Tags', 'GRAMMAR', 'Đuôi hỏi: he can, can''t he? ...');


ALTER TABLE public.skills ENABLE TRIGGER ALL;

--
-- Data for Name: quiz_questions; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.quiz_questions DISABLE TRIGGER ALL;

INSERT INTO public.quiz_questions VALUES (1, 1, 1, 'She ___ to Da Nang last summer.', 'go', 'goes', 'went', 'gone', 'C', 'Last summer la dau hieu cua thi qua khu don; go co dang qua khu la went.', 'A2', 1, '2026-11-29 02:24:36.250505+00');
INSERT INTO public.quiz_questions VALUES (2, 1, 2, 'Which word means a place where tourists stay overnight?', 'Accommodation', 'Destination', 'Luggage', 'Departure', 'A', 'Accommodation means a place to stay, such as a hotel or hostel.', 'B1', 2, '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.quiz_questions ENABLE TRIGGER ALL;

--
-- Data for Name: quiz_answers; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.quiz_answers DISABLE TRIGGER ALL;

INSERT INTO public.quiz_answers VALUES (1, 1, 5, 'C', true, 1000, 1016, 16, NULL, 0, 2.50, '2026-10-07 13:00:00+00', NULL, NULL, NULL);
INSERT INTO public.quiz_answers VALUES (2, 2, 5, 'C', false, 1016, 1000, -16, '2026-10-23 13:00:00+00', 0, 2.30, '2026-10-07 13:02:00+00', NULL, NULL, NULL);


ALTER TABLE public.quiz_answers ENABLE TRIGGER ALL;

--
-- Data for Name: refunds; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.refunds DISABLE TRIGGER ALL;



ALTER TABLE public.refunds ENABLE TRIGGER ALL;

--
-- Data for Name: review_decks; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.review_decks DISABLE TRIGGER ALL;

INSERT INTO public.review_decks VALUES (1, 5, 'Câu sai tự động', true, '2026-11-29 02:24:37.196268+00');


ALTER TABLE public.review_decks ENABLE TRIGGER ALL;

--
-- Data for Name: review_cards; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.review_cards DISABLE TRIGGER ALL;

INSERT INTO public.review_cards VALUES (1, 5, 'Which word means a place where tourists stay overnight?', 'Accommodation', 'Destination', 'Luggage', 'Departure', 'A', 'Accommodation means a place to stay, such as a hotel or hostel.', 'Tu vung du lich / Travel Vocabulary', 'B1', '2026-10-23 13:00:00+00', 0, NULL, NULL, NULL, '2026-11-29 02:24:37.08573+00', 1);


ALTER TABLE public.review_cards ENABLE TRIGGER ALL;

--
-- Data for Name: rocket_chat_accounts; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.rocket_chat_accounts DISABLE TRIGGER ALL;



ALTER TABLE public.rocket_chat_accounts ENABLE TRIGGER ALL;

--
-- Data for Name: schedule_exceptions; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.schedule_exceptions DISABLE TRIGGER ALL;



ALTER TABLE public.schedule_exceptions ENABLE TRIGGER ALL;

--
-- Data for Name: spaced_repetition_reviews; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.spaced_repetition_reviews DISABLE TRIGGER ALL;



ALTER TABLE public.spaced_repetition_reviews ENABLE TRIGGER ALL;

--
-- Data for Name: student_settings; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.student_settings DISABLE TRIGGER ALL;



ALTER TABLE public.student_settings ENABLE TRIGGER ALL;

--
-- Data for Name: teaching_logs; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.teaching_logs DISABLE TRIGGER ALL;

INSERT INTO public.teaching_logs VALUES (1, 1, '2026-09-25', '19:00:00', '20:00:00', 'Danh gia trinh do dau vao va muc tieu IELTS.', 'Hoan thanh bai kiem tra ngu phap dau vao.', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');
INSERT INTO public.teaching_logs VALUES (2, 1, '2026-10-06', '19:00:00', '20:30:00', 'On tap thi qua khu don va tu vung chu de du lich.', 'Lam quiz va viet doan van 120 tu ve chuyen di gan nhat.', '2026-11-29 02:24:36.250505+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.teaching_logs ENABLE TRIGGER ALL;

--
-- Data for Name: trial_reports; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.trial_reports DISABLE TRIGGER ALL;



ALTER TABLE public.trial_reports ENABLE TRIGGER ALL;

--
-- Data for Name: trial_report_tasks; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.trial_report_tasks DISABLE TRIGGER ALL;



ALTER TABLE public.trial_report_tasks ENABLE TRIGGER ALL;

--
-- Data for Name: trial_report_task_histories; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.trial_report_task_histories DISABLE TRIGGER ALL;



ALTER TABLE public.trial_report_task_histories ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_availabilities; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_availabilities DISABLE TRIGGER ALL;

INSERT INTO public.tutor_availabilities VALUES (1, 4, 2, 'EVENING');
INSERT INTO public.tutor_availabilities VALUES (2, 4, 5, 'EVENING');
INSERT INTO public.tutor_availabilities VALUES (3, 4, 7, 'MORNING');


ALTER TABLE public.tutor_availabilities ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_credentials; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_credentials DISABLE TRIGGER ALL;

INSERT INTO public.tutor_credentials VALUES (1, 4, 'CERTIFICATE', 'IELTS', '8.0', 'Chung chi IELTS Academic', '2025-06-15', 'http://localhost:9000/englishpath/sample/ielts-certificate.pdf', true, 2, '2026-09-20 02:00:00+00', '2026-11-29 02:24:36.250505+00');


ALTER TABLE public.tutor_credentials ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_prices; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_prices DISABLE TRIGGER ALL;

INSERT INTO public.tutor_prices VALUES (1, 4, 'ONLINE', 300000, 'IELTS');
INSERT INTO public.tutor_prices VALUES (2, 4, 'AT_HOME', 400000, 'IELTS');


ALTER TABLE public.tutor_prices ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_service_areas; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_service_areas DISABLE TRIGGER ALL;

INSERT INTO public.tutor_service_areas VALUES (1, 4, 'Ha Noi', 'Cau Giay');
INSERT INTO public.tutor_service_areas VALUES (2, 4, 'Ha Noi', 'Thanh Xuan');


ALTER TABLE public.tutor_service_areas ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_specialties; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_specialties DISABLE TRIGGER ALL;

INSERT INTO public.tutor_specialties VALUES (1, 4, 'IELTS Speaking', 'THPT', 1, true, 2, '2026-09-20 02:00:00+00');
INSERT INTO public.tutor_specialties VALUES (2, 4, 'Tieng Anh Giao tiep', 'Nguoi di lam', 1, true, 2, '2026-09-20 02:00:00+00');


ALTER TABLE public.tutor_specialties ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_storage_subscriptions; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_storage_subscriptions DISABLE TRIGGER ALL;



ALTER TABLE public.tutor_storage_subscriptions ENABLE TRIGGER ALL;

--
-- Name: audit_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.audit_logs_id_seq', 3, true);


--
-- Name: chat_outbox_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.chat_outbox_id_seq', 1, false);


--
-- Name: chat_pii_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.chat_pii_events_id_seq', 1, false);


--
-- Name: chat_rooms_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.chat_rooms_id_seq', 1, false);


--
-- Name: class_applications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.class_applications_id_seq', 1, true);


--
-- Name: class_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.class_requests_id_seq', 2, true);


--
-- Name: class_schedules_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.class_schedules_id_seq', 2, true);


--
-- Name: classes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.classes_id_seq', 1, true);


--
-- Name: complaint_attachments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.complaint_attachments_id_seq', 1, true);


--
-- Name: complaints_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.complaints_id_seq', 1, true);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.notifications_id_seq', 2, true);


--
-- Name: oauth_accounts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.oauth_accounts_id_seq', 1, false);


--
-- Name: parents_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.parents_id_seq', 1, true);


--
-- Name: payment_transaction_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.payment_transaction_events_id_seq', 1, false);


--
-- Name: payment_transactions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.payment_transactions_id_seq', 1, false);


--
-- Name: payments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.payments_id_seq', 2, true);


--
-- Name: platform_fee_policies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.platform_fee_policies_id_seq', 2, true);


--
-- Name: proposal_messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.proposal_messages_id_seq', 1, false);


--
-- Name: quiz_answers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.quiz_answers_id_seq', 2, true);


--
-- Name: quiz_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.quiz_questions_id_seq', 2, true);


--
-- Name: quizzes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.quizzes_id_seq', 1, true);


--
-- Name: refunds_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.refunds_id_seq', 1, true);


--
-- Name: review_cards_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.review_cards_id_seq', 1, true);


--
-- Name: review_decks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.review_decks_id_seq', 1, true);


--
-- Name: session_exceptions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.session_exceptions_id_seq', 1, false);


--
-- Name: session_materials_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.session_materials_id_seq', 1, true);


--
-- Name: sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.sessions_id_seq', 2, true);


--
-- Name: skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.skills_id_seq', 27, true);


--
-- Name: spaced_repetition_reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.spaced_repetition_reviews_id_seq', 1, false);


--
-- Name: storage_tiers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.storage_tiers_id_seq', 3, true);


--
-- Name: teaching_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.teaching_logs_id_seq', 2, true);


--
-- Name: trial_report_task_histories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.trial_report_task_histories_id_seq', 1, false);


--
-- Name: trial_report_tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.trial_report_tasks_id_seq', 1, false);


--
-- Name: trial_reports_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.trial_reports_id_seq', 1, false);


--
-- Name: tutor_availabilities_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_availabilities_id_seq', 3, true);


--
-- Name: tutor_credentials_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_credentials_id_seq', 1, true);


--
-- Name: tutor_prices_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_prices_id_seq', 2, true);


--
-- Name: tutor_service_areas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_service_areas_id_seq', 2, true);


--
-- Name: tutor_specialties_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_specialties_id_seq', 2, true);


--
-- Name: tutor_storage_subscriptions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_storage_subscriptions_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 5, true);


--
-- PostgreSQL database dump complete
--



