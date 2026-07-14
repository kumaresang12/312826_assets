# SecureVote API

Secure voting system with voter registration, multi-factor authentication, and encrypted ballot submission.

## Features

- **Voter Registration & Verification**: Secure voter registration with government ID validation and multi-step verification
- **Election Management**: Create and manage elections with candidate information and scheduling
- **Encrypted Voting**: Cast encrypted ballots with receipt codes for verification
- **Audit Trail**: Complete audit logging of all system activities
- **Results Calculation**: Automated vote counting and results generation for completed elections

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Voter Management
- `GET /api/v1/voters` - List voters with filtering and pagination
- `POST /api/v1/voters` - Register new voter
- `GET /api/v1/voters/{id}` - Get voter details
- `PUT /api/v1/voters/{id}` - Update voter information
- `POST /api/v1/voters/{id}/verify` - Verify voter eligibility

### Election Management
- `GET /api/v1/elections` - List elections with filtering
- `POST /api/v1/elections` - Create new election
- `GET /api/v1/elections/{id}` - Get election details
- `PUT /api/v1/elections/{id}` - Update election
- `GET /api/v1/elections/{id}/results` - Get election results

### Ballot Casting
- `POST /api/v1/ballots` - Cast encrypted ballot

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs with filtering

## Installation & Setup

### Using Docker

1. **Build the container:**
   ```bash
   docker build -t secure-vote-api .
   ```

2. **Run the container:**
   ```bash
   docker run -p 8000:8000 secure-vote-api
   ```

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API docs**: `http://localhost:8000/docs`
- **ReDoc documentation**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## Security Features

- **PIN Encryption**: Voter PINs are hashed using bcrypt with cost factor 12
- **Ballot Encryption**: All votes are encrypted before submission
- **Receipt Verification**: Each ballot generates a cryptographic receipt code
- **Audit Trail**: Immutable audit logs for all system activities
- **Age Verification**: Automatic validation of voter eligibility (18+ years)
- **Duplicate Prevention**: Prevents multiple votes from same voter per election

## Data Model

### Voter
- Government ID (GEID) and PIN authentication
- Personal information and address
- Registration and verification dates
- Status tracking (pending/verified/active/suspended)

### Election
- Title, description, and date range
- Candidate information with party and biography
- Dynamic status based on current date
- Registered voter count tracking

### Ballot
- Encrypted vote data linked to election
- Anonymous voter reference via GEID
- Verification hash and receipt code
- Immutable timestamp record

### Audit Log
- Event type and entity tracking
- Timestamp and metadata capture
- IP address and user agent logging
- Immutable audit trail

## Sample Data

The system includes sample data for testing:
- 3 registered voters (Alice Johnson, Bob Smith, Carol Davis)
- 2 upcoming elections (Presidential and City Council)
- Complete audit trail of all activities

## Environment Configuration

Set environment variables in `.env` file:
```
APP_BASE_PATH=/secure-vote  # Optional base path for deployment
```

## Technology Stack

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **bcrypt**: Secure password hashing
- **UUID**: Unique identifier generation
- **In-memory storage**: No external database required

## Production Deployment

For production deployment:
1. Use environment variables for configuration
2. Implement proper authentication and authorization
3. Replace in-memory storage with persistent database
4. Enable HTTPS and security headers
5. Configure proper logging and monitoring