import json
import uuid
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

import httpx
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    SUPABASE_URL: str
    SUPABASE_KEY: str
    SUPABASE_JWT_SECRET: str
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
bearer = HTTPBearer()
_jwks_cache = None


@dataclass
class AuthenticatedUser:
    id: uuid.UUID
    role: str
    access_token: str


async def get_authenticated_user(credentials: HTTPAuthorizationCredentials = Depends(bearer)) -> AuthenticatedUser:
    try:
        payload = await decode_token(credentials.credentials)
        user_id = uuid.UUID(payload["sub"])
    except (KeyError, ValueError, jwt.PyJWTError) as error:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token.") from error

    profile = await AnalyticsService(credentials.credentials).fetch_one("profiles", f"id=eq.{user_id}", "id,role")
    if not profile:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User profile not found.")
    return AuthenticatedUser(id=user_id, role=profile.get("role", "USER"), access_token=credentials.credentials)


async def decode_token(token: str) -> dict[str, Any]:
    global _jwks_cache
    header = jwt.get_unverified_header(token)
    algorithm = header.get("alg")
    if algorithm == "HS256":
        key = settings.SUPABASE_JWT_SECRET
    elif algorithm in ("RS256", "ES256"):
        if _jwks_cache is None:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json")
                response.raise_for_status()
                _jwks_cache = response.json()
        jwks = jwt.PyJWKSet.from_dict(_jwks_cache)
        matching_keys = [key for key in jwks.keys if key.algorithm_name == algorithm and (not header.get("kid") or key.key_id == header["kid"])]
        if not matching_keys:
            raise jwt.InvalidKeyError("No matching Supabase signing key was found.")
        key = matching_keys[0].key
    else:
        raise jwt.InvalidAlgorithmError("Unsupported Supabase signing algorithm.")
    return jwt.decode(token, key, algorithms=[algorithm], options={"verify_aud": False})


