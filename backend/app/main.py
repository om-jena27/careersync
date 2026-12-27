from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.core.seed_demo import seed_demo_users
from app.routers import auth, resumes, jobs, match

# Create database tables automatically
Base.metadata.create_all(bind=engine)

# Ensure the public demo accounts shown on the login page exist
# (idempotent; repairs demo credentials if they drifted).
seed_demo_users()

app = FastAPI(
    title="CareerSync API",
    description="AI-Powered Resume Parsing and Matching Engine API",
    version="1.0.0"
)

# Set up CORS middleware for Next.js communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.FRONTEND_URL.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(auth.router)
app.include_router(resumes.router)
app.include_router(jobs.router)
app.include_router(match.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to the CareerSync AI Resume-to-Job Matching API!"}
