# JobHub – Full-Stack Job Portal

A full-stack job portal that connects job seekers with employers through a centralized platform for discovering opportunities, publishing job listings, managing applications, and maintaining professional profiles.

**Live Demo:** https://job-hub-custom-backend.vercel.app

**Backend API:** https://jobhub-custom-backend.onrender.com

---

## Overview

JobHub is a full-stack web application designed to simplify the job search and recruitment process. It provides separate experiences for job seekers and employers, with role-based access and dedicated dashboards.

Job seekers can explore opportunities, manage their profiles, and track applications, while employers can publish job openings, review applications, and manage recruitment activities.

The application uses a custom REST API backend, PostgreSQL database, and secure authentication mechanisms.

## Features

### Authentication and Security
- User registration and login.
- Separate Job Seeker and Employer roles.
- JWT-based authentication and protected routes.
- Google Sign-In integration.
- Email OTP verification during registration.
- Forgot-password and password-reset functionality using email OTP.
- Password hashing and role-based authorization.

### Job Seeker
- Personalized job seeker dashboard.
- Browse and explore available job listings.
- Save jobs for later.
- Apply for available jobs.
- Track application statuses.
- Create and update professional profiles.
- Add skills, education, experience, projects, and certifications.
- Add resume, LinkedIn, GitHub, and portfolio links.
- Public professional profiles for employer discovery.

### Employer
- Dedicated employer dashboard.
- Create and publish job listings.
- Manage job postings.
- View applications received for job openings.
- Review applicant profiles.
- Update application statuses.
- Manage company information and professional details.

### Additional Capabilities
- RESTful API architecture.
- PostgreSQL database integration.
- Prisma ORM for database management.
- Email notifications for important account and application activities.
- Responsive user interface.
- Protected backend endpoints and input validation.

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL (Neon) |
| ORM | Prisma |
| Authentication | JWT, bcrypt, Google OAuth |
| Email Services | Gmail API, OAuth 2.0 |
| API Communication | REST APIs |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Version Control | Git, GitHub |

## Architecture

```text
                 JobHub
                    |
          React + Vite Frontend
                    |
                REST APIs
                    |
           Express.js Backend
                    |
       -------------------------
       |           |           |
   PostgreSQL   JWT Auth    Gmail API
     Neon       & Roles     Email OTP
       |
    Prisma ORM
```

## Project Structure

```text
JobHub/
│
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── config.js
│   └── ...
│
├── custombackend/
│   └── server/
│       ├── lib/
│       ├── middleware/
│       ├── routes/
│       ├── prisma/
│       ├── server.js
│       ├── package.json
│       └── .env
│
├── package.json
├── vite.config.js
└── README.md
```

## Getting Started

Follow these steps to run JobHub locally.

### 1. Clone the Repository

```bash
git clone https://github.com/KamireddyManaswi/JobHub-Custom-Backend.git
cd JobHub-Custom-Backend
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Frontend Environment

Create a `.env` file in the project root and configure the required frontend environment variables.

Example:

```env
VITE_API_URL=http://localhost:5000
```

Add the Google OAuth client ID variable required by your frontend Google Sign-In configuration.

### 4. Install Backend Dependencies

```bash
cd custombackend/server
npm install
```

### 5. Configure Backend Environment

Create a `.env` file inside `custombackend/server/`.

Configure the following variables:

```env
PORT=5000
CLIENT_URL=http://localhost:5173

DATABASE_URL=your_database_connection_url
DIRECT_URL=your_direct_database_connection_url

JWT_SECRET=your_jwt_secret

GOOGLE_CLIENT=your_google_signin_client_id

GMAIL_CLIENT_ID=your_gmail_api_client_id
GMAIL_CLIENT_SECRET=your_gmail_api_client_secret
GMAIL_REFRESH_TOKEN=your_gmail_api_refresh_token
GMAIL_USER=your_gmail_address
```

Replace the placeholder values with your own configuration.

**Important:** Never commit `.env` files, passwords, OAuth secrets, refresh tokens, or database credentials to GitHub.

### 6. Set Up the Database

Configure your PostgreSQL database and connection URLs.

Generate the Prisma Client:

```bash
npx prisma generate
```

Apply the existing migrations:

```bash
npx prisma migrate deploy
```

### 7. Start the Backend

From `custombackend/server/`:

```bash
npm run dev
```

Backend runs at:

```text
http://localhost:5000
```

### 8. Start the Frontend

Open another terminal in the project root:

```bash
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

Open the frontend URL in your browser to access JobHub.

## API Overview

The backend provides REST API endpoints for the following modules:

| Route | Purpose |
|---|---|
| `/api/auth` | Registration, login, OTP verification, and authentication |
| `/api/jobs` | Job listing operations |
| `/api/applications` | Application management |
| `/api/job-applications` | Job application workflows |
| `/api/profile` | User profile management |
| `/api/notifications` | Notification management |
| `/api/health` | Backend and database health check |

## Deployment

JobHub uses separate deployment environments for its frontend and backend.

- **Frontend:** Deployed on Vercel.
- **Backend:** Deployed on Render.
- **Database:** Hosted on Neon PostgreSQL.

Environment variables and OAuth configurations must be set separately in the respective deployment platforms.

## Security Considerations

- Passwords are hashed before storage.
- JWT tokens protect authenticated routes.
- Role-based middleware restricts unauthorized access.
- Sensitive configuration is maintained through environment variables.
- Email verification uses OTP-based authentication.
- Database operations are managed through Prisma ORM.

## Future Improvements

- Advanced job search and filtering.
- Resume parsing and AI-powered job recommendations.
- Application analytics and employer insights.
- Real-time communication between candidates and employers.
- Enhanced profile discovery and matching.

## Author

**Manaswi Kamireddy**

- GitHub: https://github.com/KamireddyManaswi
- LinkedIn: https://linkedin.com/in/manaswi-kamireddy-449730362

---

*JobHub – Connecting Talent with Opportunity.*