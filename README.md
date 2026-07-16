# EHR Clinical Charting API

Electronic Health Records and Clinical Charting platform for hospital workflows.

## Features

- **Patient Management**: Register, update, and search patients with comprehensive demographics
- **Clinical Observations**: Record vital signs, assessments, and intake/output data
- **Medication Orders**: Create, manage, and track medication prescriptions with status updates
- **Advanced Filtering**: Search and filter by multiple criteria with pagination support
- **Real-time Data**: In-memory storage for fast development and testing

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with search and filtering
- `POST /api/v1/patients` - Register new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient information

### Observations
- `GET /api/v1/observations` - List clinical observations
- `POST /api/v1/observations` - Record new observation
- `GET /api/v1/observations/{id}` - Get observation details
- `PUT /api/v1/observations/{id}` - Update observation
- `DELETE /api/v1/observations/{id}` - Delete observation

### Medication Orders
- `GET /api/v1/medication-orders` - List medication orders
- `POST /api/v1/medication-orders` - Create new medication order
- `GET /api/v1/medication-orders/{id}` - Get order details
- `PUT /api/v1/medication-orders/{id}` - Update medication order
- `PATCH /api/v1/medication-orders/{id}/status` - Update order status

## Quick Start

### Local Development

1. **Install dependencies**:
```bash
pip install -r requirements.txt
```

2. **Run the server**:
```bash
python app.py
```

3. **Access the API**:
- API: http://localhost:8000/api/v1/
- Interactive docs: http://localhost:8000/docs
- Health check: http://localhost:8000/api/v1/health

### Docker Deployment

1. **Build the image**:
```bash
docker build -t ehr-clinical-charting .
```

2. **Run the container**:
```bash
docker run -p 8000:8000 ehr-clinical-charting
```

### Environment Variables

Create a `.env` file (see `.env.example`):
- `APP_BASE_PATH`: Set to serve from subdirectory (optional)

## Data Model

### Patient
- Auto-generated MRN (Medical Record Number)
- Demographics and contact information
- Insurance and emergency contact details
- Admission status and department assignment

### Observation
- Links to patient via foreign key
- Categorized by type (vital signs, assessment, intake/output)
- LOINC code support for standardized observations
- Clinician attribution and timestamps

### Medication Order
- Auto-generated order number
- Complete prescription details (medication, dosage, frequency)
- Route of administration and special instructions
- Status tracking (draft, active, completed, discontinued)

## Business Rules

- **Patient MRN**: Auto-generated as `MRN-NNNNNN`, immutable once created
- **Email Uniqueness**: Patient emails must be unique when provided
- **Date Validation**: Birth dates cannot be in the future
- **Order Numbers**: Auto-generated as `ORD-NNNNNN`, immutable once created
- **Foreign Key Validation**: Observations and orders must reference existing patients
- **Search**: Case-insensitive partial matching on patient names and MRN
- **Timestamps**: Automatic creation and update tracking

## Sample Data

The application comes pre-populated with sample patients, observations, and medication orders for testing and demonstration purposes.

## Development Notes

- Uses FastAPI with Pydantic v2 for request/response validation
- In-memory storage with automatic data seeding
- Comprehensive error handling with proper HTTP status codes
- CORS enabled for frontend integration
- Static file serving for SPA deployment