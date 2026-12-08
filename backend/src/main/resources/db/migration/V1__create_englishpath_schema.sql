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
-- Name: unaccent; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;


--
-- Name: EXTENSION unaccent; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION unaccent IS 'text search dictionary that removes accents';


--
-- Name: create_default_review_deck(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_default_review_deck() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    INSERT INTO review_decks (student_id, name, is_default)
    VALUES (NEW.id, 'Câu sai tự động', TRUE);
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    action character varying(50) NOT NULL,
    entity_type character varying(30) NOT NULL,
    entity_id bigint NOT NULL,
    details jsonb,
    ip_address character varying(45),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.audit_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- Name: chat_outbox; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_outbox (
    id bigint NOT NULL,
    event_type character varying(40) NOT NULL,
    room_id bigint NOT NULL,
    payload jsonb NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    next_attempt_at timestamp with time zone DEFAULT now() NOT NULL,
    last_error text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    sent_at timestamp with time zone,
    CONSTRAINT chk_chat_outbox_status CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'SENT'::character varying, 'FAILED'::character varying])::text[])))
);


--
-- Name: chat_outbox_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.chat_outbox_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: chat_outbox_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.chat_outbox_id_seq OWNED BY public.chat_outbox.id;


--
-- Name: chat_pii_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_pii_events (
    id bigint NOT NULL,
    room_id bigint NOT NULL,
    user_id bigint,
    type character varying(20) NOT NULL,
    detail jsonb,
    blocked_text text,
    reviewed_by bigint,
    reviewed_at timestamp with time zone,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_chat_pii_events_type CHECK (((type)::text = ANY ((ARRAY['PII_BLOCKED'::character varying, 'PHONE_UNLOCKED'::character varying, 'REVIEW_REINSTATED'::character varying])::text[])))
);


--
-- Name: chat_pii_events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.chat_pii_events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: chat_pii_events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.chat_pii_events_id_seq OWNED BY public.chat_pii_events.id;


--
-- Name: chat_rooms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_rooms (
    id bigint NOT NULL,
    room_type character varying(20) NOT NULL,
    parent_id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    class_application_id bigint,
    rocket_room_id character varying(64) NOT NULL,
    status character varying(20) DEFAULT 'ACTIVE'::character varying NOT NULL,
    last_message_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_chat_rooms_status CHECK (((status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'CLOSED'::character varying])::text[]))),
    CONSTRAINT chk_chat_rooms_type CHECK (((room_type)::text = ANY ((ARRAY['DIRECT'::character varying, 'APPLICATION'::character varying])::text[])))
);


--
-- Name: chat_rooms_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.chat_rooms_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: chat_rooms_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.chat_rooms_id_seq OWNED BY public.chat_rooms.id;


--
-- Name: class_applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.class_applications (
    id bigint NOT NULL,
    class_request_id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    message text,
    status character varying(20) DEFAULT 'APPLIED'::character varying NOT NULL,
    applied_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_class_applications_status CHECK (((status)::text = ANY ((ARRAY['APPLIED'::character varying, 'SELECTED'::character varying, 'REJECTED'::character varying, 'TERMINATED'::character varying])::text[])))
);


--
-- Name: class_applications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.class_applications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: class_applications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.class_applications_id_seq OWNED BY public.class_applications.id;


--
-- Name: class_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.class_requests (
    id bigint NOT NULL,
    parent_id bigint NOT NULL,
    student_id bigint,
    class_requirement text,
    teaching_mode character varying(20),
    price_per_session numeric(12,0),
    preferred_schedule text,
    tutor_requirement text,
    status character varying(20) NOT NULL,
    cancel_reason text,
    created_by bigint,
    handled_by bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    sessions_per_week smallint,
    fee_percentage numeric(5,2) DEFAULT 40 NOT NULL,
    student_name character varying(100),
    student_grade character varying(20),
    student_school character varying(200),
    student_learning_goal text,
    source character varying(20) DEFAULT 'STAFF'::character varying NOT NULL,
    purpose character varying(20),
    province character varying(100),
    district character varying(100),
    no_applicant_reminded_at timestamp with time zone,
    address character varying(255),
    gender_requirement character varying(10),
    duration_type character varying(20),
    ward character varying(100),
    CONSTRAINT chk_class_requests_duration_type CHECK (((duration_type IS NULL) OR ((duration_type)::text = ANY ((ARRAY['SHORT_TERM'::character varying, 'REGULAR'::character varying])::text[])))),
    CONSTRAINT chk_class_requests_fee_percentage CHECK (((fee_percentage >= (0)::numeric) AND (fee_percentage <= (50)::numeric))),
    CONSTRAINT chk_class_requests_gender_req CHECK (((gender_requirement IS NULL) OR ((gender_requirement)::text = ANY ((ARRAY['MALE'::character varying, 'FEMALE'::character varying, 'ANY'::character varying])::text[])))),
    CONSTRAINT chk_class_requests_mode CHECK (((teaching_mode IS NULL) OR ((teaching_mode)::text = ANY ((ARRAY['ONLINE'::character varying, 'AT_HOME'::character varying])::text[])))),
    CONSTRAINT chk_class_requests_price CHECK (((price_per_session IS NULL) OR (price_per_session > (0)::numeric))),
    CONSTRAINT chk_class_requests_purpose CHECK (((purpose IS NULL) OR ((purpose)::text = ANY ((ARRAY['PHU_THONG'::character varying, 'THI_CHUAN'::character varying, 'GIAO_TIEP'::character varying, 'THI_HOC_KY'::character varying])::text[])))),
    CONSTRAINT chk_class_requests_ready CHECK (((((status)::text = ANY ((ARRAY['NEW'::character varying, 'CANCELLED'::character varying])::text[])) OR (class_requirement IS NOT NULL)) AND (((status)::text = ANY ((ARRAY['NEW'::character varying, 'OPEN'::character varying, 'CANCELLED'::character varying])::text[])) OR (student_id IS NOT NULL)))),
    CONSTRAINT chk_class_requests_sessions_per_week CHECK (((sessions_per_week IS NULL) OR (sessions_per_week > 0))),
    CONSTRAINT chk_class_requests_source CHECK (((source)::text = ANY ((ARRAY['STAFF'::character varying, 'POSTING'::character varying])::text[]))),
    CONSTRAINT chk_class_requests_status CHECK (((status)::text = ANY ((ARRAY['NEW'::character varying, 'OPEN'::character varying, 'MATCHED'::character varying, 'REMATCH'::character varying, 'CANCELLED'::character varying])::text[])))
);


--
-- Name: class_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.class_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: class_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.class_requests_id_seq OWNED BY public.class_requests.id;


--
-- Name: class_schedules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.class_schedules (
    id bigint NOT NULL,
    class_id bigint NOT NULL,
    day_of_week smallint NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    valid_from date NOT NULL,
    valid_to date,
    CONSTRAINT chk_class_schedules_day CHECK (((day_of_week >= 1) AND (day_of_week <= 7))),
    CONSTRAINT chk_class_schedules_time CHECK ((start_time < end_time)),
    CONSTRAINT chk_class_schedules_valid_range CHECK (((valid_to IS NULL) OR (valid_to >= valid_from)))
);


--
-- Name: class_schedules_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.class_schedules_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: class_schedules_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.class_schedules_id_seq OWNED BY public.class_schedules.id;


--
-- Name: classes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.classes (
    id bigint NOT NULL,
    class_request_id bigint,
    tutor_id bigint NOT NULL,
    student_id bigint NOT NULL,
    class_name character varying(200),
    status character varying(20) NOT NULL,
    teaching_mode character varying(20) NOT NULL,
    active_from date,
    price_per_session numeric(12,0),
    tutor_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    sessions_per_week smallint,
    trial_date date,
    trial_start_time time without time zone,
    trial_end_time time without time zone,
    trial_teaching_mode character varying(20),
    trial_meeting_url character varying(500),
    trial_location character varying(500),
    proposal_id bigint,
    class_type character varying(20),
    fee_percentage numeric(5,2),
    end_date date,
    CONSTRAINT chk_classes_class_type CHECK (((class_type IS NULL) OR ((class_type)::text = ANY ((ARRAY['SHORT_TERM'::character varying, 'REGULAR'::character varying])::text[])))),
    CONSTRAINT chk_classes_origin CHECK (((class_request_id IS NOT NULL) OR (proposal_id IS NOT NULL))),
    CONSTRAINT chk_classes_price CHECK (((price_per_session IS NULL) OR (price_per_session > (0)::numeric))),
    CONSTRAINT chk_classes_sessions_per_week CHECK (((sessions_per_week IS NULL) OR (sessions_per_week > 0))),
    CONSTRAINT chk_classes_status CHECK (((status)::text = ANY ((ARRAY['TRIAL'::character varying, 'ACTIVE'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying, 'TRIAL_FAIL'::character varying])::text[]))),
    CONSTRAINT chk_classes_teaching_mode CHECK (((teaching_mode)::text = ANY ((ARRAY['ONLINE'::character varying, 'AT_HOME'::character varying])::text[]))),
    CONSTRAINT chk_classes_trial_mode CHECK (((trial_teaching_mode IS NULL) OR ((trial_teaching_mode)::text = ANY ((ARRAY['ONLINE'::character varying, 'AT_HOME'::character varying])::text[])))),
    CONSTRAINT chk_classes_trial_online CHECK (((trial_start_time IS NULL) OR ((trial_date IS NOT NULL) AND (trial_end_time IS NOT NULL) AND ((trial_teaching_mode IS NULL) OR ((trial_teaching_mode)::text <> 'ONLINE'::text) OR (trial_meeting_url IS NOT NULL))))),
    CONSTRAINT chk_classes_trial_time CHECK (((trial_start_time IS NULL) OR (trial_start_time < trial_end_time)))
);


--
-- Name: classes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.classes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: classes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.classes_id_seq OWNED BY public.classes.id;


--
-- Name: complaint_attachments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.complaint_attachments (
    id bigint NOT NULL,
    complaint_id bigint NOT NULL,
    file_url character varying(500) NOT NULL,
    file_name character varying(255),
    uploaded_by bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: complaint_attachments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.complaint_attachments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: complaint_attachments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.complaint_attachments_id_seq OWNED BY public.complaint_attachments.id;


--
-- Name: complaints; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.complaints (
    id bigint NOT NULL,
    class_id bigint,
    complainant_name character varying(100) NOT NULL,
    complainant_phone character varying(15) NOT NULL,
    complainant_role character varying(20) NOT NULL,
    complaint_type character varying(30) NOT NULL,
    complaint_content text NOT NULL,
    status character varying(20) NOT NULL,
    resolution text,
    received_by bigint NOT NULL,
    resolved_by bigint,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    class_request_id bigint NOT NULL,
    request_outcome character varying(20),
    CONSTRAINT chk_complaints_outcome CHECK (((request_outcome IS NULL) OR (((request_outcome)::text = ANY ((ARRAY['REMATCH'::character varying, 'CANCELLED'::character varying])::text[])) AND ((complaint_type)::text = 'NON_REFUND'::text) AND ((status)::text = 'RESOLVED'::text)))),
    CONSTRAINT chk_complaints_refund_class CHECK ((((complaint_type)::text <> 'REFUND'::text) OR (class_id IS NOT NULL))),
    CONSTRAINT chk_complaints_resolved CHECK ((((status)::text <> 'RESOLVED'::text) OR ((resolved_by IS NOT NULL) AND (resolved_at IS NOT NULL)))),
    CONSTRAINT chk_complaints_role CHECK (((complainant_role)::text = ANY ((ARRAY['PARENT'::character varying, 'TUTOR'::character varying, 'STUDENT'::character varying])::text[]))),
    CONSTRAINT chk_complaints_status CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'PROCESSING'::character varying, 'RESOLVED'::character varying, 'CANCELLED'::character varying])::text[]))),
    CONSTRAINT chk_complaints_type CHECK (((complaint_type)::text = ANY ((ARRAY['REFUND'::character varying, 'NON_REFUND'::character varying])::text[])))
);


