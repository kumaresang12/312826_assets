# User Registration & Profile Management API

A FastAPI-based API for user registration, address management, and guardian profiles with email verification functionality.

## Features

- **User Registration**: Register users with email verification
- **Address Management**: Add and manage user addresses
- **Guardian Profiles**: Register guardians with dependent management
- **Email Verification**: JWT-based email verification system
- **User Management**: List and filter users with pagination
- **In-Memory Storage**: Uses in-memory dict for data persistence during runtime

## Quick Start

### Using Python

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Application**
   ```bash
   python app.py
   ```

3. **Access the API**
   - API: http://localhost:8000
   - Interactive Docs: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc

### Using Docker

1. **Build the Image**
   ```bash
   docker build -t user-registration-api .
   ```

2. **Run the Container**
   ```bash
   docker run -p 8000:8000 user-registration-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### User Authentication
- `POST /api/v1/auth/register` - Register a new user
- `POST /api/v1/auth/verify-email` - Verify user email with JWT token
- `POST /api/v1/auth/check-email` - Check email availability
- `POST /api/v1/auth/password-reset-request` - Request password reset

### User Management
- `GET /api/v1/users` - Get users with filtering and pagination
- `POST /api/v1/users/{user_id}/address` - Add address for user
- `GET /api/v1/users/{user_id}/addresses` - Get user addresses

### Guardian Management
- `POST /api/v1/guardians/register` - Register guardian with initial dependent
- `POST /api/v1/guardians/{guardian_id}/dependents` - Add dependent to guardian
- `GET /api/v1/guardians/{guardian_id}/dashboard` - Get guardian dashboard

## Sample Data

The application includes sample data that is automatically seeded on startup:

- **Users**: Alice Johnson, Bob Smith, Carol Davis (verified)
- **Guardian**: David Wilson with dependents Emma (10) and Liam (8)
- **Address**: Sample address for Carol Davis

## Business Rules

- **Age Restrictions**: Users must be 18+, dependents must be under 18
- **Email Uniqueness**: Emails must be unique across users and guardians
- **Password Requirements**: Minimum 8 characters
- **Token Expiry**: Email verification tokens expire after 24 hours
- **Duplicate Prevention**: Prevents duplicate dependents per guardian

## Data Models

### User
- ID, first/last name, email, date of birth
- Password hash, status (pending/verified/inactive)
- Created/updated timestamps

### Address
- Street address, city, state/province, postal code, country
- Address type (billing/shipping/both)
- Linked to user ID

### Guardian
- Similar to User but for guardians of dependents
- Can have multiple dependents

### Dependent
- First/last name, date of birth, relationship to guardian
- Age calculated dynamically
- Linked to guardian ID

## Environment Variables

Copy `.env.example` to `.env` and customize:

- `APP_BASE_PATH`: Base path for API (default: "")
- `JWT_SECRET`: Secret key for JWT tokens (change in production)
- `ALLOWED_ORIGINS`: CORS allowed origins (default: "*")

## Development

The application uses:
- **FastAPI**: Modern, fast web framework
- **Pydantic**: Data validation using Python type annotations
- **In-Memory Storage**: Dict-based storage (data lost on restart)
- **JWT**: JSON Web Tokens for email verification
- **CORS**: Configured for cross-origin requests

## Production Notes

- Change `JWT_SECRET` from the default value
- Consider implementing proper database persistence
- Add rate limiting for registration and email checking
- Implement proper email service integration
- Add logging and monitoring
- Configure HTTPS in production

## License

MIT License