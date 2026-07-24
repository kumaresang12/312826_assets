"""In-memory store singleton for all application data."""

from typing import Dict
import uuid


class InMemoryStore:
    def __init__(self):
        self.users: Dict[str, dict] = {}
        self.students: Dict[str, dict] = {}
        self.teachers: Dict[str, dict] = {}
        self.parents: Dict[str, dict] = {}
        self.parent_students: Dict[str, dict] = {}  # Junction table
        self.classes: Dict[str, dict] = {}
        self.sections: Dict[str, dict] = {}
        self.subjects: Dict[str, dict] = {}
        self.teacher_assignments: Dict[str, dict] = {}
        self.academic_years: Dict[str, dict] = {}
        self.timetable_entries: Dict[str, dict] = {}
        self.holidays: Dict[str, dict] = {}
        self.events: Dict[str, dict] = {}
        self.attendance: Dict[str, dict] = {}
        self.attendance_audit_logs: Dict[str, dict] = {}
        self.leave_applications: Dict[str, dict] = {}
        self.leave_balances: Dict[str, dict] = {}
        self.notifications: Dict[str, dict] = {}
        self.announcements: Dict[str, dict] = {}
        self.otp_verifications: Dict[str, dict] = {}
        self.sessions: Dict[str, dict] = {}
        self.school_settings: dict = {}

    def generate_id(self) -> str:
        return str(uuid.uuid4())


# Singleton instance
store = InMemoryStore()
