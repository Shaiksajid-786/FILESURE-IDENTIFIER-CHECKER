# FileSure – CIN & LLPIN Identifier Checker

A web-based application for validating Indian Corporate Identification Numbers (CIN) and Limited Liability Partnership Identification Numbers (LLPIN).

FileSure checks identifier formats, identifies the identifier type, and provides validation results with understandable error messages.

## Live Application

**[Open FileSure](https://filesure-identifier-checker.onrender.com)**

## Features

- Validate multiple CIN and LLPIN identifiers.
- Accept identifiers through manual input.
- Upload TXT and CSV files.
- Identify valid and invalid identifiers.
- Decode supported CIN components, including company type, state and incorporation year.
- Display LLPIN series and serial information.
- Filter and search validation results.
- Export results in CSV and JSON formats.
- Responsive interface for desktop and mobile devices.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Django |
| API | Django REST Framework |
| Database | PostgreSQL |
| Deployment | Render |

## System Architecture

```text
                 User
                   |
                   v
          FileSure Frontend
          HTML, CSS, JavaScript
                   |
                   v
             REST API
          Django REST Framework
                   |
                   v
          Validation Engine
             Python
             /     \
            v       v
       CIN Decoder  LLPIN Decoder
            \       /
             v     v
         Validation Results
                   |
                   v
             PostgreSQL
                   |
                   v
          Results displayed
             to the user
```

## Validation Process

1. The user enters or uploads CIN and LLPIN identifiers.
2. The frontend sends the identifiers to the backend API.
3. The backend identifies the identifier type.
4. The validation engine checks the identifier format.
5. CIN and LLPIN decoding logic processes supported components.
6. Validation results and error messages are returned.
7. The frontend displays the results.

## API Endpoint

**POST**

```text
/api/validate/
```

The API accepts a list of identifiers and returns their validation results.

## Important Note

FileSure performs structural format validation and decoding. It does not retrieve live MCA master data or independently verify current company registration status.

## Project Structure

```text
FILESURE-IDENTIFIER-CHECKER/
│
├── Backend/
│   ├── config/
│   ├── apps/
│   │   └── identifiers/
│   ├── manage.py
│   └── requirements.txt
│
├── Frontend/
│   ├── index.html
│   ├── css/
│   └── js/
│
├── filesure_test_dataset.csv
├── filesure_test_dataset.xlsx
├── filesure_100_record_comparison.csv
├── .gitignore
└── README.md
```

## Run Locally

### Backend

```bash
cd Backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Configure the required environment variables and database settings before starting the backend.

### Frontend

Open `Frontend/index.html` using a local web server and configure the API base URL in `Frontend/js/config.js` to point to your running backend.

## Deployment

- Frontend: Render Static Site
- Backend: Render Web Service
- Database: PostgreSQL on Render

## Repository

**[FileSure – GitHub Repository](https://github.com/Shaiksajid-786/FILESURE-IDENTIFIER-CHECKER)**

---

**FileSure – CIN & LLPIN Identifier Checker**
