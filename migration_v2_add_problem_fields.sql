-- =========================================================
-- Migration v2: Add missing columns to 'problems' table
--               Create 'problem_examples' and 'problem_test_cases' tables
--               Fix RLS policies for admin insert/update
-- Safe to run multiple times (IF NOT EXISTS / IF COLUMN NOT EXIST guards)
-- =========================================================

-- 1. Add missing columns to public.problems
--    Each is guarded so it won't fail if already present.

ALTER TABLE public.problems
  ADD COLUMN IF NOT EXISTS input_format    TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS output_format   TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS constraints     TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS rules           TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS time_limit      INT  NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS memory_limit    INT  NOT NULL DEFAULT 256,
  ADD COLUMN IF NOT EXISTS maximum_score   INT  NOT NULL DEFAULT 5;

-- Allow topic to be nullable (it might already be, but just in case)
ALTER TABLE public.problems ALTER COLUMN topic DROP NOT NULL;

-- =========================================================
-- 2. Create public.problem_examples table
-- =========================================================
CREATE TABLE IF NOT EXISTS public.problem_examples (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id     UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
    sample_input   TEXT NOT NULL DEFAULT '',
    sample_output  TEXT NOT NULL DEFAULT '',
    display_order  INT  NOT NULL DEFAULT 0,
    created_at     TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_problem_examples_problem_id
    ON public.problem_examples(problem_id, display_order);

-- =========================================================
-- 3. Create public.problem_test_cases table
-- =========================================================
CREATE TABLE IF NOT EXISTS public.problem_test_cases (
    id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id      UUID    NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
    test_input      TEXT    NOT NULL DEFAULT '',
    expected_output TEXT    NOT NULL DEFAULT '',
    is_visible      BOOLEAN NOT NULL DEFAULT FALSE,
    display_order   INT     NOT NULL DEFAULT 0,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_problem_test_cases_problem_id
    ON public.problem_test_cases(problem_id, display_order);

-- =========================================================
-- 4. Row-Level Security (RLS) Policies
-- =========================================================

-- ---- problems table ----
ALTER TABLE public.problems ENABLE ROW LEVEL SECURITY;

-- Allow anyone authenticated to read PUBLISHED problems
DROP POLICY IF EXISTS "problems_select_published" ON public.problems;
CREATE POLICY "problems_select_published"
  ON public.problems FOR SELECT
  USING (status = 'PUBLISHED' OR auth.role() = 'authenticated');

-- Allow ADMIN to do full CRUD
DROP POLICY IF EXISTS "problems_admin_all" ON public.problems;
CREATE POLICY "problems_admin_all"
  ON public.problems FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
    )
  );

-- ---- problem_examples table ----
ALTER TABLE public.problem_examples ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "examples_select_all" ON public.problem_examples;
CREATE POLICY "examples_select_all"
  ON public.problem_examples FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "examples_admin_all" ON public.problem_examples;
CREATE POLICY "examples_admin_all"
  ON public.problem_examples FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
    )
  );

-- ---- problem_test_cases table ----
ALTER TABLE public.problem_test_cases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "test_cases_select_visible" ON public.problem_test_cases;
CREATE POLICY "test_cases_select_visible"
  ON public.problem_test_cases FOR SELECT
  USING (is_visible = TRUE OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
  ));

DROP POLICY IF EXISTS "test_cases_admin_all" ON public.problem_test_cases;
CREATE POLICY "test_cases_admin_all"
  ON public.problem_test_cases FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
    )
  );

-- =========================================================
-- 5. Reload PostgREST schema cache
--    (forces Supabase to pick up new columns immediately)
-- =========================================================
NOTIFY pgrst, 'reload schema';