--
-- Name: complaints_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.complaints_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: complaints_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.complaints_id_seq OWNED BY public.complaints.id;


--
-- Name: employees; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employees (
    id bigint NOT NULL,
    employee_code character varying(20) NOT NULL,
    hired_date date
);


--
-- Name: invalidated_token; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invalidated_token (
    id character varying(255) NOT NULL,
    expiry_time timestamp(6) without time zone
);


--
-- Name: lesson_materials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lesson_materials (
    id bigint NOT NULL,
    lesson_id bigint NOT NULL,
    uploaded_by bigint NOT NULL,
    file_name character varying(255) NOT NULL,
    file_url character varying(500) NOT NULL,
    file_type character varying(20),
    file_size bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_session_materials_size CHECK (((file_size IS NULL) OR (file_size >= 0))),
    CONSTRAINT chk_session_materials_type CHECK (((file_type IS NULL) OR ((file_type)::text = ANY ((ARRAY['PDF'::character varying, 'DOCX'::character varying, 'IMAGE'::character varying, 'AUDIO'::character varying])::text[]))))
);


--
-- Name: lessons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lessons (
    id bigint NOT NULL,
    class_id bigint NOT NULL,
    title character varying(200),
    status character varying(20) DEFAULT 'SCHEDULED'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_lessons_status CHECK (((status)::text = ANY ((ARRAY['PUBLISHED'::character varying, 'HIDDEN'::character varying])::text[])))
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    title character varying(200) NOT NULL,
    content text,
    link_url character varying(500),
    link_entity_type character varying(30),
    link_entity_id bigint,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: oauth_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.oauth_accounts (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    provider character varying(20) NOT NULL,
    provider_user_id character varying(255) NOT NULL,
    email character varying(255),
    avatar_url character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_oauth_accounts_provider CHECK (((provider)::text = 'GOOGLE'::text))
);


--
-- Name: oauth_accounts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.oauth_accounts_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: oauth_accounts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.oauth_accounts_id_seq OWNED BY public.oauth_accounts.id;


--
-- Name: parents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.parents (
    id bigint NOT NULL,
    full_name character varying(100) NOT NULL,
    phone character varying(15),
    email character varying(100),
    address character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id bigint,
    purpose character varying(20),
    province character varying(100),
    district character varying(100),
    ward character varying(100),
    CONSTRAINT chk_parents_purpose CHECK (((purpose IS NULL) OR ((purpose)::text = ANY ((ARRAY['PHU_THONG'::character varying, 'THI_CHUAN'::character varying, 'GIAO_TIEP'::character varying, 'THI_HOC_KY'::character varying])::text[]))))
);


--
-- Name: parents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.parents_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: parents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.parents_id_seq OWNED BY public.parents.id;


--
-- Name: payment_transaction_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_transaction_events (
    id bigint NOT NULL,
    transaction_id bigint NOT NULL,
    previous_status character varying(20),
    new_status character varying(20) NOT NULL,
    event_type character varying(40) NOT NULL,
    provider_event_id character varying(150),
    idempotency_key character varying(200) NOT NULL,
    normalized_payload jsonb,
    actor_id bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: payment_transaction_events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.payment_transaction_events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payment_transaction_events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.payment_transaction_events_id_seq OWNED BY public.payment_transaction_events.id;


--
-- Name: payment_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_transactions (
    id bigint NOT NULL,
    payment_id bigint,
    provider character varying(20) NOT NULL,
    provider_order_code character varying(100) NOT NULL,
    requested_amount numeric(12,0) NOT NULL,
    received_amount numeric(12,0),
    payer_account character varying(200),
    transfer_description text,
    status character varying(20) NOT NULL,
    raw_payload jsonb,
    anomaly_note text,
    linked_by bigint,
    linked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    notified_at timestamp with time zone,
    paid_at timestamp with time zone,
    cancelled_at timestamp with time zone,
    expired_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    checkout_url text,
    qr_code text,
    CONSTRAINT chk_payment_transactions_amount CHECK (((requested_amount >= (0)::numeric) AND ((received_amount IS NULL) OR (received_amount >= (0)::numeric)))),
    CONSTRAINT chk_payment_transactions_provider CHECK (((provider)::text = 'PAYOS'::text)),
    CONSTRAINT chk_payment_transactions_status CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying, 'EXPIRED'::character varying, 'ORPHAN'::character varying, 'ANOMALY'::character varying, 'REFUNDED'::character varying])::text[])))
);


--
-- Name: payment_transactions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.payment_transactions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payment_transactions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.payment_transactions_id_seq OWNED BY public.payment_transactions.id;


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id bigint NOT NULL,
    class_id bigint NOT NULL,
    payer_type character varying(20) NOT NULL,
    fee_percentage numeric(5,2),
    amount numeric(12,0),
    payment_method character varying(20),
    status character varying(20) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    paid_transaction_id bigint,
    CONSTRAINT chk_payments_amount CHECK (((amount IS NULL) OR (amount >= (0)::numeric))),
    CONSTRAINT chk_payments_fee_percentage CHECK (((fee_percentage IS NULL) OR ((fee_percentage >= (0)::numeric) AND (fee_percentage <= (50)::numeric)))),
    CONSTRAINT chk_payments_method CHECK (((payment_method IS NULL) OR ((payment_method)::text = 'PAYOS_QR'::text))),
    CONSTRAINT chk_payments_paid_state CHECK (((((status)::text = 'PAID'::text) AND (paid_at IS NOT NULL) AND (paid_transaction_id IS NOT NULL)) OR (((status)::text <> 'PAID'::text) AND (paid_transaction_id IS NULL)))),
    CONSTRAINT chk_payments_payer_type CHECK (((payer_type)::text = ANY ((ARRAY['TUTOR'::character varying, 'PARENT'::character varying])::text[]))),
    CONSTRAINT chk_payments_status CHECK (((status)::text = ANY ((ARRAY['UNPAID'::character varying, 'PENDING'::character varying, 'PAID'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying, 'EXPIRED'::character varying])::text[])))
);


--
-- Name: payments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.payments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.payments_id_seq OWNED BY public.payments.id;


--
-- Name: platform_fee_policies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.platform_fee_policies (
    id bigint NOT NULL,
    class_type character varying(20) NOT NULL,
    fee_percentage numeric(5,2) NOT NULL,
    effective_from timestamp with time zone DEFAULT now() NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_by bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_fee_policies_class_type CHECK (((class_type)::text = ANY ((ARRAY['SHORT_TERM'::character varying, 'REGULAR'::character varying])::text[]))),
    CONSTRAINT chk_fee_policies_percentage CHECK (((fee_percentage >= (0)::numeric) AND (fee_percentage <= (50)::numeric)))
);


--
-- Name: platform_fee_policies_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.platform_fee_policies_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: platform_fee_policies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.platform_fee_policies_id_seq OWNED BY public.platform_fee_policies.id;


--
-- Name: proposal_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proposal_messages (
    id bigint NOT NULL,
    room_id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    version smallint NOT NULL,
    student_id bigint,
    student_name character varying(50),
    student_grade character varying(20),
    student_school character varying(200),
    student_learning_goal text,
    class_type character varying(20) NOT NULL,
    fee_percentage numeric(5,2) NOT NULL,
    price_per_session numeric(12,0) NOT NULL,
    trial_date date NOT NULL,
    trial_time_from time without time zone NOT NULL,
    trial_time_to time without time zone NOT NULL,
    class_mode character varying(20) NOT NULL,
    note text,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    rejection_reason text,
    decided_at timestamp with time zone,
    rocket_message_id character varying(64),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    learning_address character varying(500),
    start_date date NOT NULL,
    CONSTRAINT chk_proposal_class_type CHECK (((class_type)::text = ANY ((ARRAY['SHORT_TERM'::character varying, 'REGULAR'::character varying])::text[]))),
    CONSTRAINT chk_proposal_mode CHECK (((class_mode)::text = ANY ((ARRAY['AT_HOME'::character varying, 'ONLINE'::character varying])::text[]))),
    CONSTRAINT chk_proposal_price CHECK ((price_per_session > (0)::numeric)),
    CONSTRAINT chk_proposal_status CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'ACCEPTED'::character varying, 'REJECTED'::character varying, 'CANCELLED'::character varying, 'EXPIRED'::character varying])::text[]))),
    CONSTRAINT chk_proposal_student CHECK (((student_id IS NOT NULL) OR (student_name IS NOT NULL))),
    CONSTRAINT chk_proposal_trial_time CHECK ((trial_time_from < trial_time_to))
);


--
-- Name: proposal_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.proposal_messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: proposal_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.proposal_messages_id_seq OWNED BY public.proposal_messages.id;


--
-- Name: proposal_schedule_slots; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proposal_schedule_slots (
    proposal_id bigint NOT NULL,
    day_of_week smallint NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    CONSTRAINT chk_proposal_slot_day CHECK (((day_of_week >= 1) AND (day_of_week <= 7))),
    CONSTRAINT chk_proposal_slot_time CHECK ((start_time < end_time))
);


--
-- Name: quiz_answers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quiz_answers (
    id bigint NOT NULL,
    question_id bigint NOT NULL,
    student_id bigint NOT NULL,
    selected_answer character(1) NOT NULL,
    is_correct boolean NOT NULL,
    elo_before integer,
    elo_after integer,
    elo_change integer,
    next_review timestamp with time zone,
    review_count smallint DEFAULT 0,
    easiness_factor numeric(3,2) DEFAULT 2.50,
    answered_at timestamp with time zone DEFAULT now() NOT NULL,
    last_reviewed_at timestamp with time zone,
    last_rating character varying(10),
    review_interval_seconds integer,
    CONSTRAINT chk_quiz_answers_easiness CHECK (((easiness_factor IS NULL) OR ((easiness_factor >= 1.30) AND (easiness_factor <= 2.50)))),
    CONSTRAINT chk_quiz_answers_elo_change CHECK (((elo_before IS NULL) OR (elo_after IS NULL) OR (elo_change = (elo_after - elo_before)))),
    CONSTRAINT chk_quiz_answers_last_rating CHECK (((last_rating IS NULL) OR ((last_rating)::text = ANY ((ARRAY['AGAIN'::character varying, 'HARD'::character varying, 'GOOD'::character varying, 'EASY'::character varying])::text[])))),
    CONSTRAINT chk_quiz_answers_review_count CHECK (((review_count IS NULL) OR (review_count >= 0))),
    CONSTRAINT chk_quiz_answers_review_interval CHECK (((review_interval_seconds IS NULL) OR (review_interval_seconds > 0))),
    CONSTRAINT chk_quiz_answers_selected CHECK ((selected_answer = ANY (ARRAY['A'::bpchar, 'B'::bpchar, 'C'::bpchar, 'D'::bpchar])))
);


