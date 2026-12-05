-- Lễ tân được bác báo cáo dạy thử thất bại để lớp học thử tiếp, nên một lớp có thể có nhiều báo cáo.
-- Báo cáo bị bác được đánh dấu ở trial_report_tasks.resolution = 'REPORT_REJECTED'.
ALTER TABLE public.trial_reports DROP CONSTRAINT uq_trial_reports_class;
