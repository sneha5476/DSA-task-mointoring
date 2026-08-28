from fastapi import APIRouter
from app.api.v1.endpoints import problems, tasks, admin, profile, code

api_router = APIRouter()

# Register sub-routers under appropriate URL scopes and tags
api_router.include_router(problems.router, prefix="/problems", tags=["problems"])
api_router.include_router(tasks.router, prefix="/tasks", tags=["tasks"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
api_router.include_router(profile.router, prefix="/profile", tags=["profile"])
api_router.include_router(code.router, prefix="/code", tags=["code"])

@api_router.get("/health", tags=["system"])
async def health_check():
    return {
        "status": "healthy",
        "service": "Task Monitoring API",
        "version": "1.0.0"
    }
