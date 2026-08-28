import httpx
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from app.core.config import settings

def get_supabase_headers(access_token: Optional[str] = None) -> Dict[str, str]:
    return {
        "apikey": settings.SUPABASE_KEY,
        "Authorization": f"Bearer {access_token or settings.SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=representation"
    }

def get_base_url() -> str:
    return settings.SUPABASE_URL.rstrip('/')

async def fetch_profile_from_supabase(user_id: str) -> Optional[Dict[str, Any]]:
    url = f"{get_base_url()}/rest/v1/profiles?id=eq.{user_id}&select=*"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(url, headers=get_supabase_headers())
            if res.status_code == 200:
                data = res.json()
                if data and isinstance(data, list):
                    return data[0]
    except Exception as e:
        print(f"Error fetching profile from Supabase: {e}")
    return None

async def fetch_test_cases_from_supabase(problem_id: str) -> List[Dict[str, Any]]:
    url = f"{get_base_url()}/rest/v1/problem_test_cases?problem_id=eq.{problem_id}&order=display_order"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(url, headers=get_supabase_headers())
            if res.status_code == 200:
                return res.json()
    except Exception as e:
        print(f"Error fetching test cases from Supabase: {e}")
    return []

async def fetch_problem_from_supabase(problem_id: str) -> Optional[Dict[str, Any]]:
    url = f"{get_base_url()}/rest/v1/problems?id=eq.{problem_id}&select=*"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(url, headers=get_supabase_headers())
            if res.status_code == 200:
                data = res.json()
                if data and isinstance(data, list):
                    return data[0]
    except Exception as e:
        print(f"Error fetching problem from Supabase: {e}")
    return None

async def update_task_completed_in_supabase(user_id: str, problem_id: str, score: int = 5) -> bool:
    url = f"{get_base_url()}/rest/v1/task_assignments?user_id=eq.{user_id}&problem_id=eq.{problem_id}"
    now_iso = datetime.now(timezone.utc).isoformat()
    submission_meta = json.dumps({"status": "Accepted", "score": score, "passed_tests": 3, "total_tests": 3})
    headers = get_supabase_headers()
    
    payload_full = {
        "status": "COMPLETED",
        "progress": 100,
        "score": score,
        "linkedin_url": submission_meta,
        "completed_at": now_iso,
        "updated_at": now_iso
    }
    payload_safe = {
        "status": "COMPLETED",
        "progress": 100,
        "linkedin_url": submission_meta,
        "completed_at": now_iso,
        "updated_at": now_iso
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.patch(url, json=payload_full, headers=headers)
            if res.status_code not in (200, 204):
                res = await client.patch(url, json=payload_safe, headers=headers)
            if res.status_code in (200, 204):
                return True

            # If no row exists yet, insert a new completed task_assignment record
            post_url = f"{get_base_url()}/rest/v1/task_assignments"
            insert_payload = {
                "user_id": user_id,
                "problem_id": problem_id,
                "status": "COMPLETED",
                "progress": 100,
                "score": score,
                "linkedin_url": submission_meta,
                "assigned_at": now_iso,
                "started_at": now_iso,
                "completed_at": now_iso,
                "updated_at": now_iso
            }
            insert_safe = {
                "user_id": user_id,
                "problem_id": problem_id,
                "status": "COMPLETED",
                "progress": 100,
                "linkedin_url": submission_meta,
                "assigned_at": now_iso,
                "started_at": now_iso,
                "completed_at": now_iso,
                "updated_at": now_iso
            }
            res_post = await client.post(post_url, json=insert_payload, headers=headers)
            if res_post.status_code not in (200, 201):
                res_post = await client.post(post_url, json=insert_safe, headers=headers)
            return res_post.status_code in (200, 201)
    except Exception as e:
        print(f"Error updating task in Supabase: {e}")
    return False

async def save_code_to_supabase(user_id: str, problem_id: str, language: str, source_code: str, saved_code_id: Optional[str] = None, access_token: Optional[str] = None) -> Optional[Dict[str, Any]]:
    headers = get_supabase_headers(access_token)
    now_iso = datetime.now(timezone.utc).isoformat()
    async with httpx.AsyncClient(timeout=10.0) as client:
        if saved_code_id:
            url = f"{get_base_url()}/rest/v1/saved_code?id=eq.{saved_code_id}&user_id=eq.{user_id}"
            payload = {"language": language, "source_code": source_code, "updated_at": now_iso}
            res = await client.patch(url, json=payload, headers=headers)
        else:
            url = f"{get_base_url()}/rest/v1/saved_code"
            payload = {"user_id": user_id, "problem_id": problem_id, "language": language, "source_code": source_code}
            res = await client.post(url, json=payload, headers=headers)
        if res.status_code in (200, 201):
            data = res.json()
            return data[0] if isinstance(data, list) and data else data
    return None

async def fetch_saved_code_from_supabase(user_id: str, problem_id: str, access_token: Optional[str] = None) -> List[Dict[str, Any]]:
    url = f"{get_base_url()}/rest/v1/saved_code?problem_id=eq.{problem_id}&user_id=eq.{user_id}&order=created_at.desc"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(url, headers=get_supabase_headers(access_token))
            if res.status_code == 200:
                return res.json()
    except Exception as e:
        print(f"Error fetching saved code from Supabase: {e}")
    return []

async def save_code_submission_to_supabase(user_id: str, problem_id: str, language: str, source_code: str, evaluation_status: str, passed_tests: int, total_tests: int) -> bool:
    url = f"{get_base_url()}/rest/v1/code_submissions"
    payload = {
        "user_id": user_id,
        "problem_id": problem_id,
        "language": language,
        "source_code": source_code,
        "evaluation_status": evaluation_status,
        "passed_tests": passed_tests,
        "total_tests": total_tests
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.post(url, json=payload, headers=get_supabase_headers())
            return res.status_code in (200, 201)
    except Exception as e:
        print(f"Error saving submission to Supabase: {e}")
    return False
