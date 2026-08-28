-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. Create Profiles Table (public.profiles)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT chk_role CHECK (role IN ('ADMIN', 'USER'))
);

-- Index on email for fast lookups
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- ==========================================
-- 2. Create Problems Table (public.problems)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.problems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    input_format TEXT NOT NULL DEFAULT '',
    output_format TEXT NOT NULL DEFAULT '',
    constraints TEXT NOT NULL DEFAULT '',
    rules TEXT NOT NULL DEFAULT '',
    difficulty VARCHAR(50) NOT NULL,
    topic VARCHAR(100),
    time_limit INT NOT NULL DEFAULT 1000,
    memory_limit INT NOT NULL DEFAULT 256,
    maximum_score INT NOT NULL DEFAULT 5,
    posted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    due_date TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) NOT NULL DEFAULT 'PUBLISHED',
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT chk_difficulty CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    CONSTRAINT chk_status CHECK (status IN ('DRAFT', 'PUBLISHED'))
);

-- Indexes for search/sorting/filtering problems
CREATE INDEX IF NOT EXISTS idx_problems_posted_at ON public.problems(posted_at DESC);
CREATE INDEX IF NOT EXISTS idx_problems_difficulty ON public.problems(difficulty);
CREATE INDEX IF NOT EXISTS idx_problems_status ON public.problems(status);

ALTER TABLE public.problems ADD COLUMN IF NOT EXISTS input_format TEXT NOT NULL DEFAULT '';
ALTER TABLE public.problems ADD COLUMN IF NOT EXISTS output_format TEXT NOT NULL DEFAULT '';
ALTER TABLE public.problems ADD COLUMN IF NOT EXISTS constraints TEXT NOT NULL DEFAULT '';
ALTER TABLE public.problems ADD COLUMN IF NOT EXISTS rules TEXT NOT NULL DEFAULT '';
ALTER TABLE public.problems ADD COLUMN IF NOT EXISTS time_limit INT NOT NULL DEFAULT 1000;
ALTER TABLE public.problems ADD COLUMN IF NOT EXISTS memory_limit INT NOT NULL DEFAULT 256;
ALTER TABLE public.problems ADD COLUMN IF NOT EXISTS maximum_score INT NOT NULL DEFAULT 5;
ALTER TABLE public.problems ALTER COLUMN topic DROP NOT NULL;

-- Repeatable public examples and private/visible execution test cases
CREATE TABLE IF NOT EXISTS public.problem_examples (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
    sample_input TEXT NOT NULL,
    sample_output TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.problem_test_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
    test_input TEXT NOT NULL,
    expected_output TEXT NOT NULL,
    is_visible BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_problem_examples_problem_id ON public.problem_examples(problem_id, display_order);
CREATE INDEX IF NOT EXISTS idx_problem_test_cases_problem_id ON public.problem_test_cases(problem_id, display_order);

-- User-owned code versions and separate evaluation history
CREATE TABLE IF NOT EXISTS public.saved_code (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
    language VARCHAR(30) NOT NULL,
    source_code TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT chk_saved_code_language CHECK (language IN ('Python', 'Java', 'C++', 'JavaScript'))
);

CREATE TABLE IF NOT EXISTS public.code_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
    language VARCHAR(30) NOT NULL,
    source_code TEXT NOT NULL,
    evaluation_status VARCHAR(30) NOT NULL,
    passed_tests INT NOT NULL DEFAULT 0,
    total_tests INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT chk_submission_language CHECK (language IN ('Python', 'Java', 'C++', 'JavaScript')),
    CONSTRAINT chk_evaluation_status CHECK (evaluation_status IN ('PASSED', 'FAILED'))
);

CREATE INDEX IF NOT EXISTS idx_saved_code_owner_problem ON public.saved_code(user_id, problem_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_code_submissions_owner_problem ON public.code_submissions(user_id, problem_id, created_at DESC);

-- ==========================================
-- 3. Create Task Assignments Table (public.task_assignments)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.task_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'UNCOMPLETED',
    progress INT NOT NULL DEFAULT 0,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    viewed_at TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    linkedin_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_user_problem UNIQUE (user_id, problem_id),
    CONSTRAINT chk_task_status CHECK (status IN ('UNCOMPLETED', 'ONGOING', 'COMPLETED')),
    CONSTRAINT chk_progress CHECK (progress >= 0 AND progress <= 100),
    CONSTRAINT chk_task_completion CHECK (
        (status = 'COMPLETED' AND progress = 100) OR
        (status <> 'COMPLETED')
    )
);

-- Indexes for performance filtering and monitoring joins
CREATE INDEX IF NOT EXISTS idx_task_assignments_user_id ON public.task_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_problem_id ON public.task_assignments(problem_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_status ON public.task_assignments(status);

-- ==========================================
-- 4. Supabase Trigger to Sync Auth Users to Profiles
-- ==========================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, role)
    VALUES (
        new.id,
        COALESCE(
            new.raw_user_meta_data->>'full_name',
            new.raw_user_meta_data->>'name',
            split_part(new.email, '@', 1)
        ),
        new.email,
        'USER' -- Assign USER role by default to all registrations
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind the trigger function to insert events on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==========================================
-- 5. Create Notifications Table (public.notifications)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    recipient_role VARCHAR(50) NOT NULL DEFAULT 'USER',
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    link TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT chk_recipient_role CHECK (recipient_role IN ('ADMIN', 'USER', 'ALL'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_role ON public.notifications(recipient_role);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

