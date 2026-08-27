"""unify department staff and document signatories

Revision ID: c84f2e61a7d9
Revises: 8d7c2f91a4b6
Create Date: 2026-08-27

This migration intentionally tolerates the two new tables already existing.
Older versions of app.main called Base.metadata.create_all() at startup, which
could create `department_staff` and `document_signatory_defaults` before
Alembic had a chance to migrate the legacy staff data.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c84f2e61a7d9"
down_revision: Union[str, None] = "8d7c2f91a4b6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _normalized(value: str | None) -> str:
    return " ".join((value or "").split()).casefold()


def _insert_and_get_id(bind, table, values: dict) -> int:
    result = bind.execute(table.insert().values(**values))
    try:
        inserted = result.inserted_primary_key
        if inserted and inserted[0] is not None:
            return int(inserted[0])
    except Exception:
        pass

    row = bind.execute(
        sa.select(table.c.id)
        .where(
            table.c.department_id == values["department_id"],
            table.c.name == values["name"],
            table.c.designation == values["designation"],
        )
        .order_by(table.c.id.desc())
    ).first()
    if not row:
        raise RuntimeError("Could not resolve the migrated staff record.")
    return int(row[0])


def _drop_intern_assignment_foreign_keys(bind, column_names: set[str]) -> None:
    inspector = sa.inspect(bind)
    for foreign_key in inspector.get_foreign_keys("interns"):
        constrained = set(foreign_key.get("constrained_columns") or [])
        if constrained & column_names:
            name = foreign_key.get("name")
            if name:
                op.drop_constraint(name, "interns", type_="foreignkey")


def _table_columns(bind, table_name: str) -> set[str]:
    return {column["name"] for column in sa.inspect(bind).get_columns(table_name)}


def _index_names(bind, table_name: str) -> set[str]:
    return {
        index["name"]
        for index in sa.inspect(bind).get_indexes(table_name)
        if index.get("name")
    }


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    # `Base.metadata.create_all()` in the previous application startup could
    # have already created this table. If it exists, reuse it instead of
    # deleting it; this also preserves any staff the admin may already have
    # entered while testing the refactor.
    if "department_staff" not in existing_tables:
        op.create_table(
            "department_staff",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("name", sa.String(length=100), nullable=False),
            sa.Column("designation", sa.String(length=100), nullable=False),
            sa.Column("department_id", sa.Integer(), nullable=False),
            sa.Column("signature_path", sa.String(length=255), nullable=True),
            sa.Column(
                "is_default_supervisor",
                sa.Boolean(),
                nullable=False,
                server_default=sa.text("0"),
            ),
            sa.Column(
                "active",
                sa.Boolean(),
                nullable=False,
                server_default=sa.text("1"),
            ),
            sa.ForeignKeyConstraint(
                ["department_id"],
                ["department.id"],
                name="fk_department_staff_department",
            ),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint(
                "department_id",
                "name",
                "designation",
                name="uq_department_staff_identity",
            ),
        )
    else:
        required_columns = {
            "id",
            "name",
            "designation",
            "department_id",
            "signature_path",
            "is_default_supervisor",
            "active",
        }
        missing = required_columns - _table_columns(bind, "department_staff")
        if missing:
            raise RuntimeError(
                "Existing department_staff table does not match the refactor "
                f"schema. Missing columns: {', '.join(sorted(missing))}"
            )

    existing_indexes = _index_names(bind, "department_staff")
    if "ix_department_staff_department_id" not in existing_indexes:
        op.create_index(
            "ix_department_staff_department_id",
            "department_staff",
            ["department_id"],
            unique=False,
        )
    if "ix_department_staff_name" not in existing_indexes:
        op.create_index(
            "ix_department_staff_name",
            "department_staff",
            ["name"],
            unique=False,
        )

    existing_tables = set(sa.inspect(bind).get_table_names())
    if "document_signatory_defaults" not in existing_tables:
        op.create_table(
            "document_signatory_defaults",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("department_id", sa.Integer(), nullable=False),
            sa.Column("document_type", sa.String(length=40), nullable=False),
            sa.Column("staff_id", sa.Integer(), nullable=False),
            sa.ForeignKeyConstraint(
                ["department_id"],
                ["department.id"],
                name="fk_document_signatory_defaults_department",
            ),
            sa.ForeignKeyConstraint(
                ["staff_id"],
                ["department_staff.id"],
                name="fk_document_signatory_defaults_staff",
            ),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint(
                "department_id",
                "document_type",
                name="uq_document_signatory_department_type",
            ),
        )
    else:
        required_columns = {"id", "department_id", "document_type", "staff_id"}
        missing = required_columns - _table_columns(
            bind, "document_signatory_defaults"
        )
        if missing:
            raise RuntimeError(
                "Existing document_signatory_defaults table does not match the "
                f"refactor schema. Missing columns: {', '.join(sorted(missing))}"
            )

    existing_indexes = _index_names(bind, "document_signatory_defaults")
    if "ix_document_signatory_defaults_department_id" not in existing_indexes:
        op.create_index(
            "ix_document_signatory_defaults_department_id",
            "document_signatory_defaults",
            ["department_id"],
            unique=False,
        )

    metadata = sa.MetaData()
    staff_table = sa.Table(
        "department_staff",
        metadata,
        autoload_with=bind,
    )

    # Seed the de-duplication map with any records that already exist in the
    # new table. This makes the migration safe even if create_all created the
    # table and the admin added staff before running Alembic.
    staff_by_key: dict[tuple[int, str, str], int] = {}
    existing_staff_rows = bind.execute(
        sa.select(
            staff_table.c.id,
            staff_table.c.name,
            staff_table.c.designation,
            staff_table.c.department_id,
        )
    ).mappings().all()

    for row in existing_staff_rows:
        key = (
            int(row["department_id"]),
            _normalized(row["name"]),
            _normalized(row["designation"]),
        )
        staff_by_key[key] = int(row["id"])

    current_default_departments = {
        int(row[0])
        for row in bind.execute(
            sa.select(staff_table.c.department_id).where(
                staff_table.c.is_default_supervisor == sa.true()
            )
        )
    }

    existing_tables = set(sa.inspect(bind).get_table_names())
    role_maps: dict[str, dict[int, int]] = {
        "managers": {},
        "supervisors": {},
        "mentors": {},
    }
    first_supervisor_by_department: dict[int, int] = {}

    for table_name in ("managers", "supervisors", "mentors"):
        if table_name not in existing_tables:
            continue

        old_table = sa.Table(
            table_name,
            metadata,
            autoload_with=bind,
        )
        rows = bind.execute(
            sa.select(
                old_table.c.id,
                old_table.c.name,
                old_table.c.designation,
                old_table.c.department_id,
            ).order_by(old_table.c.id.asc())
        ).mappings().all()

        for row in rows:
            name = " ".join((row["name"] or "").split())
            designation = " ".join((row["designation"] or "").split())
            department_id = int(row["department_id"])
            key = (
                department_id,
                _normalized(name),
                _normalized(designation),
            )

            staff_id = staff_by_key.get(key)
            if staff_id is None:
                staff_id = _insert_and_get_id(
                    bind,
                    staff_table,
                    {
                        "name": name,
                        "designation": designation,
                        "department_id": department_id,
                        "is_default_supervisor": False,
                        "active": True,
                    },
                )
                staff_by_key[key] = staff_id

            role_maps[table_name][int(row["id"])] = staff_id

            if (
                table_name == "supervisors"
                and department_id not in first_supervisor_by_department
            ):
                first_supervisor_by_department[department_id] = staff_id

    # Preserve an explicitly configured default supervisor if one already
    # exists. Otherwise use the first legacy supervisor for that department.
    for department_id, staff_id in first_supervisor_by_department.items():
        if department_id in current_default_departments:
            continue

        bind.execute(
            staff_table.update()
            .where(staff_table.c.department_id == department_id)
            .values(is_default_supervisor=False)
        )
        bind.execute(
            staff_table.update()
            .where(staff_table.c.id == staff_id)
            .values(is_default_supervisor=True)
        )

    intern_columns = _table_columns(bind, "interns")
    if "manager_staff_id" not in intern_columns:
        op.add_column(
            "interns",
            sa.Column("manager_staff_id", sa.Integer(), nullable=True),
        )
    if "supervisor_staff_id" not in intern_columns:
        op.add_column(
            "interns",
            sa.Column("supervisor_staff_id", sa.Integer(), nullable=True),
        )
    if "mentor_staff_id" not in intern_columns:
        op.add_column(
            "interns",
            sa.Column("mentor_staff_id", sa.Integer(), nullable=True),
        )

    interns = sa.Table("interns", sa.MetaData(), autoload_with=bind)
    intern_rows = bind.execute(
        sa.select(
            interns.c.id,
            interns.c.manager_id,
            interns.c.supervisor_id,
            interns.c.mentor_id,
        )
    ).mappings().all()

    for row in intern_rows:
        bind.execute(
            interns.update()
            .where(interns.c.id == row["id"])
            .values(
                manager_staff_id=role_maps["managers"].get(row["manager_id"]),
                supervisor_staff_id=role_maps["supervisors"].get(
                    row["supervisor_id"]
                ),
                mentor_staff_id=role_maps["mentors"].get(row["mentor_id"]),
            )
        )

    _drop_intern_assignment_foreign_keys(
        bind,
        {"manager_id", "supervisor_id", "mentor_id"},
    )

    op.drop_column("interns", "manager_id")
    op.drop_column("interns", "supervisor_id")
    op.drop_column("interns", "mentor_id")

    op.alter_column(
        "interns",
        "manager_staff_id",
        new_column_name="manager_id",
        existing_type=sa.Integer(),
        existing_nullable=True,
    )
    op.alter_column(
        "interns",
        "supervisor_staff_id",
        new_column_name="supervisor_id",
        existing_type=sa.Integer(),
        existing_nullable=True,
    )
    op.alter_column(
        "interns",
        "mentor_staff_id",
        new_column_name="mentor_id",
        existing_type=sa.Integer(),
        existing_nullable=True,
    )

    op.create_foreign_key(
        "fk_interns_manager_department_staff",
        "interns",
        "department_staff",
        ["manager_id"],
        ["id"],
    )
    op.create_foreign_key(
        "fk_interns_supervisor_department_staff",
        "interns",
        "department_staff",
        ["supervisor_id"],
        ["id"],
    )
    op.create_foreign_key(
        "fk_interns_mentor_department_staff",
        "interns",
        "department_staff",
        ["mentor_id"],
        ["id"],
    )

    existing_tables = set(sa.inspect(bind).get_table_names())
    for table_name in ("managers", "supervisors", "mentors"):
        if table_name in existing_tables:
            op.drop_table(table_name)


def downgrade() -> None:
    bind = op.get_bind()

    op.create_table(
        "managers",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("designation", sa.String(length=100), nullable=False),
        sa.Column("department_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["department_id"], ["department.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "supervisors",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("designation", sa.String(length=100), nullable=False),
        sa.Column("department_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["department_id"], ["department.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "mentors",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("designation", sa.String(length=100), nullable=False),
        sa.Column("department_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["department_id"], ["department.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    metadata = sa.MetaData()
    staff = sa.Table("department_staff", metadata, autoload_with=bind)
    managers = sa.Table("managers", metadata, autoload_with=bind)
    supervisors = sa.Table("supervisors", metadata, autoload_with=bind)
    mentors = sa.Table("mentors", metadata, autoload_with=bind)

    role_tables = {
        "manager": managers,
        "supervisor": supervisors,
        "mentor": mentors,
    }
    role_maps: dict[str, dict[int, int]] = {
        "manager": {},
        "supervisor": {},
        "mentor": {},
    }

    staff_rows = list(
        bind.execute(
            sa.select(
                staff.c.id,
                staff.c.name,
                staff.c.designation,
                staff.c.department_id,
            ).order_by(staff.c.id.asc())
        ).mappings()
    )

    for role, table in role_tables.items():
        for row in staff_rows:
            new_id = _insert_and_get_id(
                bind,
                table,
                {
                    "name": row["name"],
                    "designation": row["designation"],
                    "department_id": row["department_id"],
                },
            )
            role_maps[role][int(row["id"])] = new_id

    op.add_column(
        "interns",
        sa.Column("manager_old_id", sa.Integer(), nullable=True),
    )
    op.add_column(
        "interns",
        sa.Column("supervisor_old_id", sa.Integer(), nullable=True),
    )
    op.add_column(
        "interns",
        sa.Column("mentor_old_id", sa.Integer(), nullable=True),
    )

    interns = sa.Table("interns", sa.MetaData(), autoload_with=bind)
    rows = bind.execute(
        sa.select(
            interns.c.id,
            interns.c.manager_id,
            interns.c.supervisor_id,
            interns.c.mentor_id,
        )
    ).mappings().all()

    for row in rows:
        bind.execute(
            interns.update()
            .where(interns.c.id == row["id"])
            .values(
                manager_old_id=role_maps["manager"].get(row["manager_id"]),
                supervisor_old_id=role_maps["supervisor"].get(
                    row["supervisor_id"]
                ),
                mentor_old_id=role_maps["mentor"].get(row["mentor_id"]),
            )
        )

    _drop_intern_assignment_foreign_keys(
        bind,
        {"manager_id", "supervisor_id", "mentor_id"},
    )

    op.drop_column("interns", "manager_id")
    op.drop_column("interns", "supervisor_id")
    op.drop_column("interns", "mentor_id")

    op.alter_column(
        "interns",
        "manager_old_id",
        new_column_name="manager_id",
        existing_type=sa.Integer(),
        existing_nullable=True,
    )
    op.alter_column(
        "interns",
        "supervisor_old_id",
        new_column_name="supervisor_id",
        existing_type=sa.Integer(),
        existing_nullable=True,
    )
    op.alter_column(
        "interns",
        "mentor_old_id",
        new_column_name="mentor_id",
        existing_type=sa.Integer(),
        existing_nullable=True,
    )

    op.create_foreign_key(
        "fk_interns_manager_legacy",
        "interns",
        "managers",
        ["manager_id"],
        ["id"],
    )
    op.create_foreign_key(
        "fk_interns_supervisor_legacy",
        "interns",
        "supervisors",
        ["supervisor_id"],
        ["id"],
    )
    op.create_foreign_key(
        "fk_interns_mentor_legacy",
        "interns",
        "mentors",
        ["mentor_id"],
        ["id"],
    )

    op.drop_table("document_signatory_defaults")
    op.drop_table("department_staff")
