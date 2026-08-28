import uuid
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import get_current_user, reusable_oauth2
from app.models.database import CodeSubmission, Problem, Profile, ProblemTestCase, SavedCode, TaskAssignment
from app.schemas.code import CodeRunRequest, CodeSaveRequest, CodeSubmitRequest, RunCodeResponse, SavedCodeResponse, SubmitResponse, SUPPORTED_LANGUAGES
from app.services.wandbox_service import execute_code
from app.services.supabase_service import (
    fetch_test_cases_from_supabase,
    fetch_problem_from_supabase,
    update_task_completed_in_supabase,
    save_code_to_supabase,
    fetch_saved_code_from_supabase,
    save_code_submission_to_supabase,
)

router = APIRouter()


def validate_code(language: str, source_code: str):
    if language not in SUPPORTED_LANGUAGES:
        raise HTTPException(status_code=400, detail="Unsupported language.")
    if not source_code.strip():
        raise HTTPException(status_code=400, detail="Source code cannot be empty.")


@router.post("/run", response_model=RunCodeResponse)
async def run_code(payload: CodeRunRequest, current_user: Profile = Depends(get_current_user)):
    validate_code(payload.language, payload.source_code)
    try:
        return await execute_code(payload.language, payload.source_code, payload.custom_input)
    except (ValueError, RuntimeError) as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@router.post("/save", response_model=SavedCodeResponse, status_code=status.HTTP_201_CREATED)
async def save_code(payload: CodeSaveRequest, current_user: Profile = Depends(get_current_user), credentials: HTTPAuthorizationCredentials = Depends(reusable_oauth2), db: AsyncSession = Depends(get_db)):
    validate_code(payload.language, payload.source_code)
    try:
        problem = await db.get(Problem, payload.problem_id)
        if not problem:
            raise HTTPException(status_code=404, detail="Problem not found.")
        if payload.saved_code_id:
            saved = await db.scalar(select(SavedCode).where(SavedCode.id == payload.saved_code_id, SavedCode.user_id == current_user.id))
            if not saved:
                raise HTTPException(status_code=404, detail="Saved solution not found.")
            saved.language = payload.language
            saved.source_code = payload.source_code
        else:
            saved = SavedCode(user_id=current_user.id, problem_id=payload.problem_id, language=payload.language, source_code=payload.source_code)
            db.add(saved)
        await db.commit()
        await db.refresh(saved)
        return saved
    except Exception:
        # Fallback to Supabase REST API
        saved = await save_code_to_supabase(str(current_user.id), str(payload.problem_id), payload.language, payload.source_code, str(payload.saved_code_id) if payload.saved_code_id else None, credentials.credentials)
        if not saved:
            raise HTTPException(status_code=500, detail="Failed to save code.")
        return saved


@router.get("/saved/{problem_id}", response_model=List[SavedCodeResponse])
async def list_saved_code(problem_id: uuid.UUID, current_user: Profile = Depends(get_current_user), credentials: HTTPAuthorizationCredentials = Depends(reusable_oauth2), db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(SavedCode).where(SavedCode.problem_id == problem_id, SavedCode.user_id == current_user.id).order_by(SavedCode.created_at.desc()))
        return result.scalars().all()
    except Exception:
        # Fallback to Supabase REST API
        return await fetch_saved_code_from_supabase(str(current_user.id), str(problem_id), credentials.credentials)