class AnalyticsService:
    def __init__(self, access_token: str):
        self.access_token = access_token

    async def fetch(self, table: str, query: str = "", select: str = "*") -> list[dict[str, Any]]:
        params = {"select": select}
        if query:
            for part in query.split("&"):
                key, value = part.split("=", 1)
                params[key] = value
        headers = {"apikey": settings.SUPABASE_KEY, "Authorization": f"Bearer {self.access_token}"}
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/{table}", params=params, headers=headers)
        if response.is_error:
            raise HTTPException(status_code=502, detail=f"Supabase analytics query failed for {table}.")
        return response.json()

    async def fetch_one(self, table: str, query: str, select: str = "*") -> dict[str, Any] | None:
        rows = await self.fetch(table, query, select)
        return rows[0] if rows else None

    async def all_data(self) -> dict[str, list[dict[str, Any]]]:
        profiles, problems, assignments, submissions, saved_code = await self._parallel_fetch()
        return {
            "profiles": profiles,
            "problems": problems,
            "assignments": assignments,
            "submissions": submissions,
            "saved_code": saved_code,
        }

    async def _parallel_fetch(self):
        import asyncio

        return await asyncio.gather(
            self.fetch("profiles", "role=eq.USER", "id,name,email,role,created_at"),
            self.fetch("problems", "", "id,title,topic,difficulty,maximum_score,status,created_at,due_date"),
            self.fetch("task_assignments", "", "id,user_id,problem_id,status,progress,created_at,updated_at,completed_at,linkedin_url"),
            self.fetch("code_submissions", "", "id,user_id,problem_id,language,evaluation_status,passed_tests,total_tests,created_at"),
            self.fetch("saved_code", "", "id,user_id,problem_id,language,source_code,created_at,updated_at"),
        )

    @staticmethod
    def _meta(assignment: dict[str, Any]) -> dict[str, Any]:
        value = assignment.get("linkedin_url")
        if isinstance(value, str) and value.strip().startswith("{"):
            try:
                return json.loads(value)
            except json.JSONDecodeError:
                pass
        return {}

    async def overall(self):
        data = await self.all_data()
        assignments = data["assignments"]
        problem_ids = {row["problem_id"] for row in assignments if row.get("problem_id")}
        total_progress = sum(row.get("progress") or 0 for row in assignments)
        completed = sum(row.get("status") == "COMPLETED" for row in assignments)
        scores = [self._meta(row).get("score") for row in assignments if self._meta(row).get("score") is not None]
        return {
            "stats": {
                "totalUsers": len(data["profiles"]),
                "totalProblems": len(data["problems"]),
                "assignedTasks": len(assignments),
                "unassignedProblems": len([p for p in data["problems"] if p.get("id") not in problem_ids]),
                "notStarted": sum(row.get("status") == "UNCOMPLETED" for row in assignments),
                "ongoing": sum(row.get("status") == "ONGOING" for row in assignments),
                "completed": completed,
                "overallProgress": round(total_progress / len(assignments)) if assignments else 0,
                "totalSubmissions": len(data["submissions"]),
                "overallCompletionRate": round(completed * 100 / len(assignments), 2) if assignments else 0,
                "averageScore": round(sum(scores) / len(scores), 2) if scores else 0,
            },
            "recentAssignments": self._assignment_view(assignments, data, limit=100),
        }

    async def user_performance(self, user_id: str):
        data = await self.all_data()
        assignments = [row for row in data["assignments"] if row.get("user_id") == user_id]
        completed = [row for row in assignments if row.get("status") == "COMPLETED"]
        scores = [self._meta(row).get("score") for row in completed if self._meta(row).get("score") is not None]
        return {
            "stats": {
                "totalAvailableProblems": sum(p.get("status") == "PUBLISHED" for p in data["problems"]),
                "myTasks": len(assignments),
                "uncompleted": sum(row.get("status") == "UNCOMPLETED" for row in assignments),
                "ongoing": sum(row.get("status") == "ONGOING" for row in assignments),
                "completed": len(completed),
                "problemsCompleted": len(completed),
                "problemsPending": sum(row.get("status") == "UNCOMPLETED" for row in assignments),
                "problemsOngoing": sum(row.get("status") == "ONGOING" for row in assignments),
                "totalScore": sum(scores),
                "averageScore": round(sum(scores) / len(scores), 2) if scores else 0,
                "completionPercentage": round(len(completed) * 100 / len(assignments), 2) if assignments else 0,
            },
            "recentTasks": self._assignment_view(assignments, data, limit=100),
        }

    async def tasks(self):
        result = await self.overall()
        stats = result["stats"]
        total = stats["assignedTasks"]
        data = await self.all_data()
        completed_rows = [row for row in data["assignments"] if row.get("status") == "COMPLETED"]
        on_time = 0
        late = 0
        for row in completed_rows:
            due = next((p.get("due_date") for p in data["problems"] if p.get("id") == row.get("problem_id")), None)
            if due and row.get("completed_at"):
                if row["completed_at"] <= due:
                    on_time += 1
                else:
                    late += 1
        return {"totalTasks": total, "completedTasks": stats["completed"], "ongoingTasks": stats["ongoing"], "pendingTasks": stats["notStarted"], "completionRate": round(stats["completed"] * 100 / total, 2) if total else 0, "onTimeCompletions": on_time, "lateCompletions": late}

    async def problems(self):
        data = await self.all_data()
        by_problem = defaultdict(list)
        for row in data["submissions"]:
            by_problem[row.get("problem_id")].append(row)
        rows = [{"problemId": p.get("id"), "title": p.get("title"), "difficulty": p.get("difficulty"), "attempts": len(by_problem[p.get("id")]), "successRate": round(sum(s.get("evaluation_status") == "PASSED" for s in by_problem[p.get("id")]) * 100 / len(by_problem[p.get("id")]), 2) if by_problem[p.get("id")] else 0, "averageScore": round(sum(self._meta(a).get("score", 0) for a in data["assignments"] if a.get("problem_id") == p.get("id")) / max(1, sum(a.get("problem_id") == p.get("id") for a in data["assignments"])), 2)} for p in data["problems"]]
        return {"byDifficulty": dict(Counter(p.get("difficulty") for p in data["problems"])), "problems": rows, "mostDifficultProblems": sorted(rows, key=lambda row: (row["successRate"], -row["attempts"]))[:10]}

    async def submissions(self, status_filter="ALL", language="ALL"):
        data = await self.all_data()
        result = self._submission_view(data)
        if status_filter != "ALL":
            result = [row for row in result if (row["status"] == "Accepted") == (status_filter == "Accepted")]
        if language != "ALL":
            result = [row for row in result if row["language"].lower() == language.lower()]
        unique_attempts = {(s.get("user_id"), s.get("problem_id")) for s in data["submissions"]}
        return {"stats": {"totalSubmissions": len(data["submissions"]), "successfulSubmissions": sum(s.get("evaluation_status") == "PASSED" for s in data["submissions"]), "failedSubmissions": sum(s.get("evaluation_status") != "PASSED" for s in data["submissions"]), "averageAttempts": round(len(data["submissions"]) / len(unique_attempts), 2) if unique_attempts else 0, "languageStatistics": dict(Counter(s.get("language") for s in data["submissions"]))}, "submissions": result}

    async def progress(self, user_id: str):
        data = await self.all_data()
        assignments = [row for row in data["assignments"] if row.get("user_id") == user_id]
        daily = Counter((row.get("completed_at") or row.get("updated_at") or row.get("created_at") or "")[:10] for row in assignments if row.get("status") == "COMPLETED")
        return {"dailyCompletion": [{"date": date, "completed": count} for date, count in sorted(daily.items())], "submissionTrends": self._submission_trends(data["submissions"], user_id)}

    def _assignment_view(self, assignments, data, limit=100):
        profiles = {row.get("id"): row for row in data["profiles"]}
        problems = {row.get("id"): row for row in data["problems"]}
        return [{**row, "user": profiles.get(row.get("user_id")), "problem": problems.get(row.get("problem_id"))} for row in sorted(assignments, key=lambda item: item.get("created_at") or "", reverse=True)[:limit]]

    def _submission_view(self, data):
        profiles = {row.get("id"): row for row in data["profiles"]}
        problems = {row.get("id"): row for row in data["problems"]}
        saved = {}
        for row in sorted(data["saved_code"], key=lambda item: item.get("created_at") or "", reverse=True):
            saved.setdefault((row.get("user_id"), row.get("problem_id")), row)
        output = []
        for assignment in data["assignments"]:
            meta = self._meta(assignment)
            code = saved.get((assignment.get("user_id"), assignment.get("problem_id")))
            problem = problems.get(assignment.get("problem_id")) or {}
            source = (code or {}).get("source_code") or meta.get("source_code") or ""
            if not source.strip() and assignment.get("status") != "COMPLETED" and not meta.get("status"):
                continue
            output.append({"id": assignment.get("id"), "userId": assignment.get("user_id"), "userName": (profiles.get(assignment.get("user_id")) or {}).get("name", "Student"), "userEmail": (profiles.get(assignment.get("user_id")) or {}).get("email", "N/A"), "problemId": assignment.get("problem_id"), "problemTitle": problem.get("title", "DSA Problem"), "problemTopic": problem.get("topic", "DSA"), "maxScore": problem.get("maximum_score") or 5, "score": meta.get("score", problem.get("maximum_score") if assignment.get("status") == "COMPLETED" else 0), "status": meta.get("status", "Accepted" if assignment.get("status") == "COMPLETED" else "Submitted"), "isCompleted": assignment.get("status") == "COMPLETED", "language": (code or {}).get("language") or meta.get("language") or "Python", "sourceCode": source or "# No code recorded", "passedCount": meta.get("passed_tests", 3 if assignment.get("status") == "COMPLETED" else 0), "totalCount": meta.get("total_tests", 3), "timeMs": meta.get("time_ms", 120), "memoryMb": meta.get("memory_mb", 14.2), "submittedAt": assignment.get("completed_at") or assignment.get("updated_at") or assignment.get("created_at"), "meta": meta})
        return output

    @staticmethod
    def _submission_trends(submissions, user_id):
        trend = Counter((row.get("created_at") or "")[:10] for row in submissions if row.get("user_id") == user_id)
        return [{"date": date, "submissions": count} for date, count in sorted(trend.items())]