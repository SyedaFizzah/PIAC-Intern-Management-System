# PIAC Intern Management System

A full-stack intern administration system for managing PIAC internship records, department assignments, staff responsibilities, uploaded documents, ID cards, official letters, certificates, and intern validity information.

The project combines a React/Vite administration frontend with a FastAPI/SQLAlchemy backend. Its interface follows a modern PIAC-inspired visual language using green, gold, cream, white, aviation motifs, clean tables, and restrained dashboard components.

> **Project status:** active development. The main intern, department staff, authentication, upload, and document-generation foundations are present. Review the [Known integration gaps and technical debt](#known-integration-gaps-and-technical-debt) section before treating the system as production-ready or publishing a live deployment.

## Table of contents

1. [System overview](#system-overview)
2. [Main capabilities](#main-capabilities)
3. [Technology stack](#technology-stack)
4. [High-level architecture](#high-level-architecture)
5. [Repository structure](#repository-structure)
6. [Frontend routes](#frontend-routes)
7. [Backend API](#backend-api)
8. [Data model](#data-model)
9. [Authentication and authorization](#authentication-and-authorization)
10. [Intern workflow](#intern-workflow)
11. [Department staff workflow](#department-staff-workflow)
12. [Document-generation workflow](#document-generation-workflow)
13. [Environment variables](#environment-variables)
14. [Local development setup](#local-development-setup)
15. [Creating the first administrator](#creating-the-first-administrator)
16. [Running the system](#running-the-system)
17. [Testing and verification](#testing-and-verification)
18. [Data storage and generated files](#data-storage-and-generated-files)
19. [Privacy and security](#privacy-and-security)
20. [GitHub pre-push checklist](#github-pre-push-checklist)
21. [Troubleshooting](#troubleshooting)
22. [Known integration gaps and technical debt](#known-integration-gaps-and-technical-debt)
23. [Recommended next steps](#recommended-next-steps)
24. [License and branding](#license-and-branding)

---

## System overview

The PIAC Intern Management System is intended to provide one administration workspace for the complete intern record lifecycle:

- Authenticate authorized administrators.
- Register interns and automatically generate structured intern IDs.
- Assign each intern to a PIAC department.
- Assign a department manager, supervisor, and mentor.
- Store personal, educational, internship, and validity information.
- Upload an intern profile photograph and support additional backend upload types.
- Search, filter, review, and update intern records.
- Monitor active, expiring, and expired internship records.
- Maintain department managers, supervisors, and mentors.
- Generate ID cards, offer letters, internship certificates, and security letters.
- Provide a foundation for QR-based intern verification.

The current interface is designed primarily for internal administrative use on desktop and responsive web layouts.

### PIAC visual identity

The frontend uses a restrained PIAC-inspired palette and modern aviation styling:

| Token | Value | Typical use |
|---|---|---|
| PIAC green | `#0A5C36` | Primary actions, navigation, icons, and emphasis |
| Dark green | `#06432A` | Hover states and deep aviation panels |
| Light green | `#137A47` | Secondary green accents |
| PIAC gold | `#A6873C` | Eyebrows, brand accents, and highlights |
| Light gold | `#C9A857` | Gradient glow and softer gold accents |
| Cream | `#F5F0E6` | Warm neutral background |
| Ink | `#12261C` | Primary text |

The dashboard background blends green from the left into cream and gold on the right. The login page uses a dark aviation-green panel, gold accents, an aircraft motif, and a clear white sign-in surface.

---

## Main capabilities

### Administrator login

- Username/password login using OAuth2 password form data.
- JWT access token returned by the backend.
- Token stored in browser `localStorage` under:

```text
pia_admin_token
```

- Axios automatically attaches the token to API requests as:

```http
Authorization: Bearer <token>
```

### Dashboard

- PIAC green-to-gold blended background.
- Modern navigation with Dashboard, Add Intern, Department Staff, and Documents.
- Summary cards for:
  - Total interns
  - Active interns
  - Interns expiring within 14 days
  - Departments hosting interns
- Search by intern information.
- Gender and department filters.
- Status badges for active, expiring-soon, expired, and unknown records.
- Intern profile links from the table.
- The former row-level Action column has been removed to reduce clutter.

### Intern registration and editing

The system currently supports the following intern information:

- Full name
- Father name
- Gender
- CNIC
- University
- Discipline
- Department
- Manager
- Supervisor
- Mentor
- Skills
- Internship start date
- Internship end/valid-until date
- Calculated duration in weeks
- Optional project name at backend/model level
- Profile photo
- Additional backend file paths for CNIC, CV, and university ID card

The Add Intern form filters managers, supervisors, and mentors by the selected department. The backend independently validates that every selected staff member belongs to that same department.

### Department staff administration

A protected Department Staff page manages three staff categories:

- Managers
- Supervisors
- Mentors

Administrators can:

- View records by staff category.
- Search by name, designation, or department.
- Filter records by department.
- Add staff members.
- Edit name, designation, and department.
- View intern assignment counts.
- Delete unassigned staff members.

The backend prevents deleting staff members who are assigned to interns. It also prevents moving assigned staff to another department until those interns are reassigned.

### Document center

The navigation includes dedicated pages for:

- Security Letter
- ID Card
- Offer Letter
- Certificate

These pages use a shared document workspace with search, loading states, error handling, intern grouping, and download actions.

### Intern status logic

The frontend derives status from `valid_until`:

- **Expired:** end date is before today.
- **Expiring soon:** end date is today through the next 14 days.
- **Active:** more than 14 days remain.
- **Unknown:** no valid-until date is available.

---

## Technology stack

### Frontend

| Area | Technology |
|---|---|
| Framework | React 18 |
| Build tool | Vite 5 |
| Routing | React Router 6 |
| HTTP client | Axios |
| Styling | Tailwind CSS plus custom CSS |
| Select controls | React Select |
| Icons | Lucide React |
| Language | JavaScript/JSX |

The exact frontend dependency versions are recorded in:

```text
frontend/package.json
frontend/package-lock.json
```

### Backend

| Area | Technology |
|---|---|
| API framework | FastAPI |
| ORM | SQLAlchemy |
| Validation | Pydantic |
| Authentication | OAuth2 password flow and JWT |
| Password hashing | Passlib with bcrypt |
| Configuration | python-dotenv |
| QR generation | qrcode and Pillow |
| DOCX templating | docxtpl and python-docx |
| DOCX-to-PDF conversion | docx2pdf |
| PDF processing | PyMuPDF and ReportLab |
| Security-letter templating | Jinja2 and XeLaTeX |
| Database | Configurable through SQLAlchemy `DATABASE_URL` |
| Language | Python 3.10+ |

> The supplied backend does not currently include a root `requirements.txt` or `pyproject.toml`. A suggested installation command is provided below, but a curated dependency file should be added before release.

### External desktop/system dependencies

Some document-generation features require software outside Python:

- **Microsoft Word on Windows** for `docx2pdf` ID-card conversion.
- **XeLaTeX** for security-letter PDF generation.

A TeX distribution such as MiKTeX or TeX Live must make the `xelatex` command available in the system `PATH`.

---

## High-level architecture

```mermaid
flowchart LR
    A[Administrator browser] --> B[React and Vite frontend]
    B -->|Axios HTTP requests| C[FastAPI backend]
    C --> D[JWT authentication]
    C --> E[SQLAlchemy ORM]
    E --> F[(Database)]
    C --> G[Upload storage]
    C --> H[DOCX and LaTeX templates]
    H --> I[Generated documents]
    C --> J[QR-code generation]
    I --> B
```

### Request flow

1. The administrator signs in from `/login`.
2. The frontend submits form-encoded credentials to `/auth/login`.
3. The backend validates the password and returns a JWT.
4. The frontend stores the JWT in `localStorage`.
5. The Axios interceptor adds the Bearer token to subsequent requests.
6. Protected backend routes validate the token and load the current administrator.
7. SQLAlchemy reads or updates database records.
8. File and document endpoints return uploads or generated files to the frontend.

---

## Repository structure

The intended repository root is:

```text
PIAC-Intern-Management-System/
├── backend/
│   ├── app/
│   │   ├── crud/
│   │   │   ├── admin.py
│   │   │   ├── department.py
│   │   │   ├── intern.py
│   │   │   ├── manager.py
│   │   │   ├── mentor.py
│   │   │   └── supervisor.py
│   │   ├── models/
│   │   │   ├── admin.py
│   │   │   ├── department.py
│   │   │   ├── intern.py
│   │   │   ├── manager.py
│   │   │   ├── mentor.py
│   │   │   └── supervisor.py
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── department.py
│   │   │   ├── intern.py
│   │   │   ├── manager.py
│   │   │   ├── mentor.py
│   │   │   ├── supervisor.py
│   │   │   ├── id_card.py
│   │   │   ├── offer_letter.py
│   │   │   ├── internship_certificate.py
│   │   │   ├── security_letter.py
│   │   │   └── uploads.py
│   │   ├── schemas/
│   │   ├── services/
│   │   │   ├── documents/
│   │   │   └── interns/
│   │   ├── uploads/             # local/private runtime data; do not commit
│   │   ├── documents/           # generated runtime data; do not commit
│   │   ├── database.py
│   │   ├── dependencies.py
│   │   └── main.py
│   └── templates/
│       ├── id_card/
│       ├── internship_certifcate/
│       ├── offer_letter/
│       └── security_letter/
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── dashboard/
│   │   │   ├── documents/
│   │   │   ├── layout/
│   │   │   └── staff/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

### Files that must remain in the frontend

The Vite application requires these entry and route files to exist at their exact paths:

```text
frontend/index.html
frontend/src/main.jsx
frontend/src/index.css
frontend/src/App.jsx
frontend/src/pages/Dashboard.jsx
frontend/src/components/documents/DocumentWorkspace.jsx
```

Avoid extracting patch ZIP files in a way that creates nested paths such as `frontend/src/src/...`.

---

## Frontend routes

| Route | Access | Purpose |
|---|---|---|
| `/login` | Public | Administrator sign-in |
| `/verify/:uniqueId` | Public UI | Intern verification screen; backend support is currently incomplete |
| `/` | Protected | Dashboard and intern overview |
| `/add-intern` | Protected | Register a new intern |
| `/department-staff` | Protected | Manage managers, supervisors, and mentors |
| `/interns/:internId` | Protected | View and edit an intern |
| `/security-letter` | Protected | Security-letter workspace |
| `/id-card` | Protected | ID-card workspace |
| `/offer-letter` | Protected | Offer-letter workspace |
| `/certificate` | Protected | Internship-certificate workspace |

A frontend route is considered protected when `pia_admin_token` exists in browser storage. This is a client-side navigation guard only; real security must always be enforced by the backend.

---

## Backend API

FastAPI automatically exposes interactive API documentation when the backend is running:

```text
http://localhost:8000/docs
http://localhost:8000/redoc
```

### Authentication

| Method | Endpoint | Current auth | Description |
|---|---|---|---|
| `POST` | `/auth/login` | Public | Authenticate an administrator and return a JWT |

The login endpoint expects `application/x-www-form-urlencoded` OAuth2 password fields, not JSON.

### Departments

| Method | Endpoint | Current auth | Description |
|---|---|---|---|
| `GET` | `/departments/` | Public | List departments |
| `POST` | `/departments/` | Public | Create a department |

Department names and codes are unique.

### Interns

| Method | Endpoint | Current auth | Description |
|---|---|---|---|
| `POST` | `/interns/` | JWT required | Create an intern |
| `GET` | `/interns/` | Public | List interns |
| `GET` | `/interns/{intern_id}` | Public | Get one intern |
| `PUT` | `/interns/{intern_id}` | JWT required | Update an intern |
| `DELETE` | `/interns/{intern_id}` | JWT required | Delete an intern |
| `GET` | `/interns/{intern_id}/photo` | Public | Return the stored intern photo |
| `GET` | `/interns/{intern_id}/id_card` | Public | Generate and return the ID-card PDF |

### Managers

| Method | Endpoint | Current auth | Description |
|---|---|---|---|
| `GET` | `/managers/` | JWT required | List managers |
| `POST` | `/managers/` | JWT required | Create a manager |
| `PUT` | `/managers/{manager_id}` | JWT required | Update a manager |
| `DELETE` | `/managers/{manager_id}` | JWT required | Delete an unassigned manager |

### Supervisors

| Method | Endpoint | Current auth | Description |
|---|---|---|---|
| `GET` | `/supervisors/` | JWT required | List supervisors |
| `POST` | `/supervisors/` | JWT required | Create a supervisor |
| `PUT` | `/supervisors/{supervisor_id}` | JWT required | Update a supervisor |
| `DELETE` | `/supervisors/{supervisor_id}` | JWT required | Delete an unassigned supervisor |

### Mentors

| Method | Endpoint | Current auth | Description |
|---|---|---|---|
| `GET` | `/mentors/` | JWT required | List mentors |
| `POST` | `/mentors/` | JWT required | Create a mentor |
| `PUT` | `/mentors/{mentor_id}` | JWT required | Update a mentor |
| `DELETE` | `/mentors/{mentor_id}` | JWT required | Delete an unassigned mentor |

### Uploads

| Method | Endpoint | Current auth | Description |
|---|---|---|---|
| `POST` | `/uploads/interns/{intern_id}/photo` | Public | Upload/replace profile photo |
| `POST` | `/uploads/interns/{intern_id}/cnic` | Public | Upload/replace CNIC file |
| `POST` | `/uploads/interns/{intern_id}/cv` | Public | Upload/replace CV |
| `POST` | `/uploads/interns/{intern_id}/university-id-card` | Public | Upload/replace university ID card |

### Official documents

| Method | Endpoint | Current auth | Output |
|---|---|---|---|
| `GET` | `/interns/{intern_id}/id_card` | Public | PDF |
| `POST` | `/offer-letter/{intern_id}` | JWT required | DOCX |
| `POST` | `/internship-certificate/{intern_id}` | Public | DOCX |
| `POST` | `/security/department/{department_id}` | JWT required | PDF |

The security-letter endpoint requires query parameters:

```text
start_date=YYYY-MM-DD
end_date=YYYY-MM-DD
max_interns=1..15
```

Example:

```text
POST /security/department/3?start_date=2026-08-01&end_date=2026-10-31&max_interns=15
```

---

## Data model

```mermaid
erDiagram
    DEPARTMENT ||--o{ INTERN : hosts
    DEPARTMENT ||--o{ MANAGER : has
    DEPARTMENT ||--o{ SUPERVISOR : has
    DEPARTMENT ||--o{ MENTOR : has
    MANAGER ||--o{ INTERN : manages
    SUPERVISOR ||--o{ INTERN : supervises
    MENTOR ||--o{ INTERN : mentors

    ADMIN {
        int id PK
        string username UK
        string hashed_password
    }

    DEPARTMENT {
        int id PK
        string name UK
        string code UK
    }

    INTERN {
        int id PK
        string unique_id UK
        string name
        string father_name
        string gender
        string cnic UK
        string university
        string discipline
        int department_id FK
        int manager_id FK
        int supervisor_id FK
        int mentor_id FK
        date start_date
        int duration_weeks
        date valid_until
        string project_name
        text skills
        string photo_path
        string cnic_path
        string university_id_card_path
        string CV_path
        string ID_card_path
        string qr_code_path
        datetime created_at
    }

    MANAGER {
        int id PK
        string name
        string designation
        int department_id FK
    }

    SUPERVISOR {
        int id PK
        string name
        string designation
        int department_id FK
    }

    MENTOR {
        int id PK
        string name
        string designation
        int department_id FK
    }
```

### Intern unique-ID format

Intern IDs are automatically generated as:

```text
{DEPARTMENT_CODE}-{YYMM}-{NNN}
```

Example:

```text
IT-2608-000
IT-2608-001
ERP-2608-000
```

Where:

- `DEPARTMENT_CODE` comes from the selected department.
- `YYMM` comes from the internship start date.
- `NNN` is the next available three-digit sequence for that department and month.

The generator examines existing IDs and uses the next value after the highest suffix. It retries database commits if a uniqueness collision occurs.

### Assignment rules

For every intern create or update request:

- The department must exist.
- A manager is optional, but when selected must belong to the intern's department.
- A supervisor is optional, but when selected must belong to the intern's department.
- A mentor is optional, but when selected must belong to the intern's department.
- Assigned staff cannot be deleted.
- Assigned staff cannot be moved to another department until affected interns are reassigned.

---

## Authentication and authorization

### Login behavior

1. The frontend sends the username and password to `/auth/login` as form data.
2. The backend retrieves the administrator by username.
3. Passlib verifies the submitted password against the stored bcrypt hash.
4. A signed JWT is created with:
   - `sub`: administrator username
   - `admin_id`: administrator database ID
   - `exp`: expiration timestamp
5. The token expires after `ACCESS_TOKEN_EXPIRE_MINUTES`, defaulting to 60 minutes.

### Current authorization boundary

Some routes are protected and some are currently public. The [Backend API](#backend-api) table documents the current code exactly.

Before production deployment, protect all routes that expose or modify personal intern information, including:

- Intern list and detail endpoints
- Photo endpoints
- Upload endpoints
- ID-card and certificate endpoints
- Department creation

The frontend's `ProtectedRoute` only checks whether a token string exists. It does not verify expiration or validity before rendering a page.

---

## Intern workflow

### Recommended order of operation

1. Create departments.
2. Create department managers, supervisors, and mentors.
3. Open **Add Intern**.
4. Select a department.
5. Select staff from the department-filtered lists.
6. Enter personal and education data.
7. Enter start and end dates.
8. Select or type skills.
9. Choose a profile photograph.
10. Submit the form.
11. The frontend creates the database record.
12. The backend generates the unique intern ID.
13. The frontend uploads the photo in a second request.
14. The administrator is redirected to the dashboard.

### CNIC validation

The Add Intern form currently expects exactly 13 digits after removing formatting characters. The backend also stores CNIC as a unique value.

### Date and duration behavior

- End date must be later than start date.
- The frontend calculates `duration_weeks` from the date difference.
- `valid_until` is stored as the end date.
- Dashboard status is calculated from `valid_until`.

### Editing an intern

The intern detail page supports editing the main record and staff assignments. When the department changes, incompatible staff assignments should be cleared and then reselected from the new department.

### Deleting an intern

The backend deletes the database record. The current code does not automatically delete every related uploaded file or generated document from disk, so orphan cleanup should be added before production.

---

## Department staff workflow

The Department Staff page loads:

```text
GET /departments/
GET /managers/
GET /supervisors/
GET /mentors/
GET /interns
```

The page uses the intern list to calculate how many interns are assigned to each staff member.

### Create staff

Required fields:

- Name
- Designation
- Department

### Edit staff

Name and designation can be changed. Department changes are rejected with HTTP `409 Conflict` when the staff member still has assigned interns.

### Delete staff

Deletion is rejected with HTTP `409 Conflict` while interns are assigned. Reassign or clear the staff member from all interns first.

---

## Document-generation workflow

### ID card

Endpoint:

```text
GET /interns/{intern_id}/id_card
```

The backend:

1. Loads the intern.
2. Generates and saves a QR code when missing.
3. Requires a saved intern photo.
4. Renders the ID-card DOCX template.
5. Converts the DOCX to PDF through `docx2pdf`.
6. Rasterizes the front and back pages through PyMuPDF.
7. Places both card sides on an A4 PDF using ReportLab.
8. Adds terms and conditions.
9. Deletes intermediate DOCX/PDF/PNG files.
10. Returns the final PDF.

Current template path:

```text
backend/templates/id_card/id_card.docx
```

Important requirement on Windows:

- Microsoft Word must be installed and available to `docx2pdf`.

### Offer letter

Endpoint:

```text
POST /offer-letter/{intern_id}
```

Output:

```text
DOCX
```

Template path:

```text
backend/templates/offer_letter/Internship_Offer_Letter.docx
```

The template context includes intern, department, manager, supervisor, university, discipline, and internship date information.

### Internship certificate

Endpoint:

```text
POST /internship-certificate/{intern_id}
```

Output:

```text
DOCX
```

Template path:

```text
backend/templates/internship_certifcate/internship_certificate.docx
```

The template context includes intern details, department, project, skills, mentor, supervisor, manager, dates, and gender-aware pronouns.

> The directory name currently uses the spelling `internship_certifcate`. Renaming it requires updating the Python path at the same time.

### Security letter

Backend endpoint:

```text
POST /security/department/{department_id}
```

Output:

```text
PDF
```

Template path:

```text
backend/templates/security_letter/security_letter.tex.jinja
```

Requirements and rules:

- `start_date` and `end_date` query parameters are required.
- The request supports up to 15 interns.
- Every selected intern must belong to the same department.
- Every intern must have a CNIC.
- The service expects exactly one supervisor for the department so it can resolve the signatory unambiguously.
- `xelatex` must be installed and available on `PATH`.

Generated documents are written below:

```text
backend/app/documents/
```

These generated files should not be committed to a public repository.

---

## Environment variables

### Backend `.env`

Create:

```text
backend/.env
```

Minimum local example:

```env
DATABASE_URL=sqlite:///./piac_interns.db
SECRET_KEY=replace_with_a_long_random_secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

Generate a secure secret locally:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Optional path overrides supported by the current backend:

```env
TEMPLATES_DIR=./templates
UPLOAD_DIR=./app/uploads
PHOTOS_DIR=./app/uploads/photo
CNIC_DIR=./app/uploads/cnic
UNIVERSITY_ID_CARD_DIR=./app/uploads/university_id_card
CV_DIR=./app/uploads/cv
GENERATED_DIR=./app/documents
```

Use paths appropriate to the machine running the backend. Do not commit real `.env` files.

### Database examples

SQLite:

```env
DATABASE_URL=sqlite:///./piac_interns.db
```

PostgreSQL:

```env
DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/piac_interns
```

MySQL:

```env
DATABASE_URL=mysql+pymysql://username:password@localhost:3306/piac_interns
```

Install the matching database driver when not using SQLite.

### Frontend environment

Create:

```text
frontend/.env.local
```

Example:

```env
VITE_API_URL=http://localhost:8000
```

When `VITE_API_URL` is absent, the frontend defaults to:

```text
http://localhost:8000
```

---

## Local development setup

The following instructions are written for Windows PowerShell because the current workspace path is Windows-based.

### Prerequisites

Install:

- Git
- Node.js 18 LTS or Node.js 20+
- npm
- Python 3.10 or newer
- Microsoft Word for current ID-card PDF conversion
- XeLaTeX for security letters
- A database server only when not using SQLite

### 1. Open the project root

```powershell
cd "I:\PIAC INTERN SYSTEM"
```

Expected folders:

```text
backend
frontend
```

### 2. Set up the backend virtual environment

```powershell
cd backend
py -3.10 -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

When PowerShell blocks activation for the current session:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\.venv\Scripts\Activate.ps1
```

Upgrade pip:

```powershell
python -m pip install --upgrade pip
```

### 3. Install backend packages

Because a dependency file is not currently included, install the packages imported by the backend:

```powershell
pip install fastapi "uvicorn[standard]" sqlalchemy python-dotenv "python-jose[cryptography]" "passlib[bcrypt]" python-multipart pydantic qrcode Pillow docxtpl python-docx docx2pdf PyMuPDF reportlab Jinja2
```

For PostgreSQL:

```powershell
pip install "psycopg[binary]"
```

For MySQL:

```powershell
pip install pymysql
```

After the environment is verified, create a curated dependency file before pushing:

```powershell
pip freeze > requirements.txt
```

Review `requirements.txt` before committing so it does not contain unrelated global packages.

### 4. Create the backend environment file

Create `backend/.env` using the example in [Environment variables](#environment-variables).

### 5. Set up the frontend

Open another terminal:

```powershell
cd "I:\PIAC INTERN SYSTEM\frontend"
npm ci
```

If `npm ci` reports that the lock file and `package.json` are out of sync, run:

```powershell
npm install
```

Then review and commit the resulting `package-lock.json` change only when expected.

Create `frontend/.env.local` when the API is not running at the default URL.

---

## Creating the first administrator

The supplied backend has administrator models and CRUD helpers but no public administrator-registration route or included seed command. Create the first account locally.

From the `backend` folder, create a temporary file named `seed_admin.py`:

```python
from app.crud.admin import create_admin, get_admin_by_username
from app.database import Base, SessionLocal, engine
from app.utils.security import hash_password

USERNAME = "admin"
PASSWORD = "replace-this-with-a-strong-password"

Base.metadata.create_all(bind=engine)

db = SessionLocal()
try:
    existing = get_admin_by_username(db, USERNAME)
    if existing:
        print(f"Administrator '{USERNAME}' already exists.")
    else:
        create_admin(db, USERNAME, hash_password(PASSWORD))
        print(f"Administrator '{USERNAME}' created.")
finally:
    db.close()
```

Run it:

```powershell
python seed_admin.py
```

Then either delete the file or make sure it does not contain a real password before committing it.

Never commit plain-text administrator credentials.

---

## Running the system

### Start the backend

From `backend` with the virtual environment active:

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URLs:

```text
API:     http://localhost:8000
Swagger: http://localhost:8000/docs
ReDoc:   http://localhost:8000/redoc
```

At startup, the backend runs:

```python
Base.metadata.create_all(bind=engine)
```

This creates missing tables. It does not perform schema migrations on existing tables.

### Start the frontend

From `frontend`:

```powershell
npm run dev
```

Default frontend URL:

```text
http://localhost:5173
```

The current backend CORS configuration allows only:

```text
http://localhost:5173
```

Using another frontend hostname or port requires changing the CORS configuration.

### Production frontend build

```powershell
npm run build
```

Preview the build locally:

```powershell
npm run preview
```

---

## Testing and verification

No complete automated test suite is included in the supplied project. Run at least the following checks before pushing or deploying.

### Frontend checks

```powershell
cd frontend
npm ci
npm run build
```

Manual browser checks:

1. Login succeeds with a valid administrator.
2. Invalid login shows an error.
3. Dashboard loads intern records.
4. Search and filters work.
5. Add Intern creates a record.
6. Department staff selectors are filtered by department.
7. Photo upload succeeds.
8. Intern Details updates fields and staff assignments.
9. Department Staff create/edit/delete behavior is correct.
10. ID-card download calls `GET /interns/{id}/id_card` only once.
11. Offer-letter and certificate downloads work.
12. Security-letter behavior is tested after resolving the current frontend/backend endpoint mismatch.
13. Logout clears the token and returns to login.

### Backend syntax/import checks

From `backend`:

```powershell
python -m compileall app
python -c "from app.main import app; print(app.title)"
```

### API checks

Use Swagger at `/docs` to test:

- Login
- Department creation
- Manager/supervisor/mentor CRUD
- Intern creation and validation
- Intern update and deletion
- Upload endpoints
- Document endpoints

### Database checks

Verify:

- Department names and codes are unique.
- Intern CNIC values are unique.
- Intern unique IDs are unique.
- Staff assignments belong to the selected department.
- Staff deletion returns `409` while assigned.

---

## Data storage and generated files

### Uploaded files

Default locations:

```text
backend/app/uploads/photo/
backend/app/uploads/cnic/
backend/app/uploads/cv/
backend/app/uploads/university_id_card/
```

### Generated files

Default locations:

```text
backend/app/documents/qr_codes/
backend/app/documents/id_cards/
backend/app/documents/offer_letters/
backend/app/documents/internship_certificates/
backend/app/documents/security_letters/
```

### Templates that should be committed

```text
backend/templates/id_card/id_card.docx
backend/templates/offer_letter/Internship_Offer_Letter.docx
backend/templates/internship_certifcate/internship_certificate.docx
backend/templates/security_letter/security_letter.tex.jinja
```

Templates are source assets. Uploaded personal records and generated documents are runtime data and should not be committed.

---

## Privacy and security

This project handles personally identifiable information, potentially including:

- Names
- Father names
- CNIC values and files
- Profile photographs
- Universities and disciplines
- CVs
- Internship dates
- Department and staff assignments
- Generated ID cards and official letters

Before publishing to a public GitHub repository:

- Remove all real intern photographs.
- Remove all CNIC scans and numbers from sample data.
- Remove all CVs and university ID-card files.
- Remove generated ID cards, letters, and certificates.
- Remove local database files.
- Remove `.env` files.
- Remove secrets, tokens, passwords, and connection strings.
- Remove real administrator accounts from any committed database dump.
- Confirm that templates do not contain confidential signatures or internal data.
- Obtain authorization to publish PIAC branding, templates, and business content.

### Recommended backend hardening

Before production:

- Require JWT authentication on every private data route.
- Restrict CORS to trusted deployment origins.
- Validate upload MIME type, extension, and maximum size.
- Sanitize uploaded filenames instead of directly incorporating the client filename.
- Store uploads outside the source tree.
- Use environment-specific storage and database credentials.
- Add rate limiting to login and verification routes.
- Add token-expiration handling in the frontend.
- Add audit logging for create, update, delete, upload, and document-generation actions.
- Add CSRF considerations when changing the authentication transport.
- Serve the application over HTTPS.
- Rotate secrets when exposure is suspected.

---

## GitHub pre-push checklist

Repository target:

```text
https://github.com/SyedaFizzah/PIAC-Intern-Management-System
```

### Root `.gitignore`

Create `I:\PIAC INTERN SYSTEM\.gitignore` with at least:

```gitignore
# Frontend dependencies and builds
**/node_modules/
**/dist/
**/.vite/
*.log

# Python cache and environments
**/__pycache__/
*.py[cod]
**/.pytest_cache/
**/.mypy_cache/
**/.ruff_cache/
**/.venv/
**/venv/
**/env/

# Secrets
.env
.env.*
**/.env
**/.env.*
!.env.example
!**/.env.example

# Local databases
*.db
*.sqlite
*.sqlite3

# Private uploads and generated documents
backend/app/uploads/
backend/app/documents/

# Archives and patch files
*.zip
*.rar
*.7z

# Editors and operating systems
.vscode/
.idea/
.DS_Store
Thumbs.db
```

### Files that should be committed

- Frontend source files
- `frontend/package.json`
- `frontend/package-lock.json`
- Backend source files
- Backend templates, after confirming they are safe to publish
- A reviewed dependency file such as `backend/requirements.txt`
- `.gitignore`
- This `README.md`
- Optional safe `.env.example` files

### Files that should not be committed

- `frontend/node_modules/`
- Frontend build output
- Python virtual environments
- Python cache files
- `.env` files
- Local database files
- Real intern uploads
- Generated documents
- Temporary ZIP/RAR patch files
- Passwords, access tokens, private keys, and API secrets

### Inspect before committing

From the project root:

```powershell
cd "I:\PIAC INTERN SYSTEM"
git init
git branch -M main
git add .
git status
```

Review every staged path. To unstage a sensitive file:

```powershell
git restore --staged "path\to\file"
```

Search tracked text for obvious secrets before the first push:

```powershell
git grep -n -I -E "SECRET_KEY|PASSWORD|ACCESS_TOKEN|DATABASE_URL"
```

Review matches carefully; environment-variable names are expected, real values are not.

Run the build and import checks before committing:

```powershell
cd frontend
npm run build
cd ..\backend
python -c "from app.main import app; print(app.title)"
```

Return to the root and commit only after review:

```powershell
cd "I:\PIAC INTERN SYSTEM"
git commit -m "Initial commit: PIAC Intern Management System"
```

---

## Troubleshooting

### Vite cannot resolve `./pages/Dashboard.jsx`

Confirm this exact path exists:

```text
frontend/src/pages/Dashboard.jsx
```

Common incorrect extraction path:

```text
frontend/src/src/pages/Dashboard.jsx
```

Stop and restart Vite after restoring the file:

```powershell
Ctrl+C
npm run dev
```

### Vite cannot resolve `DocumentWorkspace.jsx`

Confirm:

```text
frontend/src/components/documents/DocumentWorkspace.jsx
```

The four document pages import this shared component.

### Vite cannot resolve `StaffForm` or `StaffTable`

Confirm:

```text
frontend/src/components/staff/StaffForm.jsx
frontend/src/components/staff/StaffTable.jsx
```

Also confirm `DepartmentStaff.jsx` imports the same filename casing.

### Fast Refresh reports `EMPTY_FILTERS` is incompatible

This is a Vite React Fast Refresh warning caused by exporting a non-component value from the same module as a component. It usually does not stop a full build. A future cleanup can move `EMPTY_FILTERS` into a separate constants file.

### `POST /interns/{id}/generate-card` returns 404

That route does not exist in the current backend. The ID-card page should call:

```text
GET /interns/{id}/id_card
```

Search the frontend for stale usage:

```powershell
Get-ChildItem -Recurse frontend\src | Select-String "generate-card"
```

### ID-card generation fails

Check:

- The intern exists.
- The intern has a profile photo.
- The photo path exists on disk.
- The ID-card DOCX template exists.
- Microsoft Word is installed.
- `docx2pdf`, PyMuPDF, and ReportLab are installed.
- The backend process can write to `app/documents/id_cards`.

### Security-letter generation fails

Check:

- The correct backend endpoint is used.
- Start and end dates are provided as query parameters.
- The department exists.
- The department has interns.
- Every included intern has a CNIC.
- No more than 15 interns are included.
- Exactly one supervisor exists for the department.
- `xelatex --version` works in the backend terminal.
- The LaTeX template exists.

### Login always fails

Check:

- An administrator record exists.
- The stored password is bcrypt-hashed.
- The request uses form-encoded data.
- `SECRET_KEY` and `DATABASE_URL` are loaded from `backend/.env`.
- The frontend points to the correct API.
- The browser developer tools Network tab shows the actual backend response.

### `DATABASE_URL is not set in the .env file`

Create `backend/.env`, run Uvicorn from the backend directory, and restart the server.

### `SECRET_KEY is not set in the .env file`

Add a long random `SECRET_KEY` to `backend/.env` and restart.

### Browser reports a CORS error

The backend currently permits only:

```text
http://localhost:5173
```

Use that frontend origin or update `allow_origins` in `app/main.py`.

### Staff list is empty

Check:

- The administrator token is valid.
- The backend staff routers are included in `app/main.py`.
- `/managers/`, `/supervisors/`, and `/mentors/` return data in Swagger.
- Departments exist before creating staff.

### Cannot delete or move a staff member

HTTP `409` is intentional when interns are assigned. Edit the affected interns first, then retry.

### Model changes do not appear in an existing database

`Base.metadata.create_all()` only creates missing tables. It does not alter existing columns. Use Alembic migrations or recreate the local development database after backing up any needed data.

---

## Known integration gaps and technical debt

The following items are present in the current supplied code and should be resolved before declaring the project complete.

### 1. Security-letter frontend/backend mismatch

The current frontend download utility calls:

```text
POST /security-letter/{department_id}
```

The backend exposes:

```text
POST /security/department/{department_id}
```

The backend also requires `start_date` and `end_date` query parameters, while the current document workspace does not collect them. The frontend and backend must be aligned.

### 2. Verification frontend has no matching backend routes

The frontend verification page requests:

```text
GET /interns/verify/{unique_id}
GET /interns/verify/{unique_id}/photo
```

Those routes are not present in the supplied backend. The dashboard avatar also attempts the verification-photo route and then falls back to initials when it fails.

The frontend verification page expects fields such as `university`, `discipline`, `department`, and `duration_weeks`, while the existing `InternVerificationResponse` schema declares only `unique_id`, `name`, `department_name`, `department_code`, `valid_until`, and `status`. Align the response contract when the routes are implemented.

Either add the verification endpoints or update the frontend to use the existing numeric intern photo endpoint where appropriate.

### 3. QR code currently stores text, not a verification URL

The generated QR code contains intern details as plain text. It does not currently point to `/verify/{uniqueId}`. Decide whether the QR should contain human-readable text, a signed verification URL, or both.

### 4. Department filter uses static frontend data

`InternFilters.jsx` reads department names from `src/data/departments.js`, while Add Intern and Department Staff load departments from the backend. These sources can become inconsistent.

Use the backend department list everywhere.

### 5. Dashboard filter utility expects `intern.department`

The backend response primarily exposes `department_name`. Parts of the interface handle both names, but `filterInterns()` currently compares `intern.department`. Standardize the response field or normalize frontend data.

### 6. Project name is not captured in the current Add Intern form

The backend and certificate service support `project_name`, but the current registration and detail field definitions do not expose it consistently. Add the field when certificates require project information.

### 7. Additional uploads are not fully exposed in the frontend

The backend supports CNIC, CV, and university ID-card uploads, but the current primary frontend flow exposes only the profile photo. Add secure UI controls and download/view permissions if those files are required.

### 8. Several sensitive routes are public

Intern listing, intern details, photos, uploads, ID cards, certificates, and department creation are not consistently protected. Apply `get_current_admin` or a router-level dependency to private routes.

### 9. No database migration framework

Model changes rely on `create_all`, which cannot safely evolve existing schemas. Add Alembic before long-term use.

### 10. No backend dependency manifest

Add and maintain `backend/requirements.txt` or `pyproject.toml`.

### 11. `cnic_path` database column is too short

The intern model defines:

```python
cnic_path = Column(String(15), nullable=True)
```

A filesystem path will normally exceed 15 characters. Change this to a larger size such as `String(255)` through a migration.

### 12. Security-letter signatory rule conflicts with multiple supervisors

The staff-management system allows multiple supervisors in one department, but the security-letter service requires exactly one supervisor for automatic signatory resolution. Add an explicit department signatory field or choose a supervisor in the security-letter UI.

### 13. Upload filename handling needs hardening

Uploaded filenames currently include the original client filename. Sanitize filenames, validate content type and size, and prevent path-related abuse.

### 14. Client-side token handling is incomplete

The frontend checks only for token presence. It does not automatically handle expiration or globally redirect on API `401` responses.

### 15. Notification button is visual only

The top-bar notification icon currently has no notification data source or action.

### 16. No complete automated test suite

Add backend route/service tests and frontend component/end-to-end tests.

### 17. Generated files and sample personal data exist in the working backend

Remove all generated documents and uploaded photos from the repository working tree before the public first commit.

### 18. Department creation has no dedicated frontend page

The backend supports listing and creating departments, but the current frontend only consumes those records. Create departments through Swagger/API for now, or add a protected department-management page with update/delete safeguards.

### 19. Intern deletion is backend-only in the current interface

The backend exposes `DELETE /interns/{intern_id}`, but the dashboard Action column was intentionally removed and no replacement delete control is currently exposed. Add deletion to an appropriate detail/settings area when required, with confirmation and file cleanup.

---

## Recommended next steps

Suggested order:

1. Resolve the security-letter endpoint and date-input mismatch.
2. Implement or remove the incomplete verification routes.
3. Protect all personal-data and upload routes with JWT authentication.
4. Add `backend/requirements.txt`.
5. Add `.env.example` files with placeholders only.
6. Add Alembic migrations and fix `cnic_path` length.
7. Replace static department filter data with the backend list.
8. Expose `project_name` where certificates need it.
9. Decide and implement a secure QR verification strategy.
10. Add file-size/type validation and safe filename generation.
11. Add backend tests and a frontend production build check in CI.
12. Add a protected department-management workflow or document the API-only process.
13. Decide where intern deletion belongs in the modern interface and add safe cleanup.
14. Remove private/generated content and complete the GitHub pre-push review.

---

## License and branding

No license file was included in the supplied project. Without a license, others do not automatically receive permission to copy, modify, or redistribute the code.

Before making the repository public, decide whether to add a license and confirm that you are authorized to publish:

- PIAC names and visual identity
- Aviation/brand artwork
- Official document templates
- Signatures, letterheads, and internal wording
- Any sample or production data

This project documentation describes the code state supplied for review. Local files changed after that snapshot may differ, so run the checks above immediately before the first commit.