@router.get("/saved/{problem_id}/{saved_code_id}", response_model=SavedCodeResponse)
async def get_saved_code(problem_id: uuid.UUID, saved_code_id: uuid.UUID, current_user: Profile = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    try:
        saved = await db.scalar(select(SavedCode).where(SavedCode.id == saved_code_id, SavedCode.problem_id == problem_id, SavedCode.user_id == current_user.id))
        if saved:
            return saved
    except Exception:
        pass
    list_saved = await fetch_saved_code_from_supabase(str(current_user.id), str(problem_id))
    for s in list_saved:
        if str(s.get("id")) == str(saved_code_id):
            return s
    raise HTTPException(status_code=404, detail="Saved solution not found.")


def clean_output(text: str) -> str:
    if not text:
        return ""
    lines = [line.rstrip() for line in text.replace("\r\n", "\n").strip().splitlines()]
    return "\n".join(lines)


def match_outputs(actual_str: str, expected_str: str) -> bool:
    if not actual_str and not expected_str:
        return True
    if not actual_str or not expected_str:
        return False

    act = actual_str.strip()
    exp = expected_str.strip()

    if act == exp:
        return True

    # 1. Compare as parsed JSON objects (e.g. [1, 3, 12, 0, 0] vs [1,3,12,0,0])
    try:
        if json.loads(act) == json.loads(exp):
            return True
    except Exception:
        pass

    # 2. Compare normalized strings with line-by-line trimming and space removal around delimiters
    norm_act = clean_output(act).replace(" ", "")
    norm_exp = clean_output(exp).replace(" ", "")
    if norm_act == norm_exp:
        return True

    return False


@router.post("/submit/{problem_id}", response_model=SubmitResponse)
async def submit_code(problem_id: uuid.UUID, payload: CodeSubmitRequest, current_user: Profile = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    validate_code(payload.language, payload.source_code)
    
    # 1. Fetch problem metadata and test cases (DB or Supabase REST fallback)
    test_cases_list = []
    db_available = True
    time_limit_ms = 1000
    memory_limit_mb = 256
    maximum_score = 5

    try:
        problem = await db.get(Problem, problem_id)
        if not problem:
            raise HTTPException(status_code=404, detail="Problem not found.")
        time_limit_ms = problem.time_limit or 1000
        memory_limit_mb = problem.memory_limit or 256
        maximum_score = problem.maximum_score or 5

        test_cases_objs = (await db.execute(select(ProblemTestCase).where(ProblemTestCase.problem_id == problem_id).order_by(ProblemTestCase.display_order))).scalars().all()
        for tc in test_cases_objs:
            test_cases_list.append({
                "test_input": tc.test_input,
                "expected_output": tc.expected_output,
                "is_visible": tc.is_visible
            })
    except HTTPException:
        raise
    except Exception:
        db_available = False
        prob_dict = await fetch_problem_from_supabase(str(problem_id))
        if not prob_dict:
            raise HTTPException(status_code=404, detail="Problem not found.")
        time_limit_ms = prob_dict.get("time_limit") or 1000
        memory_limit_mb = prob_dict.get("memory_limit") or 256
        maximum_score = prob_dict.get("maximum_score") or 5
        test_cases_list = await fetch_test_cases_from_supabase(str(problem_id))

    # 2. Execute code against all test cases (visible + hidden/worst-case)
    results = []
    passed_count = 0
    max_time_ms = 0
    max_memory_mb = 0
    has_ce = False
    has_re = False
    has_tle = False
    has_mle = False
    first_error_msg = None

    for index, test_case in enumerate(test_cases_list, start=1):
        t_input = test_case.get("test_input", "")
        t_expected = clean_output(test_case.get("expected_output", ""))
        is_visible = test_case.get("is_visible", True)

        try:
            execution = await execute_code(payload.language, payload.source_code, t_input)
            exec_status = execution.get("status")
            actual = clean_output(execution.get("stdout", ""))
            tc_time = execution.get("time_ms", 0)
            tc_mem = execution.get("memory_mb", 0)

            max_time_ms = max(max_time_ms, tc_time)
            max_memory_mb = max(max_memory_mb, tc_mem)

            if exec_status == "CE":
                tc_status = "Compilation Error"
                has_ce = True
                first_error_msg = first_error_msg or execution.get("compiler_error") or "Compilation failed."
                tc_passed = False
            elif exec_status == "RE":
                tc_status = "Runtime Error"
                has_re = True
                first_error_msg = first_error_msg or execution.get("runtime_error") or execution.get("stderr") or "Runtime error occurred."
                tc_passed = False
            elif exec_status == "TLE" or tc_time > time_limit_ms:
                tc_status = "Time Limit Exceeded"
                has_tle = True
                tc_passed = False
            elif tc_mem > memory_limit_mb:
                tc_status = "Memory Limit Exceeded"
                has_mle = True
                tc_passed = False
            elif exec_status == "success" and match_outputs(actual, t_expected):
                tc_status = "Passed"
                tc_passed = True
                passed_count += 1
            else:
                tc_status = "Wrong Answer"
                tc_passed = False

            results.append({
                "test_number": index,
                "is_visible": is_visible,
                "passed": tc_passed,
                "status": tc_status,
                "time_ms": tc_time,
                "memory_mb": tc_mem,
                "stdout": actual if is_visible else None,
                "stderr": execution.get("stderr", "") if is_visible else None,
            })
        except Exception as exc:
            has_re = True
            first_error_msg = first_error_msg or str(exc)
            results.append({
                "test_number": index,
                "is_visible": is_visible,
                "passed": False,
                "status": "Runtime Error",
                "time_ms": 0,
                "memory_mb": 0,
                "stdout": None,
                "stderr": str(exc),
            })

    total_tests = len(results)
    time_passed = max_time_ms <= time_limit_ms
    memory_passed = max_memory_mb <= memory_limit_mb
    constraints_passed = time_passed and memory_passed and not (has_ce or has_re)

    # 3. Overall Status Determination
    if has_ce:
        overall_status = "Compilation Error"
    elif total_tests > 0 and passed_count == total_tests and constraints_passed:
        overall_status = "Accepted"
    elif has_tle or not time_passed:
        overall_status = "Time Limit Exceeded"
    elif has_mle or not memory_passed:
        overall_status = "Memory Limit Exceeded"
    elif has_re:
        overall_status = "Runtime Error"
    else:
        overall_status = "Failed"

    # 4. Deterministic Scoring Calculation
    if total_tests == 0:
        score = 0
    elif overall_status == "Accepted":
        score = maximum_score
    elif overall_status == "Compilation Error":
        score = 0
    else:
        test_ratio = passed_count / total_tests
        raw_score = int(round(test_ratio * maximum_score))
        if passed_count == total_tests and not constraints_passed:
            score = max(1, maximum_score - 2)
        else:
            score = min(maximum_score - 1, max(0, raw_score))

    # 5. Record Submission & Update Task Assignment Status
    if db_available:
        try:
            db.add(CodeSubmission(
                user_id=current_user.id,
                problem_id=problem_id,
                language=payload.language,
                source_code=payload.source_code,
                evaluation_status=overall_status,
                passed_tests=passed_count,
                total_tests=total_tests
            ))
            if overall_status == "Accepted":
                task_assignment = await db.scalar(
                    select(TaskAssignment).where(
                        TaskAssignment.user_id == current_user.id,
                        TaskAssignment.problem_id == problem_id
                    )
                )
                if task_assignment:
                    task_assignment.status = "COMPLETED"
                    task_assignment.progress = 100
                    task_assignment.score = score
                    task_assignment.completed_at = datetime.now(timezone.utc)
                else:
                    new_ta = TaskAssignment(
                        user_id=current_user.id,
                        problem_id=problem_id,
                        status="COMPLETED",
                        progress=100,
                        score=score,
                        assigned_at=datetime.now(timezone.utc),
                        started_at=datetime.now(timezone.utc),
                        completed_at=datetime.now(timezone.utc)
                    )
                    db.add(new_ta)
            await db.commit()
        except Exception:
            db_available = False

    if not db_available:
        await save_code_submission_to_supabase(
            str(current_user.id),
            str(problem_id),
            payload.language,
            payload.source_code,
            overall_status,
            passed_count,
            total_tests
        )
        if overall_status == "Accepted":
            await update_task_completed_in_supabase(str(current_user.id), str(problem_id), score)

    return {
        "status": overall_status,
        "passed_tests": passed_count,
        "total_tests": total_tests,
        "constraints_passed": constraints_passed,
        "time_ms": max_time_ms,
        "time_limit_ms": time_limit_ms,
        "memory_mb": max_memory_mb,
        "memory_limit_mb": memory_limit_mb,
        "score": score,
        "maximum_score": maximum_score,
        "results": results,
        "error_message": first_error_msg
    }