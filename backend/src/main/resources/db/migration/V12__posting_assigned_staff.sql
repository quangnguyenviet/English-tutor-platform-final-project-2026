-- Lễ tân phụ trách tin đăng của phụ huynh. Tách khỏi handled_by (người thao tác gần nhất, bị ghi đè).
ALTER TABLE class_requests
    ADD COLUMN assigned_staff_id BIGINT REFERENCES users (id);

CREATE INDEX idx_class_requests_assigned_staff ON class_requests (assigned_staff_id);
