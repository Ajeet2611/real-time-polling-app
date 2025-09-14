Real-Time Polling Application API

This is a backend service designed for a real-time polling application. It manages users, polls, and votes, and broadcasts live updates via WebSockets.

Key Features

RESTful API: Provides CRUD (Create, Read, Update, Delete) operations for users, polls, and votes.

Real-Time Updates: Uses WebSockets to instantly broadcast new votes to all connected clients.

Database Schema: A clear and well-structured database design using PostgreSQL and the Prisma ORM.

Security: Uses hashing to securely store passwords in the database.

Technology Stack

Backend Framework: Node.js & Express

This provides a strong foundation for building RESTful API endpoints.

Database: PostgreSQL

A powerful and reliable relational database that stores all the application's data.

ORM: Prisma

A modern and secure way to connect to, query, and manage the database schema.

Real-Time Communication: WebSockets

Used to establish a persistent connection between the server and the client, enabling live data updates.

API Endpoints

These API endpoints connect the client-side application to the backend.

Method

Endpoint

Description

POST

/users

Creates a new user.

GET

/users/:id

Retrieves user information by ID.

POST

/polls

Creates a new poll.

GET

/polls/:id

Retrieves a specific poll by its ID.

POST

/votes

Submits a vote for a poll option.

How to Run the Project

Follow these steps to run the project on your local machine:

Download the Project:
First, clone the project from GitHub or download it as a zip file.
git clone <repository-url>

Set Up the Files:
Navigate to your project folder and create a .env file with your PostgreSQL database connection URL.
DATABASE_URL="postgresql://user:password@localhost:5432/db_name?schema=public"

Install Dependencies:
In the terminal within your project directory, install all required Node.js packages.
npm install

Run Database Migrations:
Apply the database schema using Prisma.
npx prisma migrate dev

Start the Server:
Now, run this command to start the server.
npm start

The server will be running on port 3000, and the client application can connect to it via the API endpoints.