--
-- Name: quiz_answers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.quiz_answers_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: quiz_answers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.quiz_answers_id_seq OWNED BY public.quiz_answers.id;


--
-- Name: quiz_questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quiz_questions (
    id bigint NOT NULL,
    quiz_id bigint NOT NULL,
    question_number smallint NOT NULL,
    question_text text NOT NULL,
    option_a character varying(500) NOT NULL,
    option_b character varying(500) NOT NULL,
    option_c character varying(500) NOT NULL,
    option_d character varying(500) NOT NULL,
    correct_answer character(1) NOT NULL,
    explanation text,
    cefr_level character varying(5),
    skill_id bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_quiz_questions_cefr CHECK (((cefr_level IS NULL) OR ((cefr_level)::text = ANY ((ARRAY['A1'::character varying, 'A2'::character varying, 'B1'::character varying, 'B2'::character varying, 'C1'::character varying, 'C2'::character varying])::text[])))),
    CONSTRAINT chk_quiz_questions_correct_answer CHECK ((correct_answer = ANY (ARRAY['A'::bpchar, 'B'::bpchar, 'C'::bpchar, 'D'::bpchar]))),
    CONSTRAINT chk_quiz_questions_number CHECK ((question_number > 0))
);


--
-- Name: quiz_questions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.quiz_questions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: quiz_questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.quiz_questions_id_seq OWNED BY public.quiz_questions.id;


--
-- Name: quizzes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quizzes (
    id bigint NOT NULL,
    lesson_id bigint NOT NULL,
    title character varying(200),
    status character varying(20) NOT NULL,
    source character varying(20) NOT NULL,
    deadline timestamp with time zone,
    total_questions smallint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_quizzes_source CHECK (((source)::text = ANY ((ARRAY['AI_DIRECT'::character varying, 'IMPORTED'::character varying])::text[]))),
    CONSTRAINT chk_quizzes_status CHECK (((status)::text = ANY ((ARRAY['DRAFT'::character varying, 'ASSIGNED'::character varying, 'COMPLETED'::character varying, 'EXPIRED'::character varying])::text[]))),
    CONSTRAINT chk_quizzes_total_questions CHECK (((total_questions IS NULL) OR (total_questions >= 0)))
);


--
-- Name: quizzes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.quizzes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: quizzes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.quizzes_id_seq OWNED BY public.quizzes.id;


--
-- Name: refunds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refunds (
    id bigint NOT NULL,
    complaint_id bigint NOT NULL,
    payment_id bigint NOT NULL,
    requested_amount numeric(12,0) NOT NULL,
    approved_amount numeric(12,0),
    recipient_name character varying(100) NOT NULL,
    bank_name character varying(100) NOT NULL,
    bank_account_number character varying(30) NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    reject_reason text,
    proof_url character varying(500),
    requested_by bigint NOT NULL,
    processed_by bigint,
    processed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_refunds_approved_amount CHECK (((approved_amount IS NULL) OR ((approved_amount > (0)::numeric) AND (approved_amount <= requested_amount)))),
    CONSTRAINT chk_refunds_paid CHECK ((((status)::text <> 'PAID'::text) OR ((approved_amount IS NOT NULL) AND (proof_url IS NOT NULL) AND (processed_by IS NOT NULL) AND (processed_at IS NOT NULL)))),
    CONSTRAINT chk_refunds_rejected CHECK ((((status)::text <> 'REJECTED'::text) OR (reject_reason IS NOT NULL))),
    CONSTRAINT chk_refunds_requested_amount CHECK ((requested_amount > (0)::numeric)),
    CONSTRAINT chk_refunds_separation_of_duties CHECK (((processed_by IS NULL) OR (processed_by <> requested_by))),
    CONSTRAINT chk_refunds_status CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying, 'REJECTED'::character varying])::text[])))
);


--
-- Name: refunds_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.refunds_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: refunds_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.refunds_id_seq OWNED BY public.refunds.id;


--
-- Name: review_cards; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.review_cards (
    id bigint NOT NULL,
    student_id bigint NOT NULL,
    question_text text NOT NULL,
    option_a character varying(500) NOT NULL,
    option_b character varying(500) NOT NULL,
    option_c character varying(500) NOT NULL,
    option_d character varying(500) NOT NULL,
    correct_answer character(1) NOT NULL,
    explanation text,
    skill_name character varying(100),
    cefr_level character varying(10),
    next_review timestamp with time zone,
    review_count smallint DEFAULT 0 NOT NULL,
    last_reviewed_at timestamp with time zone,
    last_rating character varying(10),
    review_interval_seconds integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    deck_id bigint NOT NULL,
    CONSTRAINT chk_review_card_interval CHECK (((review_interval_seconds IS NULL) OR (review_interval_seconds > 0))),
    CONSTRAINT chk_review_card_rating CHECK (((last_rating IS NULL) OR ((last_rating)::text = ANY ((ARRAY['AGAIN'::character varying, 'HARD'::character varying, 'GOOD'::character varying, 'EASY'::character varying])::text[])))),
    CONSTRAINT chk_review_card_review_count CHECK ((review_count >= 0))
);


--
-- Name: review_cards_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.review_cards_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: review_cards_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.review_cards_id_seq OWNED BY public.review_cards.id;


--
-- Name: review_decks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.review_decks (
    id bigint NOT NULL,
    student_id bigint NOT NULL,
    name character varying(60) NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: review_decks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.review_decks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: review_decks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.review_decks_id_seq OWNED BY public.review_decks.id;


--
-- Name: rocket_chat_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rocket_chat_accounts (
    user_id bigint NOT NULL,
    rocket_user_id character varying(64) NOT NULL,
    rocket_username character varying(100) NOT NULL,
    provisioned_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: schedule_exceptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schedule_exceptions (
    id bigint NOT NULL,
    class_id bigint NOT NULL,
    schedule_id bigint NOT NULL,
    exception_date date NOT NULL,
    exception_type character varying(20) NOT NULL,
    new_date date,
    new_start_time time without time zone,
    new_end_time time without time zone,
    reason text,
    created_by bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_schedule_exception_type CHECK (((exception_type)::text = ANY ((ARRAY['CANCELLED'::character varying, 'RESCHEDULED'::character varying])::text[])))
);


--
-- Name: session_exceptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.session_exceptions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: session_exceptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.session_exceptions_id_seq OWNED BY public.schedule_exceptions.id;


--
-- Name: session_materials_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.session_materials_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: session_materials_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.session_materials_id_seq OWNED BY public.lesson_materials.id;


--
-- Name: sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sessions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sessions_id_seq OWNED BY public.lessons.id;


--
-- Name: skills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.skills (
    id bigint NOT NULL,
    skill_code character varying(50) NOT NULL,
    skill_name character varying(100) NOT NULL,
    category character varying(50),
    description text,
    CONSTRAINT chk_skills_category CHECK (((category IS NULL) OR ((category)::text = ANY ((ARRAY['GRAMMAR'::character varying, 'VOCABULARY'::character varying, 'PRONUNCIATION'::character varying, 'READING'::character varying, 'WRITING'::character varying, 'LISTENING'::character varying, 'SPEAKING'::character varying])::text[]))))
);


--
-- Name: skills_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.skills_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: skills_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.skills_id_seq OWNED BY public.skills.id;


--
-- Name: spaced_repetition_reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.spaced_repetition_reviews (
    id bigint NOT NULL,
    student_id bigint NOT NULL,
    selected_answer character(1) NOT NULL,
    is_correct boolean NOT NULL,
    rating character varying(10),
    answered_at timestamp with time zone DEFAULT now() NOT NULL,
    rated_at timestamp with time zone,
    next_review timestamp with time zone,
    interval_seconds integer,
    card_id bigint NOT NULL,
    CONSTRAINT chk_spaced_review_interval CHECK (((interval_seconds IS NULL) OR (interval_seconds > 0))),
    CONSTRAINT chk_spaced_review_rated_state CHECK ((((rating IS NULL) AND (rated_at IS NULL) AND (next_review IS NULL) AND (interval_seconds IS NULL)) OR ((rating IS NOT NULL) AND (rated_at IS NOT NULL) AND (next_review IS NOT NULL) AND (interval_seconds IS NOT NULL)))),
    CONSTRAINT chk_spaced_review_rating CHECK (((rating IS NULL) OR ((rating)::text = ANY ((ARRAY['AGAIN'::character varying, 'HARD'::character varying, 'GOOD'::character varying, 'EASY'::character varying])::text[])))),
    CONSTRAINT chk_spaced_review_selected CHECK ((selected_answer = ANY (ARRAY['A'::bpchar, 'B'::bpchar, 'C'::bpchar, 'D'::bpchar])))
);


--
-- Name: spaced_repetition_reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.spaced_repetition_reviews_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: spaced_repetition_reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.spaced_repetition_reviews_id_seq OWNED BY public.spaced_repetition_reviews.id;


--
-- Name: storage_tiers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.storage_tiers (
    id bigint NOT NULL,
    code character varying(10) NOT NULL,
    name character varying(50) NOT NULL,
    quota_bytes bigint NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    is_paid boolean DEFAULT false NOT NULL,
    CONSTRAINT storage_tiers_quota_bytes_check CHECK ((quota_bytes >= 0))
);


--
-- Name: storage_tiers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.storage_tiers_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: storage_tiers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.storage_tiers_id_seq OWNED BY public.storage_tiers.id;


--
-- Name: student_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_settings (
    student_id bigint NOT NULL,
    auto_review_wrong boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: students; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.students (
    id bigint NOT NULL,
    parent_id bigint NOT NULL,
    school character varying(200),
    grade character varying(20),
    learning_goal text,
    elo integer DEFAULT 1000 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_students_elo CHECK ((elo >= 0))
);


--
-- Name: teaching_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.teaching_logs (
    id bigint NOT NULL,
    class_id bigint NOT NULL,
    log_date date NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    knowledge text,
    homework text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_teaching_logs_time CHECK ((start_time < end_time))
);


--
-- Name: teaching_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.teaching_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: teaching_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.teaching_logs_id_seq OWNED BY public.teaching_logs.id;


--
-- Name: trial_report_task_histories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trial_report_task_histories (
    id bigint NOT NULL,
    task_id bigint NOT NULL,
    actor_id bigint NOT NULL,
    action character varying(40) NOT NULL,
    details jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: trial_report_task_histories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.trial_report_task_histories_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: trial_report_task_histories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.trial_report_task_histories_id_seq OWNED BY public.trial_report_task_histories.id;


--
-- Name: trial_report_tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trial_report_tasks (
    id bigint NOT NULL,
    trial_report_id bigint NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    assigned_to bigint,
    resolved_by bigint,
    resolved_at timestamp with time zone,
    resolution text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_trial_report_tasks_status CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'IN_PROGRESS'::character varying, 'RESOLVED'::character varying])::text[])))
);


--
-- Name: trial_report_tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.trial_report_tasks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: trial_report_tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.trial_report_tasks_id_seq OWNED BY public.trial_report_tasks.id;


