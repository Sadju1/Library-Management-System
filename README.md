# Library Management System

Library Management System built with a React frontend and Spring Boot backend.

## Project structure

- backend/ - Spring Boot REST API
- frontend/ - React application

## Frontend setup

1. Install Node.js.
2. Open a terminal in the frontend folder.
3. Run:

   npm install
   npm run dev

## Backend setup

1. Install the Java version required by the backend project.
2. Install and start PostgreSQL.
3. Create the database named clinicsystem_db.
4. Configure the database environment variables.
5. Open a terminal in the backend folder and run:

   .\mvnw.cmd spring-boot:run

## Database environment variables

Configure these before starting the backend:

- DB_URL (default: jdbc:postgresql://localhost:5432/clinicsystem_db)
- DB_USERNAME (default: postgres)
- DB_PASSWORD (your PostgreSQL password)

Never commit real passwords or private credentials to GitHub.

