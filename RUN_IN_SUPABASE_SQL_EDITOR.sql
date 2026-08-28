-- Paste this entire block into:
-- https://supabase.com/dashboard/project/bopxlphvyjknmbgbwhjj/sql/new
-- Then click RUN (or press Ctrl+Enter)

ALTER TABLE public.problems
  ADD COLUMN IF NOT EXISTS input_format    TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS output_format   TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS constraints     TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS rules           TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS time_limit      INT  NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS memory_limit    INT  NOT NULL DEFAULT 256,
  ADD COLUMN IF NOT EXISTS maximum_score   INT  NOT NULL DEFAULT 5;

ALTER TABLE public.problems ALTER COLUMN topic DROP NOT NULL;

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

CREATE TABLE IF NOT EXISTS public.saved_code (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  problem_id   UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  language     VARCHAR(30) NOT NULL,
  source_code  TEXT NOT NULL,
  created_at   TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
  updated_at   TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
  CONSTRAINT chk_saved_code_language CHECK (language IN ('Python', 'Java', 'C++', 'JavaScript'))
);

CREATE INDEX IF NOT EXISTS idx_saved_code_owner_problem
  ON public.saved_code(user_id, problem_id, created_at DESC);

ALTER TABLE public.saved_code ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "saved_code_owner_all" ON public.saved_code;
CREATE POLICY "saved_code_owner_all"
  ON public.saved_code FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

ALTER TABLE public.problems ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "problems_select_published" ON public.problems;
CREATE POLICY "problems_select_published"
  ON public.problems FOR SELECT
  USING (status = 'PUBLISHED' OR auth.role() = 'authenticated');

DROP POLICY IF EXISTS "problems_admin_all" ON public.problems;
CREATE POLICY "problems_admin_all"
  ON public.problems FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'));

ALTER TABLE public.problem_examples ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "examples_select_all" ON public.problem_examples;
CREATE POLICY "examples_select_all" ON public.problem_examples FOR SELECT USING (true);

DROP POLICY IF EXISTS "examples_admin_all" ON public.problem_examples;
CREATE POLICY "examples_admin_all"
  ON public.problem_examples FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'));

ALTER TABLE public.problem_test_cases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "test_cases_select_visible" ON public.problem_test_cases;
CREATE POLICY "test_cases_select_visible"
  ON public.problem_test_cases FOR SELECT
  USING (is_visible = TRUE OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'));

DROP POLICY IF EXISTS "test_cases_admin_all" ON public.problem_test_cases;
CREATE POLICY "test_cases_admin_all"
  ON public.problem_test_cases FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'));

NOTIFY pgrst, 'reload schema';
