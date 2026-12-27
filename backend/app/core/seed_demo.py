"""Idempotent seeding of the public demo accounts.

The login page offers "Instant Demo Access" with candidate@example.com /
recruiter@example.com (password: password123). Those accounts used to be
created only by the manual seed_data.py script at the repo root, which is
never run on the deployed backend, so demo login failed with
"Incorrect email or password." on a fresh database.

seed_demo_users() runs on backend startup: it creates each demo account if
missing, and repairs a demo account whose role or password hash no longer
matches the credentials shown in the UI. Real (non-demo) users are never
touched. Failures are logged and swallowed so seeding can never prevent
the API from starting.
"""

import logging

from app.core.database import SessionLocal
from app.core.security import hash_password, verify_password
from app.models.models import User

logger = logging.getLogger(__name__)

# Intentionally public demo credentials, already shown in the login UI.
DEMO_USERS = (
    ("candidate@example.com", "password123", "candidate"),
    ("recruiter@example.com", "password123", "recruiter"),
)


def _password_matches(plain: str, hashed: str) -> bool:
    try:
        return verify_password(plain, hashed)
    except Exception:
        # Malformed/legacy hash in the DB: treat as mismatch so the
        # demo account gets repaired instead of crashing login.
        return False


def seed_demo_users() -> None:
    db = SessionLocal()
    try:
        changed = False
        for email, password, role in DEMO_USERS:
            user = db.query(User).filter(User.email == email).first()
            if user is None:
                db.add(User(email=email, password_hash=hash_password(password), role=role))
                changed = True
                logger.info("Seeded demo user %s (%s)", email, role)
            else:
                if user.role != role:
                    user.role = role
                    changed = True
                if not _password_matches(password, user.password_hash):
                    user.password_hash = hash_password(password)
                    changed = True
                    logger.info("Repaired demo user %s credentials", email)
        if changed:
            db.commit()
    except Exception:
        db.rollback()
        logger.exception("Demo user seeding failed; API will still start")
    finally:
        db.close()