--
-- Name: trial_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trial_reports (
    id bigint NOT NULL,
    class_id bigint NOT NULL,
    reported_by bigint NOT NULL,
    outcome character varying(10) NOT NULL,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_trial_reports_failed_note CHECK ((((outcome)::text <> 'FAILED'::text) OR (note IS NOT NULL))),
    CONSTRAINT chk_trial_reports_outcome CHECK (((outcome)::text = ANY ((ARRAY['SUCCESS'::character varying, 'FAILED'::character varying])::text[])))
);


--
-- Name: trial_reports_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.trial_reports_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: trial_reports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.trial_reports_id_seq OWNED BY public.trial_reports.id;


--
-- Name: tutor_availabilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tutor_availabilities (
    id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    day_of_week smallint NOT NULL,
    time_slot character varying(20) NOT NULL,
    CONSTRAINT chk_tutor_availabilities_day CHECK (((day_of_week >= 1) AND (day_of_week <= 7))),
    CONSTRAINT chk_tutor_availabilities_slot CHECK (((time_slot)::text = ANY ((ARRAY['MORNING'::character varying, 'AFTERNOON'::character varying, 'EVENING'::character varying])::text[])))
);


--
-- Name: tutor_availabilities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tutor_availabilities_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tutor_availabilities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tutor_availabilities_id_seq OWNED BY public.tutor_availabilities.id;


--
-- Name: tutor_credentials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tutor_credentials (
    id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    credential_type character varying(20) NOT NULL,
    title character varying(200) NOT NULL,
    score character varying(20),
    description text,
    issued_at date,
    file_url character varying(500) NOT NULL,
    is_verified boolean DEFAULT false NOT NULL,
    verified_by bigint,
    verified_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_tutor_credentials_type CHECK (((credential_type)::text = ANY ((ARRAY['CERTIFICATE'::character varying, 'ACHIEVEMENT'::character varying])::text[])))
);


--
-- Name: tutor_credentials_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tutor_credentials_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tutor_credentials_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tutor_credentials_id_seq OWNED BY public.tutor_credentials.id;


--
-- Name: tutor_prices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tutor_prices (
    id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    teaching_mode character varying(20) NOT NULL,
    price_per_session numeric(12,0) NOT NULL,
    program character varying(100),
    CONSTRAINT chk_tutor_prices_price_positive CHECK ((price_per_session > (0)::numeric)),
    CONSTRAINT chk_tutor_prices_teaching_mode CHECK (((teaching_mode)::text = ANY ((ARRAY['ONLINE'::character varying, 'AT_HOME'::character varying])::text[])))
);


--
-- Name: tutor_prices_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tutor_prices_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tutor_prices_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tutor_prices_id_seq OWNED BY public.tutor_prices.id;


--
-- Name: tutor_service_areas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tutor_service_areas (
    id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    province character varying(100) NOT NULL,
    district character varying(100)
);


--
-- Name: tutor_service_areas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tutor_service_areas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tutor_service_areas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tutor_service_areas_id_seq OWNED BY public.tutor_service_areas.id;


--
-- Name: tutor_specialties; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tutor_specialties (
    id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    specialty character varying(100) NOT NULL,
    grade_level character varying(50),
    credential_id bigint,
    is_verified boolean DEFAULT false NOT NULL,
    verified_by bigint,
    verified_at timestamp with time zone
);


--
-- Name: tutor_specialties_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tutor_specialties_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tutor_specialties_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tutor_specialties_id_seq OWNED BY public.tutor_specialties.id;


--
-- Name: tutor_storage_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tutor_storage_subscriptions (
    id bigint NOT NULL,
    tutor_id bigint NOT NULL,
    tier_id bigint NOT NULL,
    duration_months smallint,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    granted_by bigint,
    CONSTRAINT chk_tutor_storage_subscriptions_duration CHECK (((duration_months IS NULL) OR (duration_months = ANY (ARRAY[1, 3, 12]))))
);


--
-- Name: tutor_storage_subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tutor_storage_subscriptions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tutor_storage_subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tutor_storage_subscriptions_id_seq OWNED BY public.tutor_storage_subscriptions.id;


--
-- Name: tutors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tutors (
    id bigint NOT NULL,
    address character varying(500),
    university character varying(200),
    education_status character varying(30),
    experience_years smallint,
    bio text,
    video_url character varying(500),
    profile_status character varying(20) NOT NULL,
    rejection_reason text,
    reviewed_by bigint,
    reviewed_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    hometown character varying(100),
    submitted_at timestamp with time zone,
    is_open_to_teaching boolean DEFAULT true NOT NULL,
    storage_tier_id bigint DEFAULT 1 NOT NULL,
    storage_tier_expires_at timestamp with time zone,
    CONSTRAINT chk_tutors_education_status CHECK (((education_status IS NULL) OR ((education_status)::text = ANY ((ARRAY['STUDENT'::character varying, 'GRADUATED'::character varying, 'LECTURER'::character varying])::text[])))),
    CONSTRAINT chk_tutors_experience_years CHECK (((experience_years IS NULL) OR (experience_years >= 0))),
    CONSTRAINT chk_tutors_profile_status CHECK (((profile_status)::text = ANY ((ARRAY['INCOMPLETE'::character varying, 'PENDING'::character varying, 'ACTIVE'::character varying, 'INACTIVE'::character varying, 'REJECTED'::character varying])::text[])))
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    username character varying(50) NOT NULL,
    password_hash character varying(255),
    full_name character varying(100) NOT NULL,
    email character varying(255),
    phone character varying(15),
    date_of_birth date,
    gender character varying(10),
    avatar_url character varying(500),
    role character varying(20) NOT NULL,
    status character varying(20) NOT NULL,
    must_change_password boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_users_gender CHECK (((gender IS NULL) OR ((gender)::text = ANY ((ARRAY['MALE'::character varying, 'FEMALE'::character varying, 'OTHER'::character varying])::text[])))),
    CONSTRAINT chk_users_role CHECK (((role)::text = ANY ((ARRAY['ADMIN'::character varying, 'RECEPTIONIST'::character varying, 'ACCOUNTANT'::character varying, 'TUTOR'::character varying, 'STUDENT'::character varying, 'PARENT'::character varying])::text[]))),
    CONSTRAINT chk_users_status CHECK (((status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying])::text[])))
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: v_student_skill_stats; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_student_skill_stats AS
 SELECT qa.student_id,
    qq.skill_id,
    count(*) FILTER (WHERE qa.is_correct) AS total_correct,
    count(*) FILTER (WHERE (NOT qa.is_correct)) AS total_incorrect,
    count(*) AS total_attempts,
    round(((count(*) FILTER (WHERE (NOT qa.is_correct)))::numeric / (NULLIF(count(*), 0))::numeric), 4) AS error_rate,
    max(qa.answered_at) AS last_practiced_at
   FROM (public.quiz_answers qa
     JOIN public.quiz_questions qq ON ((qq.id = qa.question_id)))
  WHERE (qq.skill_id IS NOT NULL)
  GROUP BY qa.student_id, qq.skill_id;


--
-- Name: VIEW v_student_skill_stats; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON VIEW public.v_student_skill_stats IS 'Raw SKP aggregates; mastery_score and confidence_score are calculated by the backend.';


--
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- Name: chat_outbox id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_outbox ALTER COLUMN id SET DEFAULT nextval('public.chat_outbox_id_seq'::regclass);


--
-- Name: chat_pii_events id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_pii_events ALTER COLUMN id SET DEFAULT nextval('public.chat_pii_events_id_seq'::regclass);


--
-- Name: chat_rooms id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms ALTER COLUMN id SET DEFAULT nextval('public.chat_rooms_id_seq'::regclass);


--
-- Name: class_applications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_applications ALTER COLUMN id SET DEFAULT nextval('public.class_applications_id_seq'::regclass);


--
-- Name: class_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_requests ALTER COLUMN id SET DEFAULT nextval('public.class_requests_id_seq'::regclass);


--
-- Name: class_schedules id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_schedules ALTER COLUMN id SET DEFAULT nextval('public.class_schedules_id_seq'::regclass);


--
-- Name: classes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes ALTER COLUMN id SET DEFAULT nextval('public.classes_id_seq'::regclass);


--
-- Name: complaint_attachments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaint_attachments ALTER COLUMN id SET DEFAULT nextval('public.complaint_attachments_id_seq'::regclass);


--
-- Name: complaints id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints ALTER COLUMN id SET DEFAULT nextval('public.complaints_id_seq'::regclass);


--
-- Name: lesson_materials id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson_materials ALTER COLUMN id SET DEFAULT nextval('public.session_materials_id_seq'::regclass);


