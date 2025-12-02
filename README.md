# MySQL Admin Login + ZIP Upload (Node.js)

## What you get
- Admin login using MySQL (email + bcrypt password)
- JWT authentication (7 days)
- Protected endpoint to upload `.zip` files (multer)
- Ready-to-run Node.js project

## Setup

1. Copy `.env.example` to `.env` and update database credentials and JWT_SECRET.

2. Install dependencies:
```bash
npm install
```

3. Create database and table. Use the SQL in `sql/create_admins.sql` to create the `admins` table and insert a sample admin (password: `admin123`).

4. Start server:
```bash
npm start
```

## Endpoints

### POST /admin/login
Body (JSON):
```json
{ "email": "admin@example.com", "password": "admin123" }
```

Response includes `token` (JWT).

### POST /admin/upload-zip
Headers:
```
Authorization: Bearer <token>
```
Form-Data:
```
zipfile: <your .zip file>
```

## Notes
- Uploaded files are stored in `uploads/` directory.
- Change JWT secret in `.env` to a strong random string before production.
- Adjust DB credentials and port as needed.
