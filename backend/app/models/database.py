import uuid
from sqlalchemy import Boolean, Column, String, Integer, Text, DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base

class Profile(Base):
    __tablename__ = "profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, nullable=False)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    role = Column(String(50), default="USER", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    problems_created = relationship("Problem", back_populates="creator", cascade="all, delete-orphan")
    assignments = relationship("TaskAssignment", back_populates="user", cascade="all, delete-orphan")


class Problem(Base):
    __tablename__ = "problems"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    input_format = Column(Text, nullable=False, default="")
    output_format = Column(Text, nullable=False, default="")
    constraints = Column(Text, nullable=False, default="")
    rules = Column(Text, nullable=False, default="")
    difficulty = Column(String(50), nullable=False)  # 'EASY', 'MEDIUM', 'HARD'
    topic = Column(String(100), nullable=True)
    time_limit = Column(Integer, nullable=False, default=1000)
    memory_limit = Column(Integer, nullable=False, default=256)
    maximum_score = Column(Integer, nullable=False, default=5)
    posted_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    due_date = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(50), default="PUBLISHED", nullable=False)  # 'DRAFT', 'PUBLISHED'
    created_by = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="RESTRICT"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    creator = relationship("Profile", back_populates="problems_created")
    assignments = relationship("TaskAssignment", back_populates="problem", cascade="all, delete-orphan")
    examples = relationship("ProblemExample", back_populates="problem", cascade="all, delete-orphan", order_by="ProblemExample.display_order")
    test_cases = relationship("ProblemTestCase", back_populates="problem", cascade="all, delete-orphan", order_by="ProblemTestCase.display_order")


class ProblemExample(Base):
    __tablename__ = "problem_examples"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)
    problem_id = Column(UUID(as_uuid=True), ForeignKey("problems.id", ondelete="CASCADE"), nullable=False)
    sample_input = Column(Text, nullable=False)
    sample_output = Column(Text, nullable=False)
    display_order = Column(Integer, nullable=False, default=0)

    problem = relationship("Problem", back_populates="examples")


class ProblemTestCase(Base):
    __tablename__ = "problem_test_cases"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)
    problem_id = Column(UUID(as_uuid=True), ForeignKey("problems.id", ondelete="CASCADE"), nullable=False)
    test_input = Column(Text, nullable=False)
    expected_output = Column(Text, nullable=False)
    is_visible = Column(Boolean, nullable=False, default=False)
    display_order = Column(Integer, nullable=False, default=0)

    problem = relationship("Problem", back_populates="test_cases")


class SavedCode(Base):
    __tablename__ = "saved_code"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    problem_id = Column(UUID(as_uuid=True), ForeignKey("problems.id", ondelete="CASCADE"), nullable=False)
    language = Column(String(30), nullable=False)
    source_code = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)


class CodeSubmission(Base):
    __tablename__ = "code_submissions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    problem_id = Column(UUID(as_uuid=True), ForeignKey("problems.id", ondelete="CASCADE"), nullable=False)
    language = Column(String(30), nullable=False)
    source_code = Column(Text, nullable=False)
    evaluation_status = Column(String(30), nullable=False)
    passed_tests = Column(Integer, nullable=False, default=0)
    total_tests = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class TaskAssignment(Base):
    __tablename__ = "task_assignments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)
    problem_id = Column(UUID(as_uuid=True), ForeignKey("problems.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(50), default="UNCOMPLETED", nullable=False)  # 'UNCOMPLETED', 'ONGOING', 'COMPLETED'
    progress = Column(Integer, default=0, nullable=False)  # 0 to 100
    assigned_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    viewed_at = Column(DateTime(timezone=True), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    linkedin_url = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Constraints
    __table_args__ = (
        UniqueConstraint("user_id", "problem_id", name="unique_user_problem"),
    )

    # Relationships
    user = relationship("Profile", back_populates="assignments")
    problem = relationship("Problem", back_populates="assignments")