--
-- Name: lessons id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lessons ALTER COLUMN id SET DEFAULT nextval('public.sessions_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: oauth_accounts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_accounts ALTER COLUMN id SET DEFAULT nextval('public.oauth_accounts_id_seq'::regclass);


--
-- Name: parents id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parents ALTER COLUMN id SET DEFAULT nextval('public.parents_id_seq'::regclass);


--
-- Name: payment_transaction_events id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transaction_events ALTER COLUMN id SET DEFAULT nextval('public.payment_transaction_events_id_seq'::regclass);


--
-- Name: payment_transactions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transactions ALTER COLUMN id SET DEFAULT nextval('public.payment_transactions_id_seq'::regclass);


--
-- Name: payments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments ALTER COLUMN id SET DEFAULT nextval('public.payments_id_seq'::regclass);


--
-- Name: platform_fee_policies id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_fee_policies ALTER COLUMN id SET DEFAULT nextval('public.platform_fee_policies_id_seq'::regclass);


--
-- Name: proposal_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proposal_messages ALTER COLUMN id SET DEFAULT nextval('public.proposal_messages_id_seq'::regclass);


--
-- Name: quiz_answers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_answers ALTER COLUMN id SET DEFAULT nextval('public.quiz_answers_id_seq'::regclass);


--
-- Name: quiz_questions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_questions ALTER COLUMN id SET DEFAULT nextval('public.quiz_questions_id_seq'::regclass);


--
-- Name: quizzes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quizzes ALTER COLUMN id SET DEFAULT nextval('public.quizzes_id_seq'::regclass);


--
-- Name: refunds id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds ALTER COLUMN id SET DEFAULT nextval('public.refunds_id_seq'::regclass);


--
-- Name: review_cards id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_cards ALTER COLUMN id SET DEFAULT nextval('public.review_cards_id_seq'::regclass);


--
-- Name: review_decks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_decks ALTER COLUMN id SET DEFAULT nextval('public.review_decks_id_seq'::regclass);


--
-- Name: schedule_exceptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exceptions ALTER COLUMN id SET DEFAULT nextval('public.session_exceptions_id_seq'::regclass);


--
-- Name: skills id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skills ALTER COLUMN id SET DEFAULT nextval('public.skills_id_seq'::regclass);


--
-- Name: spaced_repetition_reviews id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spaced_repetition_reviews ALTER COLUMN id SET DEFAULT nextval('public.spaced_repetition_reviews_id_seq'::regclass);


--
-- Name: storage_tiers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.storage_tiers ALTER COLUMN id SET DEFAULT nextval('public.storage_tiers_id_seq'::regclass);


--
-- Name: teaching_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teaching_logs ALTER COLUMN id SET DEFAULT nextval('public.teaching_logs_id_seq'::regclass);


--
-- Name: trial_report_task_histories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_task_histories ALTER COLUMN id SET DEFAULT nextval('public.trial_report_task_histories_id_seq'::regclass);


--
-- Name: trial_report_tasks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_tasks ALTER COLUMN id SET DEFAULT nextval('public.trial_report_tasks_id_seq'::regclass);


--
-- Name: trial_reports id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_reports ALTER COLUMN id SET DEFAULT nextval('public.trial_reports_id_seq'::regclass);


--
-- Name: tutor_availabilities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_availabilities ALTER COLUMN id SET DEFAULT nextval('public.tutor_availabilities_id_seq'::regclass);


--
-- Name: tutor_credentials id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_credentials ALTER COLUMN id SET DEFAULT nextval('public.tutor_credentials_id_seq'::regclass);


--
-- Name: tutor_prices id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_prices ALTER COLUMN id SET DEFAULT nextval('public.tutor_prices_id_seq'::regclass);


--
-- Name: tutor_service_areas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_service_areas ALTER COLUMN id SET DEFAULT nextval('public.tutor_service_areas_id_seq'::regclass);


--
-- Name: tutor_specialties id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_specialties ALTER COLUMN id SET DEFAULT nextval('public.tutor_specialties_id_seq'::regclass);


--
-- Name: tutor_storage_subscriptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_storage_subscriptions ALTER COLUMN id SET DEFAULT nextval('public.tutor_storage_subscriptions_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: chat_outbox chat_outbox_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_outbox
    ADD CONSTRAINT chat_outbox_pkey PRIMARY KEY (id);


--
-- Name: chat_pii_events chat_pii_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_pii_events
    ADD CONSTRAINT chat_pii_events_pkey PRIMARY KEY (id);


--
-- Name: chat_rooms chat_rooms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms
    ADD CONSTRAINT chat_rooms_pkey PRIMARY KEY (id);


--
-- Name: chat_rooms chat_rooms_rocket_room_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms
    ADD CONSTRAINT chat_rooms_rocket_room_id_key UNIQUE (rocket_room_id);


--
-- Name: class_applications class_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_applications
    ADD CONSTRAINT class_applications_pkey PRIMARY KEY (id);


--
-- Name: class_requests class_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_requests
    ADD CONSTRAINT class_requests_pkey PRIMARY KEY (id);


--
-- Name: class_schedules class_schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_schedules
    ADD CONSTRAINT class_schedules_pkey PRIMARY KEY (id);


--
-- Name: classes classes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes
    ADD CONSTRAINT classes_pkey PRIMARY KEY (id);


--
-- Name: classes classes_proposal_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes
    ADD CONSTRAINT classes_proposal_id_key UNIQUE (proposal_id);


--
-- Name: complaint_attachments complaint_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaint_attachments
    ADD CONSTRAINT complaint_attachments_pkey PRIMARY KEY (id);


--
-- Name: complaints complaints_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_pkey PRIMARY KEY (id);


--
-- Name: employees employees_employee_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_employee_code_key UNIQUE (employee_code);


--
-- Name: employees employees_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: oauth_accounts oauth_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_accounts
    ADD CONSTRAINT oauth_accounts_pkey PRIMARY KEY (id);


--
-- Name: oauth_accounts oauth_accounts_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_accounts
    ADD CONSTRAINT oauth_accounts_user_id_key UNIQUE (user_id);


--
-- Name: parents parents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parents
    ADD CONSTRAINT parents_pkey PRIMARY KEY (id);


--
-- Name: parents parents_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parents
    ADD CONSTRAINT parents_user_id_key UNIQUE (user_id);


--
-- Name: payment_transaction_events payment_transaction_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transaction_events
    ADD CONSTRAINT payment_transaction_events_pkey PRIMARY KEY (id);


--
-- Name: payment_transactions payment_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transactions
    ADD CONSTRAINT payment_transactions_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: invalidated_token pk_invalidated_token; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invalidated_token
    ADD CONSTRAINT pk_invalidated_token PRIMARY KEY (id);


--
-- Name: platform_fee_policies platform_fee_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_fee_policies
    ADD CONSTRAINT platform_fee_policies_pkey PRIMARY KEY (id);


--
-- Name: proposal_messages proposal_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proposal_messages
    ADD CONSTRAINT proposal_messages_pkey PRIMARY KEY (id);


--
-- Name: proposal_schedule_slots proposal_schedule_slots_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proposal_schedule_slots
    ADD CONSTRAINT proposal_schedule_slots_pkey PRIMARY KEY (proposal_id, day_of_week);


--
-- Name: quiz_answers quiz_answers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_answers
    ADD CONSTRAINT quiz_answers_pkey PRIMARY KEY (id);


--
-- Name: quiz_questions quiz_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_pkey PRIMARY KEY (id);


--
-- Name: quizzes quizzes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_pkey PRIMARY KEY (id);


--
-- Name: refunds refunds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_pkey PRIMARY KEY (id);


--
-- Name: review_cards review_cards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_cards
    ADD CONSTRAINT review_cards_pkey PRIMARY KEY (id);


--
-- Name: review_decks review_decks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_decks
    ADD CONSTRAINT review_decks_pkey PRIMARY KEY (id);


--
-- Name: rocket_chat_accounts rocket_chat_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rocket_chat_accounts
    ADD CONSTRAINT rocket_chat_accounts_pkey PRIMARY KEY (user_id);


--
-- Name: rocket_chat_accounts rocket_chat_accounts_rocket_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rocket_chat_accounts
    ADD CONSTRAINT rocket_chat_accounts_rocket_user_id_key UNIQUE (rocket_user_id);


--
-- Name: rocket_chat_accounts rocket_chat_accounts_rocket_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rocket_chat_accounts
    ADD CONSTRAINT rocket_chat_accounts_rocket_username_key UNIQUE (rocket_username);


--
-- Name: schedule_exceptions session_exceptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exceptions
    ADD CONSTRAINT session_exceptions_pkey PRIMARY KEY (id);


--
-- Name: lesson_materials session_materials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson_materials
    ADD CONSTRAINT session_materials_pkey PRIMARY KEY (id);


--
-- Name: lessons sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: skills skills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_pkey PRIMARY KEY (id);


--
-- Name: skills skills_skill_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_skill_code_key UNIQUE (skill_code);


--
-- Name: spaced_repetition_reviews spaced_repetition_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spaced_repetition_reviews
    ADD CONSTRAINT spaced_repetition_reviews_pkey PRIMARY KEY (id);


--
-- Name: storage_tiers storage_tiers_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.storage_tiers
    ADD CONSTRAINT storage_tiers_code_key UNIQUE (code);


--
-- Name: storage_tiers storage_tiers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.storage_tiers
    ADD CONSTRAINT storage_tiers_pkey PRIMARY KEY (id);


--
-- Name: student_settings student_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_settings
    ADD CONSTRAINT student_settings_pkey PRIMARY KEY (student_id);


--
-- Name: students students_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_pkey PRIMARY KEY (id);


--
-- Name: teaching_logs teaching_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teaching_logs
    ADD CONSTRAINT teaching_logs_pkey PRIMARY KEY (id);


--
-- Name: trial_report_task_histories trial_report_task_histories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_task_histories
    ADD CONSTRAINT trial_report_task_histories_pkey PRIMARY KEY (id);


--
-- Name: trial_report_tasks trial_report_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_tasks
    ADD CONSTRAINT trial_report_tasks_pkey PRIMARY KEY (id);


--
-- Name: trial_report_tasks trial_report_tasks_trial_report_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_tasks
    ADD CONSTRAINT trial_report_tasks_trial_report_id_key UNIQUE (trial_report_id);


--
-- Name: trial_reports trial_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_reports
    ADD CONSTRAINT trial_reports_pkey PRIMARY KEY (id);


--
-- Name: tutor_availabilities tutor_availabilities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_availabilities
    ADD CONSTRAINT tutor_availabilities_pkey PRIMARY KEY (id);


--
-- Name: tutor_credentials tutor_credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_credentials
    ADD CONSTRAINT tutor_credentials_pkey PRIMARY KEY (id);


--
-- Name: tutor_prices tutor_prices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_prices
    ADD CONSTRAINT tutor_prices_pkey PRIMARY KEY (id);


--
-- Name: tutor_service_areas tutor_service_areas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_service_areas
    ADD CONSTRAINT tutor_service_areas_pkey PRIMARY KEY (id);


--
-- Name: tutor_specialties tutor_specialties_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_specialties
    ADD CONSTRAINT tutor_specialties_pkey PRIMARY KEY (id);


--
-- Name: tutor_storage_subscriptions tutor_storage_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_storage_subscriptions
    ADD CONSTRAINT tutor_storage_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: tutors tutors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutors
    ADD CONSTRAINT tutors_pkey PRIMARY KEY (id);


--
-- Name: chat_rooms uq_chat_rooms_application; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms
    ADD CONSTRAINT uq_chat_rooms_application UNIQUE (class_application_id);


--
-- Name: class_applications uq_class_applications; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_applications
    ADD CONSTRAINT uq_class_applications UNIQUE (class_request_id, tutor_id);


--
-- Name: class_schedules uq_class_schedules; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_schedules
    ADD CONSTRAINT uq_class_schedules UNIQUE (class_id, day_of_week, start_time);


--
-- Name: oauth_accounts uq_oauth_accounts_provider_user; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_accounts
    ADD CONSTRAINT uq_oauth_accounts_provider_user UNIQUE (provider, provider_user_id);


--
-- Name: parents uq_parents_phone; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parents
    ADD CONSTRAINT uq_parents_phone UNIQUE (phone);


--
-- Name: payment_transaction_events uq_payment_transaction_events_idempotency; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transaction_events
    ADD CONSTRAINT uq_payment_transaction_events_idempotency UNIQUE (idempotency_key);


--
-- Name: payment_transactions uq_payment_transactions_provider_order; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transactions
    ADD CONSTRAINT uq_payment_transactions_provider_order UNIQUE (provider, provider_order_code);


--
-- Name: proposal_messages uq_proposal_room_version; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proposal_messages
    ADD CONSTRAINT uq_proposal_room_version UNIQUE (room_id, version);


--
-- Name: quiz_answers uq_quiz_answers_student_question; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_answers
    ADD CONSTRAINT uq_quiz_answers_student_question UNIQUE (student_id, question_id);


--
-- Name: quiz_questions uq_quiz_questions_number; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT uq_quiz_questions_number UNIQUE (quiz_id, question_number);


--
-- Name: review_decks uq_review_deck_name; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_decks
    ADD CONSTRAINT uq_review_deck_name UNIQUE (student_id, name);


--
-- Name: schedule_exceptions uq_schedule_exceptions; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exceptions
    ADD CONSTRAINT uq_schedule_exceptions UNIQUE (schedule_id, exception_date);


--
-- Name: trial_reports uq_trial_reports_class; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_reports
    ADD CONSTRAINT uq_trial_reports_class UNIQUE (class_id);


--
-- Name: tutor_availabilities uq_tutor_availabilities; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_availabilities
    ADD CONSTRAINT uq_tutor_availabilities UNIQUE (tutor_id, day_of_week, time_slot);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_phone_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_phone_key UNIQUE (phone);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_key UNIQUE (username);


--
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at DESC);


--
-- Name: idx_audit_logs_entity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_entity ON public.audit_logs USING btree (entity_type, entity_id);


--
-- Name: idx_audit_logs_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);


