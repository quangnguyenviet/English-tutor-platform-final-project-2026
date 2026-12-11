-- SĐT là duy nhất giữa các tài khoản: ghi bù users.phone cho tài khoản phụ huynh cũ.
-- Số đã thuộc tài khoản khác thì để nguyên, trung tâm xử lý tay.
UPDATE users u SET phone = p.phone
FROM parents p
WHERE p.user_id = u.id
  AND u.phone IS NULL
  AND p.phone IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM users other WHERE other.phone = p.phone);
