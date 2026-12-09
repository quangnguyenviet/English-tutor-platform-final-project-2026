-- Phòng chat Rocket.Chat giữa học sinh và gia sư của một lớp (mỗi lớp một phòng, tạo khi có tin đầu tiên).
CREATE TABLE public.class_chat_rooms (
    class_id bigint PRIMARY KEY REFERENCES public.classes(id) ON DELETE CASCADE,
    rocket_room_id character varying(64) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