--
-- Name: idx_chat_outbox_due; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_outbox_due ON public.chat_outbox USING btree (status, next_attempt_at);


--
-- Name: idx_chat_pii_events_room; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_pii_events_room ON public.chat_pii_events USING btree (room_id, created_at DESC);


--
-- Name: idx_chat_pii_events_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_pii_events_type ON public.chat_pii_events USING btree (type, created_at DESC);


--
-- Name: idx_chat_rooms_parent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_rooms_parent ON public.chat_rooms USING btree (parent_id);


--
-- Name: idx_chat_rooms_tutor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_rooms_tutor ON public.chat_rooms USING btree (tutor_id);


--
-- Name: idx_class_applications_request_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_applications_request_id ON public.class_applications USING btree (class_request_id);


--
-- Name: idx_class_applications_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_applications_status ON public.class_applications USING btree (status);


--
-- Name: idx_class_applications_tutor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_applications_tutor_id ON public.class_applications USING btree (tutor_id);


--
-- Name: idx_class_requests_handled_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_requests_handled_by ON public.class_requests USING btree (handled_by);


--
-- Name: idx_class_requests_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_requests_parent_id ON public.class_requests USING btree (parent_id);


--
-- Name: idx_class_requests_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_requests_status ON public.class_requests USING btree (status);


--
-- Name: idx_class_requests_student_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_requests_student_id ON public.class_requests USING btree (student_id);


--
-- Name: idx_class_schedules_class_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_schedules_class_id ON public.class_schedules USING btree (class_id);


--
-- Name: idx_classes_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_classes_status ON public.classes USING btree (status);


--
-- Name: idx_classes_student_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_classes_student_id ON public.classes USING btree (student_id);


--
-- Name: idx_classes_tutor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_classes_tutor_id ON public.classes USING btree (tutor_id);


--
-- Name: idx_complaint_attachments_complaint_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_complaint_attachments_complaint_id ON public.complaint_attachments USING btree (complaint_id);


--
-- Name: idx_complaints_class_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_complaints_class_id ON public.complaints USING btree (class_id);


--
-- Name: idx_complaints_class_request_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_complaints_class_request_id ON public.complaints USING btree (class_request_id);


--
-- Name: idx_complaints_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_complaints_status ON public.complaints USING btree (status);


--
-- Name: idx_fee_policies_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fee_policies_lookup ON public.platform_fee_policies USING btree (class_type, effective_from DESC);


--
-- Name: idx_lesson_materials_lesson_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lesson_materials_lesson_id ON public.lesson_materials USING btree (lesson_id);


--
-- Name: idx_lessons_class_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lessons_class_status ON public.lessons USING btree (class_id, status);


--
-- Name: idx_notifications_user_unread; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user_unread ON public.notifications USING btree (user_id, is_read, created_at DESC);


--
-- Name: idx_oauth_accounts_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_oauth_accounts_email ON public.oauth_accounts USING btree (email);


--
-- Name: idx_payment_transaction_events_transaction; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_transaction_events_transaction ON public.payment_transaction_events USING btree (transaction_id, created_at DESC);


--
-- Name: idx_payment_transactions_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_transactions_created_at ON public.payment_transactions USING btree (created_at DESC);


--
-- Name: idx_payment_transactions_paid_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_transactions_paid_at ON public.payment_transactions USING btree (paid_at DESC);


--
-- Name: idx_payment_transactions_payment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_transactions_payment_id ON public.payment_transactions USING btree (payment_id);


--
-- Name: idx_payment_transactions_payment_pending; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_transactions_payment_pending ON public.payment_transactions USING btree (payment_id, status, created_at DESC);


--
-- Name: idx_payment_transactions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_transactions_status ON public.payment_transactions USING btree (status);


--
-- Name: idx_payments_class_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payments_class_id ON public.payments USING btree (class_id);


--
-- Name: idx_payments_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payments_status ON public.payments USING btree (status);


--
-- Name: idx_proposal_room; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_proposal_room ON public.proposal_messages USING btree (room_id);


--
-- Name: idx_proposal_status_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_proposal_status_expires ON public.proposal_messages USING btree (status, expires_at);


--
-- Name: idx_quiz_answers_next_review; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_answers_next_review ON public.quiz_answers USING btree (student_id, next_review) WHERE (next_review IS NOT NULL);


--
-- Name: idx_quiz_answers_question_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_answers_question_id ON public.quiz_answers USING btree (question_id);


--
-- Name: idx_quiz_answers_student_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_answers_student_id ON public.quiz_answers USING btree (student_id);


--
-- Name: idx_quiz_questions_quiz_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_questions_quiz_id ON public.quiz_questions USING btree (quiz_id);


--
-- Name: idx_quiz_questions_skill_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_questions_skill_id ON public.quiz_questions USING btree (skill_id);


--
-- Name: idx_quizzes_lesson_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quizzes_lesson_id ON public.quizzes USING btree (lesson_id);


--
-- Name: idx_quizzes_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quizzes_status ON public.quizzes USING btree (status);


--
-- Name: idx_refunds_complaint_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_refunds_complaint_id ON public.refunds USING btree (complaint_id);


--
-- Name: idx_refunds_payment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_refunds_payment_id ON public.refunds USING btree (payment_id);


--
-- Name: idx_refunds_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_refunds_status ON public.refunds USING btree (status);


--
-- Name: idx_review_card_due; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_review_card_due ON public.review_cards USING btree (student_id, next_review) WHERE (next_review IS NOT NULL);


--
-- Name: idx_review_decks_student; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_review_decks_student ON public.review_decks USING btree (student_id);


--
-- Name: idx_schedule_exceptions_class_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_schedule_exceptions_class_date ON public.schedule_exceptions USING btree (class_id, exception_date);


--
-- Name: idx_skills_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_skills_category ON public.skills USING btree (category);


--
-- Name: idx_spaced_review_student_rated; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_spaced_review_student_rated ON public.spaced_repetition_reviews USING btree (student_id, rated_at DESC);


--
-- Name: idx_students_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_students_parent_id ON public.students USING btree (parent_id);


--
-- Name: idx_teaching_logs_class_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_teaching_logs_class_date ON public.teaching_logs USING btree (class_id, log_date);


--
-- Name: idx_trial_report_task_histories_task; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_trial_report_task_histories_task ON public.trial_report_task_histories USING btree (task_id, created_at DESC);


--
-- Name: idx_trial_report_tasks_assigned_to; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_trial_report_tasks_assigned_to ON public.trial_report_tasks USING btree (assigned_to, status);


--
-- Name: idx_trial_report_tasks_queue; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_trial_report_tasks_queue ON public.trial_report_tasks USING btree (status, created_at DESC);


--
-- Name: idx_trial_reports_class_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_trial_reports_class_created ON public.trial_reports USING btree (class_id, created_at DESC);


--
-- Name: idx_tutor_availabilities_tutor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_availabilities_tutor_id ON public.tutor_availabilities USING btree (tutor_id);


--
-- Name: idx_tutor_credentials_is_verified; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_credentials_is_verified ON public.tutor_credentials USING btree (is_verified);


--
-- Name: idx_tutor_credentials_tutor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_credentials_tutor_id ON public.tutor_credentials USING btree (tutor_id);


--
-- Name: idx_tutor_credentials_verified_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_credentials_verified_by ON public.tutor_credentials USING btree (verified_by);


--
-- Name: idx_tutor_prices_teaching_mode; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_prices_teaching_mode ON public.tutor_prices USING btree (teaching_mode);


--
-- Name: idx_tutor_prices_tutor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_prices_tutor_id ON public.tutor_prices USING btree (tutor_id);


--
-- Name: idx_tutor_service_areas_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_service_areas_location ON public.tutor_service_areas USING btree (province, district);


--
-- Name: idx_tutor_service_areas_tutor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_service_areas_tutor_id ON public.tutor_service_areas USING btree (tutor_id);


--
-- Name: idx_tutor_specialties_credential_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_specialties_credential_id ON public.tutor_specialties USING btree (credential_id);


--
-- Name: idx_tutor_specialties_is_verified; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_specialties_is_verified ON public.tutor_specialties USING btree (is_verified);


--
-- Name: idx_tutor_specialties_search; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_specialties_search ON public.tutor_specialties USING btree (specialty, grade_level);


--
-- Name: idx_tutor_specialties_tutor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_specialties_tutor_id ON public.tutor_specialties USING btree (tutor_id);


--
-- Name: idx_tutor_specialties_verified_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_specialties_verified_by ON public.tutor_specialties USING btree (verified_by);


--
-- Name: idx_tutor_storage_subscriptions_tutor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutor_storage_subscriptions_tutor_id ON public.tutor_storage_subscriptions USING btree (tutor_id);


--
-- Name: idx_tutors_hometown; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutors_hometown ON public.tutors USING btree (hometown);


--
-- Name: idx_tutors_open_teaching; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutors_open_teaching ON public.tutors USING btree (is_open_to_teaching) WHERE (is_open_to_teaching = true);


--
-- Name: idx_tutors_pending; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutors_pending ON public.tutors USING btree (profile_status, submitted_at);


--
-- Name: idx_tutors_profile_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutors_profile_status ON public.tutors USING btree (profile_status);


--
-- Name: idx_tutors_reviewed_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tutors_reviewed_by ON public.tutors USING btree (reviewed_by);


--
-- Name: uq_chat_rooms_direct_pair; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_chat_rooms_direct_pair ON public.chat_rooms USING btree (parent_id, tutor_id) WHERE ((room_type)::text = 'DIRECT'::text);


--
-- Name: uq_class_requests_one_live_posting; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_class_requests_one_live_posting ON public.class_requests USING btree (parent_id) WHERE (((source)::text = 'POSTING'::text) AND ((status)::text = ANY ((ARRAY['NEW'::character varying, 'OPEN'::character varying])::text[])));


--
-- Name: uq_classes_one_current_per_request; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_classes_one_current_per_request ON public.classes USING btree (class_request_id) WHERE ((status)::text = ANY ((ARRAY['TRIAL'::character varying, 'ACTIVE'::character varying])::text[]));


--
-- Name: uq_payment_transaction_events_provider_event; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_payment_transaction_events_provider_event ON public.payment_transaction_events USING btree (transaction_id, provider_event_id) WHERE (provider_event_id IS NOT NULL);


--
-- Name: uq_payments_paid_transaction_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_payments_paid_transaction_id ON public.payments USING btree (paid_transaction_id) WHERE (paid_transaction_id IS NOT NULL);


--
-- Name: uq_proposal_pending_student; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_proposal_pending_student ON public.proposal_messages USING btree (room_id, student_id) WHERE (((status)::text = 'PENDING'::text) AND (student_id IS NOT NULL));


--
-- Name: uq_proposal_pending_student_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_proposal_pending_student_name ON public.proposal_messages USING btree (room_id, lower((student_name)::text)) WHERE (((status)::text = 'PENDING'::text) AND (student_id IS NULL));


--
-- Name: uq_proposal_rocket_message; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_proposal_rocket_message ON public.proposal_messages USING btree (rocket_message_id) WHERE (rocket_message_id IS NOT NULL);


