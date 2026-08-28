-- Run this once in the Supabase SQL Editor for an existing database.
ALTER TABLE public.problems
    ADD COLUMN IF NOT EXISTS input_format TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS output_format TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS constraints TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS rules TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS time_limit INT NOT NULL DEFAULT 1000,
    ADD COLUMN IF NOT EXISTS memory_limit INT NOT NULL DEFAULT 256,
    ADD COLUMN IF NOT EXISTS maximum_score INT NOT NULL DEFAULT 5;

ALTER TABLE public.task_assignments
    DROP CONSTRAINT IF EXISTS chk_linkedin_completed,
    DROP CONSTRAINT IF EXISTS chk_task_completion;

ALTER TABLE public.task_assignments
    ADD CONSTRAINT chk_task_completion CHECK (
        (status = 'COMPLETED' AND progress = 100) OR
        (status <> 'COMPLETED')
    );

NOTIFY pgrst, 'reload schema';