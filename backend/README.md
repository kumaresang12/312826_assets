# Backend

## Install and run backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

The backend runs on `http://localhost:8000`.

## Install and run frontend

```bash
cd frontend
npm install
npm run dev
```

For a production frontend build:

```bash
cd frontend
npm install
npm run build
```

## Demo credentials

- Admin: `admin@demo.school` / `Admin123`
- Teacher: `teacher@demo.school` / `Teacher123`
- Student: `student@demo.school` / `Student123`
- Parent: `parent@demo.school` / `Parent123`
