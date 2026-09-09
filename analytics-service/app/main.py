from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.analytics import router as analytics_router

app = FastAPI(title="Task Monitoring Analytics Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analytics_router, prefix="/api/v1/analytics", tags=["analytics"])


@app.get("/")
async def root():
    return {"message": "Task Monitoring Analytics Service. Go to /docs for Swagger UI."}


@app.get("/health", tags=["system"])
async def health_check():
    return {"status": "healthy", "service": "Task Monitoring Analytics Service"}