--
-- Name: uq_refunds_one_open_or_paid_per_complaint; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_refunds_one_open_or_paid_per_complaint ON public.refunds USING btree (complaint_id) WHERE ((status)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying])::text[]));


--
-- Name: uq_review_card_deck; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_review_card_deck ON public.review_cards USING btree (student_id, deck_id, question_text, cefr_level);


--
-- Name: uq_spaced_review_pending; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_spaced_review_pending ON public.spaced_repetition_reviews USING btree (student_id, card_id) WHERE (rating IS NULL);


--
-- Name: uq_teaching_logs_one_per_slot; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_teaching_logs_one_per_slot ON public.teaching_logs USING btree (class_id, log_date, start_time);


--
-- Name: students trg_student_default_review_deck; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_student_default_review_deck AFTER INSERT ON public.students FOR EACH ROW EXECUTE FUNCTION public.create_default_review_deck();


--
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: chat_outbox chat_outbox_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_outbox
    ADD CONSTRAINT chat_outbox_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.chat_rooms(id);


--
-- Name: chat_pii_events chat_pii_events_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_pii_events
    ADD CONSTRAINT chat_pii_events_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(id);


--
-- Name: chat_pii_events chat_pii_events_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_pii_events
    ADD CONSTRAINT chat_pii_events_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.chat_rooms(id);


--
-- Name: chat_pii_events chat_pii_events_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_pii_events
    ADD CONSTRAINT chat_pii_events_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: chat_rooms chat_rooms_class_application_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms
    ADD CONSTRAINT chat_rooms_class_application_id_fkey FOREIGN KEY (class_application_id) REFERENCES public.class_applications(id) ON DELETE SET NULL;


--
-- Name: chat_rooms chat_rooms_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms
    ADD CONSTRAINT chat_rooms_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.parents(id);


--
-- Name: chat_rooms chat_rooms_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms
    ADD CONSTRAINT chat_rooms_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id);


--
-- Name: class_applications class_applications_class_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_applications
    ADD CONSTRAINT class_applications_class_request_id_fkey FOREIGN KEY (class_request_id) REFERENCES public.class_requests(id) ON DELETE CASCADE;


--
-- Name: class_applications class_applications_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_applications
    ADD CONSTRAINT class_applications_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id);


--
-- Name: class_requests class_requests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_requests
    ADD CONSTRAINT class_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: class_requests class_requests_handled_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_requests
    ADD CONSTRAINT class_requests_handled_by_fkey FOREIGN KEY (handled_by) REFERENCES public.users(id);


--
-- Name: class_requests class_requests_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_requests
    ADD CONSTRAINT class_requests_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.parents(id);


--
-- Name: class_requests class_requests_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_requests
    ADD CONSTRAINT class_requests_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id);


--
-- Name: class_schedules class_schedules_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_schedules
    ADD CONSTRAINT class_schedules_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;


--
-- Name: classes classes_class_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes
    ADD CONSTRAINT classes_class_request_id_fkey FOREIGN KEY (class_request_id) REFERENCES public.class_requests(id);


--
-- Name: classes classes_proposal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes
    ADD CONSTRAINT classes_proposal_id_fkey FOREIGN KEY (proposal_id) REFERENCES public.proposal_messages(id);


--
-- Name: classes classes_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes
    ADD CONSTRAINT classes_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id);


--
-- Name: classes classes_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.classes
    ADD CONSTRAINT classes_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id);


--
-- Name: complaint_attachments complaint_attachments_complaint_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaint_attachments
    ADD CONSTRAINT complaint_attachments_complaint_id_fkey FOREIGN KEY (complaint_id) REFERENCES public.complaints(id) ON DELETE CASCADE;


--
-- Name: complaint_attachments complaint_attachments_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaint_attachments
    ADD CONSTRAINT complaint_attachments_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.users(id);


--
-- Name: complaints complaints_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id);


--
-- Name: complaints complaints_class_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_class_request_id_fkey FOREIGN KEY (class_request_id) REFERENCES public.class_requests(id);


--
-- Name: complaints complaints_received_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_received_by_fkey FOREIGN KEY (received_by) REFERENCES public.users(id);


--
-- Name: complaints complaints_resolved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_resolved_by_fkey FOREIGN KEY (resolved_by) REFERENCES public.users(id);


--
-- Name: employees employees_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_id_fkey FOREIGN KEY (id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: spaced_repetition_reviews fk_review_review_card; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spaced_repetition_reviews
    ADD CONSTRAINT fk_review_review_card FOREIGN KEY (card_id) REFERENCES public.review_cards(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: oauth_accounts oauth_accounts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.oauth_accounts
    ADD CONSTRAINT oauth_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: parents parents_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parents
    ADD CONSTRAINT parents_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: payment_transaction_events payment_transaction_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transaction_events
    ADD CONSTRAINT payment_transaction_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: payment_transaction_events payment_transaction_events_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transaction_events
    ADD CONSTRAINT payment_transaction_events_transaction_id_fkey FOREIGN KEY (transaction_id) REFERENCES public.payment_transactions(id) ON DELETE CASCADE;


--
-- Name: payment_transactions payment_transactions_linked_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transactions
    ADD CONSTRAINT payment_transactions_linked_by_fkey FOREIGN KEY (linked_by) REFERENCES public.users(id);


--
-- Name: payment_transactions payment_transactions_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_transactions
    ADD CONSTRAINT payment_transactions_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES public.payments(id);


--
-- Name: payments payments_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id);


--
-- Name: platform_fee_policies platform_fee_policies_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_fee_policies
    ADD CONSTRAINT platform_fee_policies_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: proposal_messages proposal_messages_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proposal_messages
    ADD CONSTRAINT proposal_messages_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.chat_rooms(id);


--
-- Name: proposal_messages proposal_messages_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proposal_messages
    ADD CONSTRAINT proposal_messages_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id);


--
-- Name: proposal_messages proposal_messages_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proposal_messages
    ADD CONSTRAINT proposal_messages_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id);


--
-- Name: proposal_schedule_slots proposal_schedule_slots_proposal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proposal_schedule_slots
    ADD CONSTRAINT proposal_schedule_slots_proposal_id_fkey FOREIGN KEY (proposal_id) REFERENCES public.proposal_messages(id) ON DELETE CASCADE;


--
-- Name: quiz_answers quiz_answers_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_answers
    ADD CONSTRAINT quiz_answers_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.quiz_questions(id) ON DELETE CASCADE;


--
-- Name: quiz_answers quiz_answers_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_answers
    ADD CONSTRAINT quiz_answers_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id);


--
-- Name: quiz_questions quiz_questions_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;


--
-- Name: quiz_questions quiz_questions_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE SET NULL;


--
-- Name: quizzes quizzes_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_session_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- Name: refunds refunds_complaint_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_complaint_id_fkey FOREIGN KEY (complaint_id) REFERENCES public.complaints(id);


--
-- Name: refunds refunds_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES public.payments(id);


--
-- Name: refunds refunds_processed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_processed_by_fkey FOREIGN KEY (processed_by) REFERENCES public.users(id);


--
-- Name: refunds refunds_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.users(id);


--
-- Name: review_cards review_cards_deck_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_cards
    ADD CONSTRAINT review_cards_deck_id_fkey FOREIGN KEY (deck_id) REFERENCES public.review_decks(id) ON DELETE CASCADE;


--
-- Name: review_cards review_cards_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_cards
    ADD CONSTRAINT review_cards_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: review_decks review_decks_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_decks
    ADD CONSTRAINT review_decks_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: rocket_chat_accounts rocket_chat_accounts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rocket_chat_accounts
    ADD CONSTRAINT rocket_chat_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: schedule_exceptions session_exceptions_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exceptions
    ADD CONSTRAINT session_exceptions_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;


--
-- Name: schedule_exceptions session_exceptions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exceptions
    ADD CONSTRAINT session_exceptions_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: schedule_exceptions session_exceptions_schedule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_exceptions
    ADD CONSTRAINT session_exceptions_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.class_schedules(id) ON DELETE CASCADE;


--
-- Name: lesson_materials session_materials_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson_materials
    ADD CONSTRAINT session_materials_session_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- Name: lesson_materials session_materials_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lesson_materials
    ADD CONSTRAINT session_materials_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.users(id);


--
-- Name: lessons sessions_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT sessions_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;


--
-- Name: spaced_repetition_reviews spaced_repetition_reviews_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spaced_repetition_reviews
    ADD CONSTRAINT spaced_repetition_reviews_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_settings student_settings_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_settings
    ADD CONSTRAINT student_settings_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: students students_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_id_fkey FOREIGN KEY (id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: students students_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.parents(id);


--
-- Name: teaching_logs teaching_logs_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teaching_logs
    ADD CONSTRAINT teaching_logs_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;


--
-- Name: trial_report_task_histories trial_report_task_histories_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_task_histories
    ADD CONSTRAINT trial_report_task_histories_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: trial_report_task_histories trial_report_task_histories_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_task_histories
    ADD CONSTRAINT trial_report_task_histories_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.trial_report_tasks(id) ON DELETE CASCADE;


--
-- Name: trial_report_tasks trial_report_tasks_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_tasks
    ADD CONSTRAINT trial_report_tasks_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id);


--
-- Name: trial_report_tasks trial_report_tasks_resolved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_tasks
    ADD CONSTRAINT trial_report_tasks_resolved_by_fkey FOREIGN KEY (resolved_by) REFERENCES public.users(id);


--
-- Name: trial_report_tasks trial_report_tasks_trial_report_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_report_tasks
    ADD CONSTRAINT trial_report_tasks_trial_report_id_fkey FOREIGN KEY (trial_report_id) REFERENCES public.trial_reports(id) ON DELETE CASCADE;


--
-- Name: trial_reports trial_reports_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_reports
    ADD CONSTRAINT trial_reports_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;


--
-- Name: trial_reports trial_reports_reported_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trial_reports
    ADD CONSTRAINT trial_reports_reported_by_fkey FOREIGN KEY (reported_by) REFERENCES public.users(id);


--
-- Name: tutor_availabilities tutor_availabilities_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_availabilities
    ADD CONSTRAINT tutor_availabilities_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id) ON DELETE CASCADE;


--
-- Name: tutor_credentials tutor_credentials_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_credentials
    ADD CONSTRAINT tutor_credentials_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id) ON DELETE CASCADE;


--
-- Name: tutor_credentials tutor_credentials_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_credentials
    ADD CONSTRAINT tutor_credentials_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES public.users(id);


--
-- Name: tutor_prices tutor_prices_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_prices
    ADD CONSTRAINT tutor_prices_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id) ON DELETE CASCADE;


--
-- Name: tutor_service_areas tutor_service_areas_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_service_areas
    ADD CONSTRAINT tutor_service_areas_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id) ON DELETE CASCADE;


--
-- Name: tutor_specialties tutor_specialties_credential_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_specialties
    ADD CONSTRAINT tutor_specialties_credential_id_fkey FOREIGN KEY (credential_id) REFERENCES public.tutor_credentials(id) ON DELETE SET NULL;


--
-- Name: tutor_specialties tutor_specialties_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_specialties
    ADD CONSTRAINT tutor_specialties_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id) ON DELETE CASCADE;


