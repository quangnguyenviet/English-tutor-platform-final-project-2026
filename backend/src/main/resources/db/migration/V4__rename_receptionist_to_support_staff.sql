-- Đổi tên vai trò RECEPTIONIST (lễ tân) thành SUPPORT_STAFF (nhân viên hỗ trợ).
ALTER TABLE public.users DROP CONSTRAINT chk_users_role;

UPDATE public.users SET role = 'SUPPORT_STAFF' WHERE role = 'RECEPTIONIST';
UPDATE public.users SET username = 'support-staff' WHERE username = 'receptionist';
UPDATE public.users SET email = 'support-staff@englishpath.local' WHERE email = 'receptionist@englishpath.local';

ALTER TABLE public.users ADD CONSTRAINT chk_users_role
    CHECK (((role)::text = ANY (ARRAY[('ADMIN'::character varying)::text, ('SUPPORT_STAFF'::character varying)::text, ('ACCOUNTANT'::character varying)::text, ('TUTOR'::character varying)::text, ('STUDENT'::character varying)::text, ('PARENT'::character varying)::text])));
