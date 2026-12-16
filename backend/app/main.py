
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.reports import get_project_progress, get_below_50

app = FastAPI(
    title="GeoInfra SQL Reporting API",
    description="Pipeline Progress Reporting System",
    version="1.0.0"
)

# Allow React frontend to access the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/")
def home():
    return {"message": "GeoInfra SQL Reporting API is running"}


@app.get("/api/reports/project-progress")
def project_progress():
    return get_project_progress()


@app.get("/api/reports/below-50")
def below_50():
    return get_below_50()
