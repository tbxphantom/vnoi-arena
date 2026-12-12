from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    email = Column(String(128), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    role = Column(String(16), default="USER", nullable=False)  # USER | SETTER | ADMIN
    rating = Column(Integer, default=1500, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Contest(Base):
    __tablename__ = "contests"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    description_md = Column(Text, default="", nullable=False)
    contest_type = Column(String(16), default="MIXED", nullable=False)  # CP | AI | MIXED
    phase = Column(String(32), default="PUBLIC", nullable=False)  # UPCOMING | PUBLIC | FROZEN | PRIVATE_REVEALED
    start_time = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    cp_problems = relationship("CPProblem", back_populates="contest")
    ai_problems = relationship("AIProblem", back_populates="contest")


class CPProblem(Base):
    __tablename__ = "cp_problems"

    id = Column(Integer, primary_key=True, index=True)
    contest_id = Column(Integer, ForeignKey("contests.id"), nullable=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    statement_md = Column(Text, default="", nullable=False)
    sample_input = Column(Text, default="", nullable=False)
    sample_output = Column(Text, default="", nullable=False)
    time_limit_ms = Column(Integer, default=1000, nullable=False)
    memory_limit_mb = Column(Integer, default=256, nullable=False)
    scoring_mode = Column(String(16), default="IOI", nullable=False)  # ICPC | IOI
    max_score = Column(Float, default=100.0, nullable=False)
    test_bundle_key = Column(String(256), nullable=False)
    test_version = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    contest = relationship("Contest", back_populates="cp_problems")


class CPSubmission(Base):
    __tablename__ = "cp_submissions"

    id = Column(Integer, primary_key=True, index=True)
    problem_id = Column(Integer, ForeignKey("cp_problems.id"), index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    language = Column(String(16), nullable=False)  # cpp | python
    source_code = Column(Text, nullable=False)
    status = Column(String(24), default="PENDING", nullable=False)  # PENDING | RUNNING | DONE | ERROR
    verdict = Column(String(16), default="PENDING", nullable=False)  # AC | WA | TLE | MLE | RE | CE | IE
    score = Column(Float, default=0.0, nullable=False)
    max_time_ms = Column(Integer, default=0, nullable=False)
    max_memory_kb = Column(Integer, default=0, nullable=False)
    compile_output = Column(Text, default="", nullable=False)
    details_json = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    problem = relationship("CPProblem")
    user = relationship("User")


class AIProblem(Base):
    __tablename__ = "ai_problems"

    id = Column(Integer, primary_key=True, index=True)
    contest_id = Column(Integer, ForeignKey("contests.id"), nullable=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    description_md = Column(Text, default="", nullable=False)
    metric = Column(String(32), default="ACCURACY", nullable=False)  # ACCURACY | F1 | ROC_AUC | RMSE | MAE | LOGLOSS
    direction = Column(String(8), default="MAX", nullable=False)  # MAX | MIN
    norm_method = Column(String(24), default="BASELINE_TO_BEST", nullable=False)  # NONE | MIN_MAX | BASELINE_TO_BEST
    baseline_score = Column(Float, default=0.0, nullable=False)
    max_norm_score = Column(Float, default=100.0, nullable=False)
    daily_limit = Column(Integer, default=10, nullable=False)
    max_selected = Column(Integer, default=2, nullable=False)
    id_column = Column(String(64), default="id", nullable=False)
    target_column = Column(String(64), default="target", nullable=False)
    dataset_key = Column(String(256), default="", nullable=False)
    train_key = Column(String(256), default="", nullable=False)
    public_test_key = Column(String(256), default="", nullable=False)
    private_test_key = Column(String(256), default="", nullable=False)
    sample_sub_key = Column(String(256), default="", nullable=False)
    ground_truth_key = Column(String(256), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    contest = relationship("Contest", back_populates="ai_problems")


class AISubmission(Base):
    __tablename__ = "ai_submissions"

    id = Column(Integer, primary_key=True, index=True)
    problem_id = Column(Integer, ForeignKey("ai_problems.id"), index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    file_key = Column(String(256), nullable=False)
    filename = Column(String(160), default="submission.csv", nullable=False)
    note = Column(String(256), default="", nullable=False)
    status = Column(String(24), default="UPLOADING", nullable=False)  # UPLOADING | PENDING | SCORED | ERROR
    error_message = Column(Text, default="", nullable=False)
    public_raw_score = Column(Float, nullable=True)
    private_raw_score = Column(Float, nullable=True)
    is_selected = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    problem = relationship("AIProblem")
    user = relationship("User")
