# backend/seed_dummy_data.py
"""Idempotent dummy-data seed script."""

from datetime import date, timedelta

from app.database import SessionLocal
from app.models.department import Department
from app.models.mentor import Mentor
from app.models.supervisor import Supervisor
from app.models.manager import Manager
from app.models.admin import Admin
from app.models.intern import Intern
from app.utils.security import hash_password
from app.services.interns.unique_id import generate_unique_id_with_retry


db = SessionLocal()


def get_or_create_department(name: str, code: str) -> Department:
    department = (
        db.query(Department)
        .filter(Department.code == code)
        .first()
    )

    if department:
        print(f"Department already exists: {code}")
        return department

    department = Department(
        name=name,
        code=code,
    )

    db.add(department)
    db.flush()

    print(f"Created department: {code}")
    return department


def get_or_create_mentor(
    name: str,
    designation: str,
    department_id: int,
) -> Mentor:

    mentor = (
        db.query(Mentor)
        .filter(
            Mentor.name == name,
            Mentor.department_id == department_id,
        )
        .first()
    )

    if mentor:
        print(f"Mentor already exists: {name}")
        return mentor

    mentor = Mentor(
        name=name,
        designation=designation,
        department_id=department_id,
    )

    db.add(mentor)
    db.flush()

    print(f"Created mentor: {name}")
    return mentor


def get_or_create_supervisor(
    name: str,
    designation: str,
    department_id: int,
) -> Supervisor:

    supervisor = (
        db.query(Supervisor)
        .filter(
            Supervisor.name == name,
            Supervisor.department_id == department_id,
        )
        .first()
    )

    if supervisor:
        print(f"Supervisor already exists: {name}")
        return supervisor

    supervisor = Supervisor(
        name=name,
        designation=designation,
        department_id=department_id,
    )

    db.add(supervisor)
    db.flush()

    print(f"Created supervisor: {name}")
    return supervisor


def get_or_create_manager(
    name: str,
    designation: str,
    department_id: int,
) -> Manager:

    manager = (
        db.query(Manager)
        .filter(
            Manager.name == name,
            Manager.department_id == department_id,
        )
        .first()
    )

    if manager:
        print(f"Manager already exists: {name}")
        return manager

    manager = Manager(
        name=name,
        designation=designation,
        department_id=department_id,
    )

    db.add(manager)
    db.flush()

    print(f"Created manager: {name}")
    return manager


def get_or_create_admin(
    username: str,
    password: str,
) -> Admin:

    admin = (
        db.query(Admin)
        .filter(Admin.username == username)
        .first()
    )

    if admin:
        print(f"Admin already exists: {username}")
        return admin

    admin = Admin(
        username=username,
        hashed_password=hash_password(password),
    )

    db.add(admin)
    db.flush()

    print(f"Created admin: {username}")
    return admin


def get_or_create_intern(
    *,
    name: str,
    cnic: str,
    father_name: str,
    gender: str,
    university: str,
    discipline: str,
    department_id: int,
    project_name: str,
    skills: str,
    mentor_id: int,
    supervisor_id: int,
    manager_id: int,
) -> Intern:

    intern = (
        db.query(Intern)
        .filter(Intern.cnic == cnic)
        .first()
    )

    if intern:
        print(f"Intern already exists: {name}")
        return intern

    today = date.today()

    intern = Intern(
        unique_id="TEMP",
        name=name,
        father_name=father_name,
        gender=gender,
        cnic=cnic,
        university=university,
        discipline=discipline,
        department_id=department_id,
        project_name=project_name,
        skills=skills,
        start_date=today,
        duration_weeks=8,
        valid_until=today + timedelta(weeks=8),
        mentor_id=mentor_id,
        supervisor_id=supervisor_id,
        manager_id=manager_id,
    )

    db.add(intern)
    db.flush()

    generate_unique_id_with_retry(db, intern)

    print(f"Created intern: {name}")

    return intern


try:
    # -----------------------------------------------------------------
    # Departments
    # -----------------------------------------------------------------

    dept_erp = get_or_create_department(
        "Employees Resource Planning",
        "ERP",
    )

    dept_it = get_or_create_department(
        "IT",
        "IT",
    )

    # -----------------------------------------------------------------
    # Mentors
    # -----------------------------------------------------------------

    mentor1 = get_or_create_mentor(
        name="Ahmed Raza",
        designation="Senior Engineer",
        department_id=dept_erp.id,
    )

    mentor2 = get_or_create_mentor(
        name="Bilal Khan",
        designation="Systems Analyst",
        department_id=dept_it.id,
    )

    # -----------------------------------------------------------------
    # Supervisors
    # -----------------------------------------------------------------

    supervisor1 = get_or_create_supervisor(
        name="Sana Malik",
        designation="Section Head",
        department_id=dept_erp.id,
    )

    supervisor2 = get_or_create_supervisor(
        name="Usman Tariq",
        designation="IT Supervisor",
        department_id=dept_it.id,
    )

    # -----------------------------------------------------------------
    # Managers
    # -----------------------------------------------------------------

    manager1 = get_or_create_manager(
        name="Farrukh Siddiqui",
        designation="Section Manager",
        department_id=dept_erp.id,
    )

    manager2 = get_or_create_manager(
        name="Ayesha Noor",
        designation="IT Manager",
        department_id=dept_it.id,
    )

    db.commit()

    # -----------------------------------------------------------------
    # Admins
    # -----------------------------------------------------------------

    admin1 = get_or_create_admin(
        username="admin1",
        password="Password123!",
    )

    admin2 = get_or_create_admin(
        username="admin2",
        password="Password123!",
    )

    db.commit()

    # -----------------------------------------------------------------
    # Interns
    # -----------------------------------------------------------------

    intern1 = get_or_create_intern(
        name="Syeda Fizzah Masroor",
        cnic="42101-1234567-1",
        father_name="Masroor Ahmed",
        gender="female",
        university="NED University",
        discipline="Computer Science",
        department_id=dept_erp.id,
        project_name="Intern Portal Revamp",
        skills="Python, SQL",
        mentor_id=mentor1.id,
        supervisor_id=supervisor1.id,
        manager_id=manager1.id,
    )

    intern2 = get_or_create_intern(
        name="Hamza Sheikh",
        cnic="42101-7654321-1",
        father_name="Nasir Sheikh",
        gender="male",
        university="NED University",
        discipline="Software Engineering",
        department_id=dept_it.id,
        project_name="Network Monitoring Tool",
        skills="Networking, Python",
        mentor_id=mentor2.id,
        supervisor_id=supervisor2.id,
        manager_id=manager2.id,
    )

    db.commit()

    print()
    print("Seed completed successfully.")
    print(
        "Seeded/verified: "
        "2 departments, "
        "2 mentors, "
        "2 supervisors, "
        "2 managers, "
        "2 admins, "
        "2 interns."
    )

finally:
    db.close()