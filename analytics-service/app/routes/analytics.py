import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.services.analytics_service import AnalyticsService, AuthenticatedUser, get_authenticated_user

router = APIRouter()


def require_admin(user: AuthenticatedUser = Depends(get_authenticated_user)) -> AuthenticatedUser:
    if user.role != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin role required.")
    return user


@router.get("/overall")
async def overall_analytics(_: AuthenticatedUser = Depends(require_admin)):
    return await AnalyticsService(_.access_token).overall()


@router.get("/user/{user_id}")
async def user_analytics(
    user_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_authenticated_user),
):
    if current_user.role != "ADMIN" and str(current_user.id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only view your own analytics.")
    return await AnalyticsService(current_user.access_token).user_performance(str(user_id))


@router.get("/tasks")
async def task_analytics(_: AuthenticatedUser = Depends(require_admin)):
    return await AnalyticsService(_.access_token).tasks()


@router.get("/problems")
async def problem_analytics(_: AuthenticatedUser = Depends(require_admin)):
    return await AnalyticsService(_.access_token).problems()


@router.get("/submissions")
async def submission_analytics(
    _: AuthenticatedUser = Depends(require_admin),
    status_filter: str = Query("ALL", alias="status"),
    language: str = Query("ALL"),
):
    return await AnalyticsService(_.access_token).submissions(status_filter=status_filter, language=language)


@router.get("/progress")
async def progress_analytics(
    user_id: uuid.UUID | None = None,
    current_user: AuthenticatedUser = Depends(get_authenticated_user),
):
    requested_id = str(user_id or current_user.id)
    if current_user.role != "ADMIN" and requested_id != str(current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only view your own progress.")
    return await AnalyticsService(current_user.access_token).progress(requested_id)