--
-- Name: tutor_specialties tutor_specialties_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_specialties
    ADD CONSTRAINT tutor_specialties_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES public.users(id);


--
-- Name: tutor_storage_subscriptions tutor_storage_subscriptions_granted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_storage_subscriptions
    ADD CONSTRAINT tutor_storage_subscriptions_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES public.users(id);


--
-- Name: tutor_storage_subscriptions tutor_storage_subscriptions_tier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_storage_subscriptions
    ADD CONSTRAINT tutor_storage_subscriptions_tier_id_fkey FOREIGN KEY (tier_id) REFERENCES public.storage_tiers(id);


--
-- Name: tutor_storage_subscriptions tutor_storage_subscriptions_tutor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutor_storage_subscriptions
    ADD CONSTRAINT tutor_storage_subscriptions_tutor_id_fkey FOREIGN KEY (tutor_id) REFERENCES public.tutors(id) ON DELETE CASCADE;


--
-- Name: tutors tutors_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutors
    ADD CONSTRAINT tutors_id_fkey FOREIGN KEY (id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: tutors tutors_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutors
    ADD CONSTRAINT tutors_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(id);


--
-- Name: tutors tutors_storage_tier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tutors
    ADD CONSTRAINT tutors_storage_tier_id_fkey FOREIGN KEY (storage_tier_id) REFERENCES public.storage_tiers(id);


--
-- Final development schema consolidation.
-- V1-V16 are intentionally flattened into this baseline migration.

ALTER TABLE public.parents
    ALTER COLUMN purpose TYPE character varying(255);
ALTER TABLE public.parents DROP CONSTRAINT IF EXISTS chk_parents_purpose;

ALTER TABLE public.class_requests
    ALTER COLUMN parent_id DROP NOT NULL,
    ALTER COLUMN purpose TYPE character varying(255);
ALTER TABLE public.class_requests
    ADD COLUMN IF NOT EXISTS contact_name character varying(100),
    ADD COLUMN IF NOT EXISTS contact_phone character varying(15),
    ADD COLUMN IF NOT EXISTS parent_hidden_at timestamp with time zone,
    ADD COLUMN IF NOT EXISTS applicant_notified_at timestamp with time zone,
    ADD COLUMN IF NOT EXISTS assigned_staff_id bigint REFERENCES public.users(id);
ALTER TABLE public.class_requests DROP CONSTRAINT IF EXISTS chk_class_requests_purpose;
ALTER TABLE public.class_requests DROP CONSTRAINT IF EXISTS chk_class_requests_source;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_source
    CHECK (source IN ('STAFF', 'POSTING', 'CONSULT'));
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_parent
    CHECK (parent_id IS NOT NULL OR (source = 'CONSULT' AND status IN ('NEW', 'CANCELLED') AND contact_phone IS NOT NULL));
CREATE INDEX IF NOT EXISTS idx_class_requests_assigned_staff ON public.class_requests (assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_class_requests_contact_phone ON public.class_requests (contact_phone) WHERE contact_phone IS NOT NULL;
DROP INDEX IF EXISTS public.uq_class_requests_one_live_posting;

ALTER TABLE public.chat_rooms
    ADD COLUMN IF NOT EXISTS assigned_staff_id bigint REFERENCES public.users(id),
    ADD COLUMN IF NOT EXISTS assigned_at timestamp with time zone,
    ADD COLUMN IF NOT EXISTS assigned_by bigint REFERENCES public.users(id),
    ADD COLUMN IF NOT EXISTS disabled_at timestamp with time zone,
    ADD COLUMN IF NOT EXISTS disabled_by bigint REFERENCES public.users(id),
    ADD COLUMN IF NOT EXISTS disabled_reason varchar(500),
    ADD COLUMN IF NOT EXISTS parent_hidden_at timestamp with time zone;
CREATE INDEX IF NOT EXISTS idx_chat_rooms_assigned_staff ON public.chat_rooms(assigned_staff_id);
ALTER TABLE public.chat_pii_events ADD COLUMN IF NOT EXISTS rc_message_id varchar(64);
CREATE TABLE IF NOT EXISTS public.chat_room_assignments (
    id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    room_id bigint NOT NULL REFERENCES public.chat_rooms(id),
    staff_id bigint NOT NULL REFERENCES public.users(id),
    assigned_by bigint NOT NULL REFERENCES public.users(id),
    action varchar(20) NOT NULL CHECK (action IN ('ASSIGNED', 'REASSIGNED', 'RELEASED')),
    reason varchar(500),
    created_at timestamp with time zone NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chat_room_assignments_room ON public.chat_room_assignments(room_id, id DESC);

ALTER TABLE public.trial_reports DROP CONSTRAINT IF EXISTS uq_trial_reports_class;

ALTER TABLE public.quizzes DROP COLUMN IF EXISTS deadline;
ALTER TABLE public.quizzes DROP COLUMN IF EXISTS started_at;
ALTER TABLE public.quizzes DROP CONSTRAINT IF EXISTS chk_quizzes_status;
ALTER TABLE public.quizzes ADD CONSTRAINT chk_quizzes_status CHECK (status IN ('DRAFT', 'ASSIGNED'));

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
    id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    quiz_id bigint NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
    student_id bigint NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    started_at timestamp with time zone NOT NULL DEFAULT now(),
    completed_at timestamp with time zone,
    status varchar(20) NOT NULL,
    correct_count integer NOT NULL DEFAULT 0,
    total_questions integer NOT NULL,
    elo_change integer NOT NULL DEFAULT 0,
    CONSTRAINT chk_quiz_attempts_status CHECK (status IN ('ACTIVE', 'COMPLETED')),
    CONSTRAINT chk_quiz_attempts_counts CHECK (correct_count >= 0 AND total_questions >= 0)
);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_history ON public.quiz_attempts (quiz_id, student_id, started_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_quiz_attempts_active_student_quiz ON public.quiz_attempts (quiz_id, student_id) WHERE status = 'ACTIVE';
ALTER TABLE public.quiz_answers ADD COLUMN IF NOT EXISTS attempt_id bigint;
ALTER TABLE public.quiz_answers DROP CONSTRAINT IF EXISTS uq_quiz_answers_student_question;
ALTER TABLE public.quiz_answers ADD CONSTRAINT quiz_answers_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES public.quiz_attempts(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS uq_quiz_answers_attempt_question ON public.quiz_answers (attempt_id, question_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_attempt_id ON public.quiz_answers (attempt_id);

CREATE TABLE public.class_skills (
    id BIGSERIAL PRIMARY KEY,
    class_id BIGINT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_by BIGINT NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_class_skills_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    CONSTRAINT chk_class_skills_name CHECK (length(trim(name)) > 0)
);
CREATE UNIQUE INDEX uq_class_skills_name ON public.class_skills (class_id, lower(trim(name)));
CREATE INDEX idx_class_skills_class_status ON public.class_skills (class_id, status);

DROP VIEW IF EXISTS public.v_student_skill_stats;
ALTER TABLE public.quiz_questions DROP CONSTRAINT IF EXISTS quiz_questions_skill_id_fkey;
DROP INDEX IF EXISTS public.idx_quiz_questions_skill_id;
ALTER TABLE public.quiz_questions ADD COLUMN class_skill_id BIGINT;
ALTER TABLE public.quiz_questions ADD CONSTRAINT quiz_questions_class_skill_id_fkey
    FOREIGN KEY (class_skill_id) REFERENCES public.class_skills(id) ON DELETE RESTRICT;
CREATE INDEX idx_quiz_questions_class_skill_id ON public.quiz_questions(class_skill_id);
ALTER TABLE public.quiz_questions DROP COLUMN skill_id;
CREATE VIEW public.v_student_skill_stats AS
SELECT qa.student_id,
       qq.class_skill_id AS skill_id,
       l.class_id,
       COUNT(*) FILTER (WHERE qa.is_correct) AS total_correct,
       COUNT(*) FILTER (WHERE NOT qa.is_correct) AS total_incorrect,
       COUNT(*) AS total_attempts,
       ROUND((COUNT(*) FILTER (WHERE NOT qa.is_correct))::numeric / NULLIF(COUNT(*), 0)::numeric, 4) AS error_rate,
       MAX(qa.answered_at) AS last_practiced_at
FROM public.quiz_answers qa
JOIN public.quiz_questions qq ON qq.id = qa.question_id
JOIN public.quizzes q ON q.id = qq.quiz_id
JOIN public.lessons l ON l.id = q.lesson_id
WHERE qq.class_skill_id IS NOT NULL
GROUP BY qa.student_id, qq.class_skill_id, l.class_id;
DROP TABLE public.skills;

-- Development baseline additions formerly maintained as V15-V17.

-- Class request inbox workflow.
ALTER TABLE public.class_requests DROP CONSTRAINT IF EXISTS chk_class_requests_status;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_status
    CHECK (status IN ('NEW', 'WORKING', 'OPEN', 'MATCHED', 'REMATCH', 'CANCELLED'));

ALTER TABLE public.class_requests DROP CONSTRAINT IF EXISTS chk_class_requests_ready;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_ready CHECK (
    (status IN ('NEW', 'WORKING', 'CANCELLED') OR class_requirement IS NOT NULL)
    AND (status IN ('NEW', 'WORKING', 'OPEN', 'CANCELLED') OR student_id IS NOT NULL)
);

ALTER TABLE public.class_requests
    ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS unassigned_reminded_at TIMESTAMPTZ;

UPDATE public.class_requests
SET assigned_at = created_at
WHERE assigned_staff_id IS NOT NULL AND assigned_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_class_requests_status_assigned
    ON public.class_requests (status, assigned_staff_id);

CREATE TABLE public.class_request_events (
    id BIGSERIAL PRIMARY KEY,
    class_request_id BIGINT NOT NULL REFERENCES public.class_requests (id) ON DELETE CASCADE,
    actor_id BIGINT REFERENCES public.users (id),
    target_staff_id BIGINT REFERENCES public.users (id),
    action VARCHAR(20) NOT NULL
        CHECK (action IN ('AUTO_ASSIGN', 'CLAIM', 'RELEASE', 'START', 'TRANSFER')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_class_request_events_request
    ON public.class_request_events (class_request_id, created_at);

-- Public payment link for the parent's first tuition payment.
ALTER TABLE public.payments ADD COLUMN public_token VARCHAR(64);
CREATE UNIQUE INDEX uq_payments_public_token
    ON public.payments (public_token)
    WHERE public_token IS NOT NULL;

-- Tutor payout after the parent's first tuition payment.
CREATE TABLE public.tutor_payouts (
    id BIGSERIAL PRIMARY KEY,
    payment_id BIGINT NOT NULL UNIQUE REFERENCES public.payments (id),
    tutor_id BIGINT NOT NULL REFERENCES public.users (id),
    amount NUMERIC(12,0) NOT NULL CHECK (amount >= 0),
    due_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID')),
    paid_amount NUMERIC(12,0),
    recipient_name VARCHAR(100),
    bank_name VARCHAR(100),
    bank_account_number VARCHAR(30),
    proof_url VARCHAR(500),
    paid_by BIGINT REFERENCES public.users (id),
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tutor_payouts_tutor_id ON public.tutor_payouts (tutor_id);

-- PostgreSQL database dump complete
--



