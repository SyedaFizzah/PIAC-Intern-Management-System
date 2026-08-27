# PIAC Intern Management System

A full-stack internship administration platform developed for **Pakistan International Airlines (PIA / PIAC)** to manage intern onboarding, departmental assignments, official documents, staff signatories, verification, and internship records from one centralized system.

---

## Authorship, Ownership & Purpose

**Designed, architected, and developed by Fizzah Masroor.**

This repository identifies **Fizzah Masroor as the sole creator, author, and owner of the original application source code, system architecture, workflows, database design, UI implementation, and project-specific business logic contained in this repository.**

The system was created **for Pakistan International Airlines (PIA / PIAC)** to support the management of internship operations.

**Copyright © 2026 Fizzah Masroor. All rights reserved.**

No permission is granted to copy, redistribute, sublicense, sell, publish, modify, reverse engineer, or commercially reuse this project's original source code without the written permission of Fizzah Masroor.

Third-party libraries remain subject to their respective licenses. The **PIA / PIAC name, logo, trademarks, brand assets, and other corporate intellectual property remain the property of their respective owner(s)** and are not claimed as original intellectual property of Fizzah Masroor.

> This ownership statement documents the authorship and ownership asserted for this repository. Any separate written employment, commissioning, assignment, or intellectual-property agreement may impose additional legal terms.

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Primary Objectives](#primary-objectives)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Frontend Layer](#frontend-layer)
6. [Backend Layer](#backend-layer)
7. [Database Layer](#database-layer)
8. [File & Document Storage](#file--document-storage)
9. [Authentication & Authorization](#authentication--authorization)
10. [Intern Lifecycle](#intern-lifecycle)
11. [Department & Staff Management](#department--staff-management)
12. [Document Generation System](#document-generation-system)
13. [Bulk Document Generation](#bulk-document-generation)
14. [Security Letter Workflow](#security-letter-workflow)
15. [ID Card & QR Verification](#id-card--qr-verification)
16. [Dashboard Search, Filters & Pagination](#dashboard-search-filters--pagination)
17. [Data Flows](#data-flows)
18. [Core Business Rules](#core-business-rules)
19. [System Complexity](#system-complexity)
20. [API Overview](#api-overview)
21. [Project Structure](#project-structure)
22. [Environment & Configuration](#environment--configuration)
23. [Installation](#installation)
24. [Database Migrations](#database-migrations)
25. [Git & Deployment Workflow](#git--deployment-workflow)
26. [Security Considerations](#security-considerations)
27. [Production Architecture Recommendation](#production-architecture-recommendation)
28. [Testing Checklist](#testing-checklist)
29. [Maintenance Notes](#maintenance-notes)
30. [Ownership Notice](#ownership-notice)

---

# System Overview

The **PIAC Intern Management System** is an administrative information system that manages the operational lifecycle of an intern from onboarding through document generation and verification.

It combines:

- centralized intern records;
- department assignment;
- Manager, Supervisor, and Mentor assignment;
- department staff administration;
- controlled staff signature storage;
- document signatory selection;
- profile photographs and supporting document uploads;
- automatic PIAC intern ID generation;
- QR-code generation and verification;
- offer-letter generation;
- internship-certificate generation;
- ID-card generation;
- security-letter generation;
- compiled CNIC attachments;
- individual and bulk document workflows;
- signed and unsigned document controls;
- database-backed search and filtering;
- administrator authentication;
- password recovery by email;
- SQL Server persistence;
- Alembic database migrations.

The application is intentionally divided into independent frontend, API, domain/service, database, and document-processing layers so that user-interface changes do not require rewriting the database or document-generation logic.

---

# Primary Objectives

The system was designed to solve several operational problems normally created by spreadsheets, manually edited Word files, disconnected staff lists, and duplicated intern records.

The main objectives are:

- maintain one authoritative intern record;
- assign each intern to a valid PIAC department;
- associate interns with department staff rather than duplicate staff names;
- automatically generate unique PIAC intern IDs;
- make official documents reproducible from stored data;
- support individual and bulk document generation;
- provide deliberate control over use of stored staff signatures;
- prevent an intern from being accidentally included in multiple security letters;
- attach supporting CNIC copies to security-letter packages;
- preserve document consistency through reusable templates and backend services;
- allow administrators to find interns without loading the entire database into the browser;
- keep schema evolution controlled through Alembic migrations;
- provide a foundation that can later be deployed centrally for multiple administrators.

---

# Technology Stack

## Frontend

| Technology | Responsibility |
|---|---|
| React | Component-based user interface |
| Vite | Frontend build and development server |
| React Router | Client-side page routing |
| Axios | HTTP communication with FastAPI |
| Tailwind CSS | UI styling and responsive layouts |
| React Select / Creatable Select | Searchable and custom-value form controls |
| Lucide React | Interface icons where appropriate |

## Backend

| Technology | Responsibility |
|---|---|
| Python | Backend language |
| FastAPI | REST API and request validation |
| SQLAlchemy | ORM and database access |
| Pydantic | API request/response schemas |
| Alembic | Database schema migrations |
| PyODBC | Microsoft SQL Server connectivity |
| JWT / python-jose | Administrator access and reset tokens |
| Passlib + bcrypt | Password hashing and verification |
| python-multipart | File uploads |
| python-dotenv | Environment configuration |

## Document & Media Processing

| Technology | Responsibility |
|---|---|
| docxtpl | Word-template rendering |
| python-docx | DOCX manipulation |
| docx2pdf | DOCX-to-PDF conversion where required |
| PyMuPDF (`fitz`) | PDF reading, composition, rendering, and overlays |
| ReportLab | PDF composition for generated assets |
| Pillow | Image validation, normalization, and photo processing |
| qrcode | Intern verification QR-code generation |
| Python `zipfile` | Bulk-download and security-package ZIP creation |
| pywin32 | Windows/Word integration required by parts of the document pipeline |

## Database

**Microsoft SQL Server**, accessed through SQLAlchemy and ODBC Driver 18.

---

# System Architecture

```mermaid
flowchart TB
    U[PIAC Administrator] --> B[Browser]

    subgraph FE[Frontend Layer - React / Vite]
        B --> R[React Router]
        R --> P[Pages]
        P --> C[Reusable Components]
        P --> H[Hooks]
        C --> A[Axios API Client]
        H --> A
    end

    A -->|HTTP / JSON / multipart / binary| API

    subgraph BE[Backend Layer - FastAPI]
        API[FastAPI Routers]
        API --> AUTH[Authentication Dependencies]
        API --> SCH[Pydantic Schemas]
        API --> CRUD[CRUD / Query Layer]
        API --> SVC[Domain & Document Services]

        SVC --> DOC[Document Generation]
        SVC --> QR[QR / Unique ID Services]
        SVC --> MAIL[Email Service]
    end

    CRUD --> ORM[SQLAlchemy ORM]
    SVC --> ORM
    ORM --> DB[(Microsoft SQL Server)]

    DOC --> TMP[DOCX Templates]
    DOC --> FS[(Protected File Storage)]
    QR --> FS
    API --> FS

    MAIL --> SMTP[SMTP Server]
```

The browser never communicates directly with SQL Server. All data operations pass through FastAPI, which applies validation and business rules before accessing the database.

---

# Frontend Layer

The frontend is responsible for interaction, presentation, client-side validation, workflow state, and downloading generated files.

It does **not** own authoritative business data. The database and backend remain the source of truth.

## Routing

The application contains public and administrator-only routes.

Representative routes include:

| Route | Purpose |
|---|---|
| `/login` | Administrator login |
| `/reset-password` | Password-reset form |
| `/verify/:uniqueId` | Public intern verification |
| `/` | Main intern dashboard |
| `/add-intern` | Intern onboarding |
| `/interns/:internId` | Intern details and editing |
| `/department-staff` | Department listing |
| `/department-staff/:departmentId` | Staff for one department |
| `/offer-letter` | Offer-letter workspace |
| `/certificate` | Certificate workspace |
| `/id-card` | ID-card workspace |
| `/security-letter` | Security-letter workspace |

A frontend `ProtectedRoute` prevents unauthenticated navigation to administrator screens.

> Frontend route protection improves user experience but is not a replacement for backend authorization. Sensitive API routes should also use backend authentication dependencies.

## API Client

`frontend/src/api/client.js` centralizes API requests.

The client:

1. reads the administrator JWT from browser storage;
2. attaches it as an `Authorization: Bearer <token>` header;
3. uses the configured API base URL;
4. allows pages and hooks to reuse one consistent request layer.

Conceptually:

```text
React Component
      ↓
Axios client
      ↓
Authorization header
      ↓
FastAPI endpoint
```

## Pages

### Dashboard

Provides the main searchable intern register.

Responsibilities include:

- keyword search;
- department filter;
- gender filter;
- university filter;
- server-side sorting;
- pagination;
- navigation into intern details.

The dashboard does not download every intern and then filter in JavaScript. Search/filter/sort operations are delegated to SQL Server through the backend.

### Add Intern

Controls intern onboarding.

The form includes:

- personal information;
- father's name;
- gender;
- CNIC number;
- university;
- discipline;
- department;
- project/assignment;
- skills;
- start date;
- internship duration/end date;
- Manager;
- Supervisor;
- Mentor;
- required/optional uploads.

Custom validation is used rather than relying on the browser's default `required` popups.

### Intern Details

Displays and updates an existing intern.

It supports:

- personal-data editing;
- academic-data editing;
- department and staff assignment changes;
- project editing;
- skills editing;
- profile-photo replacement;
- CNIC replacement/download;
- university-ID replacement/download;
- CV replacement/download.

### Departments

The first view shows departments rather than a large combined staff table.

Selecting a department opens its staff-management view.

The page supports:

- adding a department;
- viewing department staff;
- adding/editing staff;
- activating/deactivating staff;
- uploading/replacing/removing stored signatures;
- setting a default supervisor.

### Document Workspaces

Offer Letter, Certificate, ID Card, and Security Letter use document-specific workspaces instead of permanently displaying a large unfiltered intern list.

The document workspace supports:

- individual mode;
- bulk mode;
- search;
- department filtering;
- assignment-status filtering;
- selectable eligible interns;
- validation of missing requirements;
- signed/unsigned generation controls.

---

# Backend Layer

FastAPI is responsible for authoritative validation, database access, authentication, file handling, and document generation.

The backend is organized into several layers.

```mermaid
flowchart LR
    REQ[HTTP Request]
    --> ROUTER[Router]
    --> SCHEMA[Pydantic Validation]
    --> RULES[Business Rules]
    --> CRUD[CRUD / Queries]
    --> ORM[SQLAlchemy]
    --> DB[(SQL Server)]

    RULES --> SERVICE[Service Layer]
    SERVICE --> FILES[Files / Templates]
    SERVICE --> OUTPUT[Generated Document]
```

## Routers

Routers expose HTTP endpoints and coordinate application workflows.

Major router groups include:

- `auth.py`
- `intern.py`
- `department.py`
- `department_staff.py`
- `uploads.py`
- `offer_letter.py`
- `internship_certificate.py`
- `id_card.py`
- `security_letter.py`

Routers should remain orchestration-focused. Complex document logic belongs in services rather than being embedded directly in endpoint functions.

## Schemas

Pydantic schemas define the API contract.

They control:

- required fields;
- optional fields;
- input types;
- response shapes;
- bulk-generation payloads;
- signatory selections.

This creates a validation boundary before raw data reaches SQLAlchemy.

## CRUD / Query Layer

CRUD modules contain reusable persistence operations such as:

- finding staff;
- resolving default supervisors;
- dashboard query construction;
- dynamic form-option discovery;
- updating database entities.

Separating query logic from routers makes it easier to test and evolve.

## Service Layer

The service layer contains operations that are more complex than standard CRUD.

Examples:

- intern unique-ID generation;
- QR-code generation;
- document rendering;
- signature insertion;
- CNIC compilation;
- authentication logic;
- SMTP password-reset email delivery.

---

# Database Layer

The database is the authoritative record of internship state.

## Core Entities

```mermaid
erDiagram
    ADMIN {
        int id PK
        string username
        string hashed_password
        string email
    }

    DEPARTMENT {
        int id PK
        string name
        string code
    }

    DEPARTMENT_STAFF {
        int id PK
        int department_id FK
        string name
        string designation
        string signature_path
        boolean is_default_supervisor
        boolean active
    }

    INTERN {
        int id PK
        string unique_id
        string name
        string father_name
        string gender
        string cnic
        string university
        string discipline
        int department_id FK
        int manager_id FK
        int supervisor_id FK
        int mentor_id FK
        string project_name
        text skills
        date start_date
        int duration_weeks
        date valid_until
        string photo_path
        string cnic_path
        string university_id_card_path
        string CV_path
        string qr_code_path
        datetime security_letter_issued_at
        datetime created_at
    }

    DOCUMENT_SIGNATORY_DEFAULT {
        int id PK
        int department_id FK
        string document_type
        int staff_id FK
    }

    DEPARTMENT ||--o{ DEPARTMENT_STAFF : contains
    DEPARTMENT ||--o{ INTERN : receives
    DEPARTMENT ||--o{ DOCUMENT_SIGNATORY_DEFAULT : configures

    DEPARTMENT_STAFF ||--o{ INTERN : "manager assignment"
    DEPARTMENT_STAFF ||--o{ INTERN : "supervisor assignment"
    DEPARTMENT_STAFF ||--o{ INTERN : "mentor assignment"
    DEPARTMENT_STAFF ||--o{ DOCUMENT_SIGNATORY_DEFAULT : signs
```

## Unified Department Staff Model

Manager, Supervisor, and Mentor are **assignments**, not separate categories of people.

A staff member exists once in `department_staff`.

An intern then references staff through:

```text
manager_id
supervisor_id
mentor_id
```

All three point to the same `department_staff` table.

This prevents unnecessary duplicate records such as one employee appearing independently in Manager, Supervisor, and Mentor tables.

## Document Signatories

The person who supervises an intern is not automatically assumed to be the person authorized to sign every official document.

The system therefore separates:

```text
Intern operational assignment
        ≠
Official document signatory
```

`document_signatory_defaults` remembers a preferred signatory per department and document type.

Example:

```text
Information Technology + Certificate → Staff A
Information Technology + Offer Letter → Staff B
Information Technology + Security Letter → Staff C
```

---

# File & Document Storage

The database stores metadata and file paths while the actual uploaded files are stored on the filesystem.

Typical categories include:

```text
uploads/
├── photo/
├── cnic/
├── university_id_card/
├── cv/
└── signatures/

documents/
├── qr_codes/
├── offer_letters/
├── internship_certificates/
├── id_cards/
└── security_letters/
```

The path layer is configurable in the document base service through environment values such as:

- `UPLOAD_DIR`
- `PHOTOS_DIR`
- `CNIC_DIR`
- `UNIVERSITY_ID_CARD_DIR`
- `CV_DIR`
- `SIGNATURE_DIR`
- `GENERATED_DIR`
- `TEMPLATES_DIR`

For a multi-computer production deployment, these directories should eventually point to protected centralized storage instead of a different local folder on each administrator computer.

Sensitive uploads such as CNICs and staff signatures should **never be committed to Git**.

---

# Authentication & Authorization

## Administrator Login

```mermaid
sequenceDiagram
    participant A as Administrator
    participant F as React Frontend
    participant B as FastAPI
    participant D as SQL Server

    A->>F: Enter username + password
    F->>B: POST /auth/login
    B->>D: Find administrator
    D-->>B: Hashed password
    B->>B: Verify password
    B-->>F: JWT access token
    F->>F: Store pia_admin_token
    F->>B: Future requests + Bearer token
```

The backend hashes administrator passwords and returns a JWT after successful authentication.

## Password Recovery

Password recovery is username-based.

Flow:

```mermaid
sequenceDiagram
    participant A as Administrator
    participant F as Frontend
    participant B as FastAPI
    participant D as SQL Server
    participant M as SMTP Server

    A->>F: Enter username
    F->>B: POST /auth/forgot-password
    B->>D: Resolve recovery email
    B->>B: Create reset token
    B->>M: Send reset email
    M-->>A: Reset link
    A->>F: Open /reset-password?token=...
    F->>B: POST /auth/reset-password
    B->>D: Replace password hash
```

The public forgot-password response is intentionally non-specific for unknown accounts to reduce account enumeration.

---

# Intern Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Onboarding
    Onboarding --> RecordCreated
    RecordCreated --> FilesUploaded
    FilesUploaded --> Assigned
    Assigned --> ActiveInternship
    ActiveInternship --> DocumentsGenerated
    DocumentsGenerated --> Completed
    Completed --> CertificateIssued

    RecordCreated --> Updated
    FilesUploaded --> Updated
    Assigned --> Updated
    Updated --> ActiveInternship
```

## 1. Onboarding

An administrator enters the intern's details.

The backend validates:

- department exists;
- selected Manager belongs to that department;
- selected Supervisor belongs to that department;
- selected Mentor belongs to that department;
- selected staff are active.

If no Supervisor is explicitly supplied, the department's configured default Supervisor can be automatically assigned.

## 2. Unique ID Generation

After the intern database row is created, the backend generates a department/date-based unique identifier.

Current format:

```text
{DEPARTMENT_CODE}-{YYMM}-{NNN}
```

Example:

```text
ERP-2608-003
```

The sequence is calculated from existing IDs sharing the same department/year/month prefix.

The generator retries on a uniqueness collision.

## 3. Supporting Documents

Intern files can include:

| File | Requirement |
|---|---|
| Profile photograph | Required |
| CNIC PDF containing both sides | Required |
| University ID | Required |
| CV | Optional |

The system also stores generated QR-code and ID-card paths.

## 4. Assignment

The intern can be assigned:

- Manager;
- Supervisor;
- Mentor.

These are independent relationships to Department Staff.

## 5. Completion / Document Stage

Stored internship data is reused to generate official documents without repeatedly typing the same information.

---

# Department & Staff Management

The department subsystem models the organizational context around each internship.

```mermaid
flowchart LR
    D[Department]
    --> S1[Staff Member A]
    D --> S2[Staff Member B]
    D --> S3[Staff Member C]

    S1 --> M[Can be assigned as Manager]
    S1 --> SP[Can be assigned as Supervisor]
    S1 --> MT[Can be assigned as Mentor]
    S1 --> SG[Can be selected as Document Signatory]
```

A Department Staff record contains operational identity information such as:

- name;
- designation;
- department;
- active/inactive state;
- optional stored signature;
- default-supervisor state.

## Default Supervisor

Each department can nominate a default Supervisor.

When an intern is placed in that department, the backend can use that staff member as the initial Supervisor assignment while still allowing an administrator to change the assignment for a specific intern.

## Signature Storage

A staff signature is optional.

The backend validates signature image uploads and normalizes them before storage.

The API exposes whether a signature exists rather than exposing the storage path as public content.

The signature is intended to be consumed by document-generation services, not published as an unrestricted image URL.

---

# Document Generation System

The document subsystem is one of the most complex parts of the application.

It combines:

```text
Database data
+ Department staff
+ Signatory configuration
+ Uploaded photos/CNICs
+ Word/PDF templates
+ Business rules
+ File generation
= Official PIAC intern documents
```

## Supported Document Families

### Offer Letter

Generated from intern and department data.

Typical inputs include:

- intern name;
- university;
- discipline;
- department;
- internship dates;
- Manager;
- selected closing signatory.

Output filename is based on the intern's PIAC unique ID, for example:

```text
ERP-2608-003_offer_letter_unsigned.docx
ERP-2608-003_offer_letter_signed.docx
```

### Internship Certificate

Uses internship and completion information such as:

- intern name;
- university;
- discipline;
- project;
- skills;
- internship dates;
- Manager;
- Mentor;
- selected signatory;
- pronoun-aware wording.

Example output:

```text
ERP-2608-003_internship_certificate_unsigned.docx
```

### ID Card

The ID-card pipeline uses:

- intern details;
- profile photograph;
- generated QR code;
- DOCX template;
- DOCX-to-PDF conversion;
- PDF rendering/composition.

The profile photograph is normalized so it can fit the defined card frame without unnecessary cropping.

Example:

```text
ERP-2608-003_id_card.pdf
```

### Security Letter

The Security Letter is department-based and may include multiple interns.

The current package is designed to return:

```text
Security_Letter_<Department>_<date>_<mode>.zip
│
├── Security_Letter_<Department>_<date>_<mode>.docx
└── Security_Letter_<Department>_<date>_<mode>_CNICs.pdf
```

The DOCX is the official letter.

The PDF contains the supporting CNIC pages for the interns included in that letter.

---

# Signed vs. Unsigned Documents

Stored signatures are treated as a sensitive capability.

The system separates:

```text
Who signs?
```

from:

```text
Should the stored signature image be embedded?
```

Every document-generation session defaults to:

```text
Without stored signature
```

An administrator must explicitly choose:

```text
Include stored signature
```

for that generation.

The signed state is **not remembered** between generations.

The preferred **signatory**, however, can be remembered per department/document type for convenience.

```mermaid
flowchart TD
    G[Generate Document]
    --> S[Resolve department signatory]
    S --> M{Include stored signature?}

    M -->|No - default| U[Generate unsigned]
    M -->|Yes| H{Selected staff has signature?}
    H -->|No| X[Block generation]
    H -->|Yes| SG[Embed signature]
```

This design reduces accidental generation of signed documents while retaining efficient signatory selection.

---

# Bulk Document Generation

Offer Letters, Certificates, and ID Cards support bulk workflows.

Bulk generation is not implemented as repeated browser clicks. The backend validates the complete selection and produces a downloadable ZIP.

## Eligibility Requirement

For bulk document generation, every selected intern must have:

```text
Manager assigned
AND
Supervisor assigned
AND
Mentor assigned
```

If any assignment is missing, that intern is treated as incomplete and cannot be used for the bulk operation.

ID-card bulk generation additionally requires the profile photo needed by the ID-card pipeline.

## Bulk Flow

```mermaid
sequenceDiagram
    participant A as Administrator
    participant F as React
    participant B as FastAPI
    participant D as SQL Server
    participant G as Document Services

    A->>F: Choose Bulk mode
    F->>B: GET document candidates
    B->>D: Load intern eligibility data
    D-->>B: Interns + assignments
    B-->>F: Candidate list

    A->>F: Select eligible interns
    F->>F: Block incomplete selections
    A->>F: Generate

    F->>B: POST bulk request
    B->>D: Revalidate interns
    B->>G: Generate each document
    G-->>B: Generated files
    B->>B: Build ZIP
    B-->>F: ZIP download
```

The backend revalidates eligibility even if the frontend has already done so. This prevents direct API calls from bypassing the business rules.

Bulk offer-letter and certificate selections may span more than one department. When that happens, the authorization modal resolves one signatory for each represented department.

---

# Security Letter Workflow

Security Letter processing has stricter controls because it contains multiple intern identities and CNIC attachments.

## Rules

A Security Letter:

- belongs to one department;
- contains at most 15 interns;
- requires Manager, Supervisor, and Mentor assignments;
- requires a stored CNIC document for every selected intern;
- cannot include an intern who was previously successfully included in another Security Letter;
- supports signed and unsigned output;
- generates a DOCX plus a separate compiled CNIC PDF;
- marks interns as issued only after the complete package succeeds.

## One-Time Inclusion Rule

The intern record contains:

```text
security_letter_issued_at
```

Once successfully assigned to a Security Letter, that timestamp prevents reuse.

This is enforced in the backend, not merely by disabling a checkbox in the frontend.

```mermaid
flowchart TD
    I[Selected Intern]
    --> A{Already issued?}
    A -->|Yes| B[Reject selection / HTTP 409]
    A -->|No| C{Assignments complete?}
    C -->|No| D[Reject]
    C -->|Yes| E{CNIC available?}
    E -->|No| F[Reject]
    E -->|Yes| G[Generate DOCX]
    G --> H[Build CNIC PDF]
    H --> Z[Build ZIP]
    Z --> K{All outputs successful?}
    K -->|No| R[Rollback / keep intern eligible]
    K -->|Yes| T[Set security_letter_issued_at]
```

The update is performed with an additional database-side condition so two simultaneous requests cannot silently issue the same intern twice.

## CNIC Compilation

Each selected intern's stored CNIC PDF is consumed by the backend and incorporated into the compiled attachment PDF.

The generated package keeps the Security Letter and identity attachments separate:

```text
Official document     → DOCX
Supporting identities → compiled PDF
Distribution package  → ZIP
```

This is clearer than mixing the actual letter and CNIC pages into one PDF.

---

# ID Card & QR Verification

Each intern can have a QR code associated with their PIAC unique ID.

The QR code supports a verification URL such as:

```text
/verify/<unique-id>
```

The public verification page can be used to check the intern against the system record.

## ID Card Pipeline

```mermaid
flowchart LR
    DB[(Intern Record)]
    --> PHOTO[Profile Photo]
    DB --> QR[QR Code]
    PHOTO --> DOCX[Render ID Card DOCX]
    QR --> DOCX
    DOCX --> PDF[Convert to PDF]
    PDF --> IMG[Rasterize card sides]
    IMG --> FINAL[Compose final ID-card PDF]
```

If a QR code does not exist when an ID card is requested, the backend can generate it before continuing.

---

# Dashboard Search, Filters & Pagination

The dashboard is designed for a growing intern database.

Instead of:

```text
SQL Server → return every intern → React filters everything
```

the system uses:

```text
React filter state
      ↓
query parameters
      ↓
FastAPI
      ↓
SQLAlchemy query
      ↓
SQL Server filters/sorts/paginates
      ↓
only requested page returned
```

Representative endpoint:

```http
GET /interns/dashboard
    ?search=...
    &department=...
    &gender=...
    &university=...
    &sort=...
    &page=1
    &page_size=25
```

Supported sorting includes:

- newest;
- name A–Z / Z–A;
- unique ID ascending/descending;
- internship start date;
- expiring soon;
- latest end date.

The search is intended to cover identifying intern data while the dashboard itself does not need to display every searchable field.

---

# Dynamic Form Options

Universities, disciplines, and skills are designed to remain flexible rather than being permanently restricted to a hard-coded list.

The intended data pattern is:

```text
Frontend defaults
      +
distinct values already stored in SQL Server
      ↓
deduplicated options
```

This allows administrators to use known defaults while new values naturally become available system-wide after they are saved to intern records.

Departments are database-driven rather than relying on a frontend-only department list.

---

# Data Flows

## Intern Creation Data Flow

```mermaid
sequenceDiagram
    participant A as Admin
    participant UI as AddIntern.jsx
    participant API as FastAPI Intern Router
    participant STAFF as Department Staff
    participant DB as SQL Server
    participant ID as Unique ID Service

    A->>UI: Enter intern information
    UI->>API: POST /interns/
    API->>DB: Validate department
    API->>STAFF: Validate manager/supervisor/mentor
    STAFF-->>API: Valid assignments
    API->>DB: Insert intern with temporary ID
    API->>ID: Generate CODE-YYMM-NNN
    ID->>DB: Check existing prefixes
    ID->>DB: Commit unique ID
    DB-->>API: Created intern
    API-->>UI: Intern response
```

## File Upload Data Flow

```mermaid
flowchart LR
    UI[Intern Details / Add Intern]
    -->|multipart upload| API[Upload Endpoint]
    API --> VAL[Validate type / size / file]
    VAL --> FS[(Protected File Storage)]
    FS --> PATH[Relative or configured path]
    PATH --> DB[(Intern/Staff record)]
```

## Individual Document Data Flow

```mermaid
sequenceDiagram
    participant A as Admin
    participant UI as Document Modal
    participant API as FastAPI
    participant DB as SQL Server
    participant DS as Document Service

    A->>UI: Select intern
    UI->>API: Request signatory options
    API->>DB: Load active department staff/default
    DB-->>API: Staff options
    API-->>UI: Signatory data

    A->>UI: Choose signer + signed/unsigned
    UI->>API: Generate request
    API->>DB: Validate intern + signatory
    API->>DS: Build document
    DS-->>API: Generated path
    API-->>UI: Binary download
```

## Bulk Data Flow

```mermaid
flowchart TD
    F[Filters/Search]
    --> C[Candidate API]
    C --> E[Eligibility]
    E --> S[Selected Intern IDs]
    S --> R[Bulk Request]
    R --> V[Backend Revalidation]
    V --> G[Generate N Documents]
    G --> ZIP[Build ZIP]
    ZIP --> DL[Browser Download]
```

---

# Core Business Rules

The application contains business logic beyond ordinary CRUD.

Important invariants include:

1. Every intern belongs to one valid department.
2. Manager, Supervisor, and Mentor IDs must refer to Department Staff.
3. An assigned staff member must belong to the intern's selected department.
4. Inactive staff cannot be newly assigned.
5. A configured department Supervisor can be used as the default assignment.
6. Document signatory selection is independent of intern Supervisor assignment.
7. Signed output requires a stored signature for the selected signatory.
8. Signature inclusion defaults to **off** for every generation.
9. Bulk generation requires Manager + Supervisor + Mentor.
10. ID-card generation requires the necessary profile/QR assets.
11. Security Letters are limited to one department and a maximum of 15 interns.
12. Security Letter candidates require a stored CNIC document.
13. An intern successfully included in a Security Letter cannot be included again.
14. Security-letter issuance is recorded only after the complete output package succeeds.
15. Generated filenames use business identifiers such as the PIAC unique ID rather than exposing internal database IDs where appropriate.
16. Database schema changes are performed through Alembic rather than runtime `create_all()` schema mutation.

---

# System Complexity

This project is not a single CRUD form. Its complexity comes from interactions between independent domains.

## 1. Relational Complexity

The system contains several relationship types:

```text
Department
  ├── many Interns
  ├── many Staff
  └── document signatory defaults

Staff
  ├── can manage many Interns
  ├── can supervise many Interns
  ├── can mentor many Interns
  └── can sign multiple document types
```

The same staff entity participates in different semantic roles without being duplicated.

## 2. State Complexity

An intern's document eligibility depends on more than whether the intern exists.

For example:

```text
Offer/Certificate bulk eligible
= Manager + Supervisor + Mentor complete

ID Card bulk eligible
= assignments complete + photo/QR requirements

Security Letter eligible
= assignments complete
+ CNIC document exists
+ correct department
+ not previously issued
```

## 3. Document Complexity

Documents depend on:

- template availability;
- database state;
- image state;
- staff selection;
- signature authorization;
- temporary files;
- PDF/DOCX conversions;
- output cleanup;
- ZIP packaging;
- browser download handling.

A successful HTTP response is only returned once the requested output has actually been generated.

## 4. Concurrency Complexity

PIAC unique IDs use a retry strategy around unique database constraints.

Security Letter issuance performs server-side duplicate protection to reduce the possibility of two administrators issuing the same intern concurrently.

## 5. Migration Complexity

The system has evolved from separate Manager/Supervisor/Mentor tables into a unified Department Staff model.

That change required:

- creating a new table;
- de-duplicating existing staff;
- remapping intern foreign keys;
- preserving existing assignments;
- creating signatory defaults;
- dropping legacy tables only after successful migration.

This is why Alembic is a core architectural component rather than an optional utility.

## 6. Privacy Complexity

The application processes personally identifiable information, including:

- CNIC numbers;
- CNIC copies;
- profile photographs;
- CVs;
- university identification;
- staff signatures.

The storage and authorization design must therefore be treated as a sensitive administrative system rather than a public content application.

---

# API Overview

The exact OpenAPI specification is generated automatically by FastAPI. While the server is running, use:

```text
http://localhost:8000/docs
```

for Swagger UI.

Representative endpoint families include:

## Authentication

```http
POST /auth/login
POST /auth/forgot-password
POST /auth/reset-password
PUT  /auth/recovery-email
```

## Interns

```http
POST /interns/
GET  /interns/form-options
GET  /interns/dashboard/options
GET  /interns/dashboard
GET  /interns/document-candidates
GET  /interns/{intern_id}
PUT  /interns/{intern_id}
```

Additional upload/photo/document routes are implemented by the relevant routers.

## Departments

```http
GET  /departments/
POST /departments/
```

## Department Staff

```http
GET  /department-staff/
POST /department-staff/
PUT  /department-staff/{staff_id}
GET  /department-staff/document-options
```

The staff router also handles signature-management operations.

## Offer Letters

```http
POST /offer-letter/{intern_id}
POST /offer-letter/bulk
```

## Certificates

```http
POST /internship-certificate/{intern_id}
POST /internship-certificate/bulk
```

## ID Cards

```http
GET  /interns/{intern_id}/id_card
POST /id-cards/bulk
```

## Security Letters

```http
POST /security/department/{department_id}
```

Security-letter generation receives the explicitly selected intern IDs rather than implicitly taking whichever 15 interns happen to be returned first.

---

# Project Structure

The exact repository may include additional templates, migrations, assets, and support modules, but the primary architecture is:

```text
PIAC-Intern-Management-System/
│
├── backend/
│   ├── app/
│   │   ├── crud/
│   │   │   ├── intern.py
│   │   │   ├── department.py
│   │   │   └── department_staff.py
│   │   │
│   │   ├── models/
│   │   │   ├── admin.py
│   │   │   ├── department.py
│   │   │   ├── department_staff.py
│   │   │   ├── document_signatory_default.py
│   │   │   └── intern.py
│   │   │
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── department.py
│   │   │   ├── department_staff.py
│   │   │   ├── intern.py
│   │   │   ├── uploads.py
│   │   │   ├── offer_letter.py
│   │   │   ├── internship_certificate.py
│   │   │   ├── id_card.py
│   │   │   └── security_letter.py
│   │   │
│   │   ├── schemas/
│   │   │   ├── auth.py
│   │   │   ├── intern.py
│   │   │   ├── department_staff.py
│   │   │   └── document_bulk.py
│   │   │
│   │   ├── services/
│   │   │   ├── auth.py
│   │   │   ├── email.py
│   │   │   ├── interns/
│   │   │   │   ├── unique_id.py
│   │   │   │   └── qr_code.py
│   │   │   └── documents/
│   │   │       ├── base.py
│   │   │       ├── bulk.py
│   │   │       ├── signatory.py
│   │   │       ├── offer_letter.py
│   │   │       ├── internship_certificate.py
│   │   │       ├── id_card.py
│   │   │       ├── security_letter.py
│   │   │       └── cnic_bundle.py
│   │   │
│   │   ├── database.py
│   │   ├── dependencies.py
│   │   └── main.py
│   │
│   ├── alembic/
│   │   └── versions/
│   │
│   ├── templates/
│   │   ├── offer_letter/
│   │   ├── internship_certifcate/
│   │   ├── id_card/
│   │   └── security_letter/
│   │
│   ├── uploads/            # private runtime data; do not commit
│   ├── requirements.txt
│   └── alembic.ini
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js
│   │   │
│   │   ├── components/
│   │   │   ├── dashboard/
│   │   │   ├── documents/
│   │   │   ├── layout/
│   │   │   └── staff/
│   │   │
│   │   ├── data/
│   │   │   ├── disciplines.js
│   │   │   ├── genders.js
│   │   │   ├── skills.js
│   │   │   └── universities.js
│   │   │
│   │   ├── hooks/
│   │   │   ├── useDepartmentStaff.js
│   │   │   ├── useInternFormOptions.js
│   │   │   └── useInterns.js
│   │   │
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── ResetPassword.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── AddIntern.jsx
│   │   │   ├── InternDetails.jsx
│   │   │   ├── Departments.jsx
│   │   │   ├── OfferLetter.jsx
│   │   │   ├── Certificate.jsx
│   │   │   ├── IdCard.jsx
│   │   │   ├── SecurityLetter.jsx
│   │   │   └── VerifyIntern.jsx
│   │   │
│   │   ├── utils/
│   │   │   ├── download.js
│   │   │   ├── filters.js
│   │   │   ├── intern.js
│   │   │   └── selectStyles.js
│   │   │
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   │
│   ├── package.json
│   └── vite.config.*
│
├── .gitignore
└── README.md
```

---

# Environment & Configuration

Do not commit `.env`.

A backend environment typically needs values for database/auth configuration plus SMTP and storage configuration.

The email service uses variables including:

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_USERNAME=
SMTP_PASSWORD=
SMTP_FROM_EMAIL=
SMTP_FROM_NAME=PIAC Intern Management System
SMTP_USE_TLS=true

FRONTEND_URL=http://localhost:5173
```

Storage can be redirected using values such as:

```env
TEMPLATES_DIR=
UPLOAD_DIR=
PHOTOS_DIR=
CNIC_DIR=
UNIVERSITY_ID_CARD_DIR=
CV_DIR=
SIGNATURE_DIR=
GENERATED_DIR=
```

Use the database and JWT variable names defined by the active `backend/app/database.py` and security configuration in the repository.

Never place actual credentials in this README.

---

# Installation

## Prerequisites

Recommended local development environment:

- Windows;
- Python 3.10;
- Node.js + npm;
- Microsoft SQL Server;
- Microsoft ODBC Driver 18 for SQL Server;
- Microsoft Word where required by the DOCX-to-PDF path;
- Git.

## 1. Clone

```powershell
git clone <repository-url>
cd "PIAC-Intern-Management-System"
```

## 2. Backend

```powershell
cd backend

py -3.10 -m venv venv
.\venv\Scripts\Activate.ps1

.\venv\Scripts\python.exe -m pip install --upgrade pip
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

Create the local `.env` file with the required database, JWT, SMTP, frontend URL, and optional storage configuration.

## 3. Database

Before applying migrations to an existing operational database, create a backup.

Then:

```powershell
.\venv\Scripts\python.exe -m alembic current
.\venv\Scripts\python.exe -m alembic heads
.\venv\Scripts\python.exe -m alembic upgrade head
```

There should normally be one Alembic code head.

If multiple heads unexpectedly appear, resolve the migration history rather than using `upgrade heads` blindly.

## 4. Start Backend

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Default development API:

```text
http://localhost:8000
```

Swagger:

```text
http://localhost:8000/docs
```

## 5. Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Default development UI:

```text
http://localhost:5173
```

---

# Database Migrations

Alembic is the database schema authority.

Do not rely on:

```python
Base.metadata.create_all(...)
```

to upgrade an existing production schema.

`create_all()` can create missing tables but does not safely represent controlled schema evolution such as:

- widening columns;
- remapping foreign keys;
- migrating staff data;
- de-duplicating rows;
- adding issuance tracking;
- removing legacy tables.

Correct workflow:

```text
SQLAlchemy model change
        ↓
Alembic migration
        ↓
Review migration
        ↓
Database backup
        ↓
alembic upgrade head
        ↓
Application code uses new schema
```

---

# Git & Deployment Workflow

Git should distribute **source code**, not operational data.

## Commit

```powershell
git status
git add .
git commit -m "Describe the change"
git push
```

## Update Another Computer

First installation:

```powershell
git clone <repository-url>
```

Later updates:

```powershell
git pull
```

Then, when necessary:

```powershell
cd backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m alembic upgrade head

cd ..\frontend
npm install
```

## Never Commit

At minimum, keep the following out of Git:

```gitignore
.env
venv/
node_modules/
__pycache__/
*.pyc

backend/uploads/
uploads/

backend/app/documents/
generated/
temp/

*.zip
```

Also never commit:

- CNIC PDFs;
- CVs;
- university IDs;
- profile photographs;
- staff signatures;
- production database backups;
- SMTP passwords;
- JWT secrets;
- generated signed official documents.

---

# Security Considerations

This application handles sensitive personnel/intern data.

## Existing Security Controls

The design includes:

- hashed administrator passwords;
- JWT administrator authentication;
- authenticated sensitive endpoints;
- password reset tokens;
- masked recovery-email responses;
- upload type/size validation;
- server-side staff/department validation;
- non-public signature workflow;
- explicit signature authorization;
- server-side bulk eligibility checks;
- duplicate Security Letter protection;
- controlled SQL schema migrations.

## Production Hardening

Before deployment as a multi-user production service:

1. Require backend authentication on **every administrative/read endpoint** that exposes intern data.
2. Serve the system over HTTPS.
3. Restrict SQL Server to the application/server network.
4. Move private uploads to centralized protected storage.
5. Run FastAPI under a dedicated service account with only required permissions.
6. Restrict direct access to signature and CNIC directories.
7. Add structured audit logs for:
   - login attempts;
   - intern updates;
   - file downloads;
   - signature uploads;
   - signed document generation;
   - Security Letter issuance.
8. Add scheduled SQL Server and file-storage backups.
9. Define retention rules for expired intern records and uploaded identity documents.
10. Do not expose debug tracebacks or development servers to untrusted networks.

---

# Production Architecture Recommendation

For multiple PIAC administrators, do **not** run a separate independent FastAPI/data folder on every laptop.

Recommended architecture:

```mermaid
flowchart TB
    A1[Admin PC]
    A2[Admin Laptop]
    A3[Other Authorized Admin]

    A1 --> WEB
    A2 --> WEB
    A3 --> WEB

    WEB[Central PIAC Intern Web Application]
    --> API[Central FastAPI Service]

    API --> DB[(Central SQL Server)]
    API --> STORAGE[(Protected Shared Storage)]
    API --> SMTP[SMTP]

    STORAGE --> PHOTOS[Profile Photos]
    STORAGE --> CNICS[CNIC PDFs]
    STORAGE --> IDS[University IDs]
    STORAGE --> CVS[CVs]
    STORAGE --> SIGS[Staff Signatures]
```

The central backend should be the only component that needs filesystem permission to sensitive storage.

Administrators interact through HTTPS and do not browse the raw CNIC/signature folders.

A database file reference should ideally be portable, for example:

```text
interns/123/cnic.pdf
```

rather than:

```text
C:\Users\SomeComputer\project\backend\uploads\cnic\...
```

The backend's configured storage root then resolves the actual file.

---

# Testing Checklist

A production release should verify at least the following.

## Authentication

- valid admin login;
- invalid password rejection;
- recovery-email setup;
- forgot-password email;
- reset-token expiry/validation;
- protected endpoints reject missing/expired tokens.

## Interns

- add intern;
- generated PIAC unique ID is unique;
- custom university/discipline/skill persists;
- update intern;
- department reassignment;
- Manager/Supervisor/Mentor validation;
- default Supervisor behavior;
- all supported uploads.

## Dashboard

- search by expected identifying values;
- filters;
- sorting;
- pagination;
- empty-state handling;
- large record counts.

## Departments

- create department;
- open department;
- add/edit staff;
- deactivate staff;
- upload/replace/remove signature;
- set/change default Supervisor.

## Offer Letter

- individual unsigned;
- individual signed;
- missing-signature rejection;
- bulk ZIP;
- multi-department signatory selection;
- PIAC unique ID in filenames.

## Certificate

- individual unsigned;
- individual signed;
- project and skills rendering;
- bulk ZIP;
- correct signatory.

## ID Card

- missing photo rejection;
- QR generation;
- photo fit;
- PDF output;
- bulk ZIP.

## Security Letter

- select one department;
- maximum 15 interns;
- incomplete assignment rejection;
- missing CNIC rejection;
- already-issued intern rejection;
- unsigned package;
- signed package;
- DOCX output;
- CNIC compiled PDF;
- ZIP output;
- issuance flag set only after success;
- selected interns cannot be reused afterward.

---

# Maintenance Notes

## Adding a New Intern Field

The change may require updates across:

```text
SQLAlchemy model
→ Alembic migration
→ Pydantic schemas
→ CRUD/query logic
→ API response
→ React form
→ details page
→ document templates if relevant
```

Do not modify only the frontend and assume the value is persisted.

## Adding a New Document Type

Prefer the existing document architecture:

```text
Document Page
→ DocumentWorkspace / authorization UI
→ FastAPI router
→ signatory resolution
→ document service
→ template
→ generated file
```

If the document uses a signature, keep signatory selection independent from Manager/Supervisor/Mentor assignment.

## Adding a Database Table

Always:

1. create/update SQLAlchemy models;
2. add relationships;
3. write an Alembic migration;
4. test upgrade against a backup;
5. verify `alembic current`;
6. only then depend on the table in production code.

---

# Design Principles

The implementation follows several architectural principles:

### Single Source of Truth

SQL Server owns authoritative intern/staff state.

### Separation of Concerns

React handles presentation.

FastAPI handles APIs and workflow orchestration.

Services handle domain/document operations.

SQLAlchemy handles persistence.

Alembic handles schema history.

### Reuse Instead of Duplication

Staff members exist once and can be assigned to multiple functional roles.

### Server-Side Validation

Critical rules are checked by the backend even when the frontend already prevents invalid actions.

### Safer Signature Handling

Signed document generation requires explicit authorization every time.

### Scalable Querying

Dashboard filters and pagination happen at the database level.

### Controlled Schema Evolution

Database migrations are explicit and reproducible.

### Business Identifiers

Official document filenames prefer PIAC intern unique IDs instead of internal database primary keys.

---

# Ownership Notice

```text
PIAC INTERN MANAGEMENT SYSTEM

Created by: Fizzah Masroor
Role: Sole Creator, Designer, Architect, Developer, and Source-Code Owner
Purpose: Developed for Pakistan International Airlines (PIA / PIAC)

Copyright © 2026 Fizzah Masroor.
All rights reserved.
```

The original software design, source code, application architecture, database-specific implementation, user-interface implementation, workflow design, and project-specific business logic in this repository are identified as the work of **Fizzah Masroor**.

No transfer of ownership, permission to redistribute, or open-source license is implied by access to this repository.

PIA / PIAC names, logos, trademarks, and corporate brand assets remain the intellectual property of their respective owner(s).

---

## Author

**Fizzah Masroor**

Creator and developer of the **PIAC Intern Management System**.

Developed for **Pakistan International Airlines (PIA / PIAC)**.
