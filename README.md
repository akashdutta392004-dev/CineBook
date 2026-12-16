# 🎬 CineBook — Movie Ticket Booking Platform

A full-stack movie ticket booking application built with **Java, Spring Boot, React, TypeScript, MySQL, and Redis**.

CineBook allows customers to explore movies, browse showtimes, select seats, and manage their bookings. It also provides an administrative dashboard for managing movies, theatres, screens, shows, and bookings.

The project focuses on backend engineering concepts such as REST API design, JWT authentication, role-based authorization, database transactions, concurrent seat booking, and Redis-based temporary seat locking.

---

## ✨ Features

### 👤 Customer
- User registration and login.
- JWT-based authentication.
- Browse available movies.
- View movie details and showtimes.
- Date-wise show selection.
- Interactive seat selection.
- Temporary seat locking.
- Book multiple seats in a single transaction.
- View booking history.
- Cancel confirmed bookings.

### 🛠️ Admin Dashboard
- Dashboard with booking statistics.
- Movie management (CRUD).
- Theatre management.
- Screen management.
- Show management.
- Booking management and filtering.
- Role-based access control.

### ⚡ Backend Engineering
- RESTful API architecture.
- Spring Security with JWT authentication.
- BCrypt password hashing.
- Role-based authorization (CUSTOMER / ADMIN).
- Spring Data JPA and Hibernate.
- MySQL relational database.
- Redis-based temporary seat locking with TTL.
- Lua script for ownership-safe lock release.
- Pessimistic database locking to prevent conflicting bookings.
- Request validation and exception handling.
- Unit tests for booking service logic.

---

## 🧰 Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Backend | Java 25, Spring Boot |
| Security | Spring Security, JWT, BCrypt |
| Database | MySQL 8 |
| ORM | Spring Data JPA, Hibernate |
| Caching & Locking | Redis |
| Build Tool | Maven |
| Containerization | Docker, Docker Compose |
| Testing | JUnit, Mockito, H2 |

---

## 🏗️ Architecture

'
                 ┌─────────────────────┐
                 │    React Frontend   │
                 │   TypeScript + Vite │
                 └──────────┬──────────┘
                            │
                         REST API
                            │
                 ┌──────────▼──────────┐
                 │   Spring Boot API   │
                 │                     │
                 │  Spring Security   │
                 │  JWT Authentication│
                 │  Business Services │
                 │  Booking Logic     │
                 └──────┬────────┬─────┘
                        │        │
              ┌─────────▼──┐  ┌──▼─────────┐
              │   MySQL    │  │   Redis    │
              │            │  │            │
              │ Persistent │  │ Temporary  │
              │ Data       │  │ Seat Locks │
              └────────────┘  └────────────┘
`

---

## 🔒 Seat Booking & Concurrency Handling

Preventing two customers from booking the same seat is one of the core engineering challenges addressed in CineBook.

The application uses multiple layers of protection:

1. **Redis temporary locking:** Selected seats are temporarily locked for 5 minutes to reduce conflicts during the booking process.
2. **Ownership validation:** Redis Lua scripting ensures that a lock can only be released by its owner.
3. **Pessimistic database locking:** JPA `PESSIMISTIC_WRITE` locks the relevant show-seat records during booking.
4. **Transactional booking:** Booking creation and seat-status updates are handled within a database transaction.
5. **Validation:** Duplicate seat IDs are rejected, and a booking is limited to a maximum of 10 seats.

This combination helps prevent conflicting bookings and maintains seat availability consistency.

---

## 🐳 Docker Setup

CineBook uses Docker Compose to run the frontend, backend, MySQL, and Redis services.

### Prerequisites
- Docker Desktop
- Git

### 1. Clone the repository

```bash
git clone https://github.com/akashdutta392004-dev/CineBook.git
cd CineBook
```

### 2. Configure Environment Variables

Create a `.env` file in the project root using `.env.example` as a template.

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

**Linux / macOS:**
```bash
cp .env.example .env
```

Update the placeholder values with your own database credentials and a strong JWT secret.

**Security:** Never commit your actual `.env` file. It is excluded through `.gitignore`.

### 3. Start the application

```bash
docker compose up --build -d
```

### 4. Check running services

```bash
docker compose ps
```

### 5. Access the application

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8080 |
| MySQL | localhost:3307 |
| Redis | localhost:6380 |

To stop the application:

```bash
docker compose down
```

This preserves the named MySQL data volume.

---

## 🧪 Running Backend Tests

Run the backend test suite using Maven:

```bash
./mvnw test
```

On Windows PowerShell:

```powershell
.\mvnw.cmd test
```

The tests use an H2 in-memory database configuration, keeping the test environment separate from the development MySQL database.

---

## 📂 Project Structure

```text
CineBook/
│
├── frontend/
│   ├── src/
│   │   ├── api.ts
│   │   ├── components/
│   │   ├── pages/
│   │   ├── styles/
│   │   └── main.tsx
│   ├── Dockerfile
│   └── package.json
│
├── src/
│   ├── main/
│   │   ├── java/com/akash/cinebook/
│   │   │   ├── config/
│   │   │   ├── controller/
│   │   │   ├── dto/
│   │   │   ├── entity/
│   │   │   ├── exception/
│   │   │   ├── repository/
│   │   │   ├── security/
│   │   │   └── service/
│   │   └── resources/
│   │
│   └── test/
│
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── .gitignore
└── pom.xml
```

---

## 🎯 Key Learning Outcomes

Through this project, I explored and implemented:

- Designing REST APIs using Spring Boot.
- Implementing stateless authentication with JWT.
- Securing endpoints using role-based authorization.
- Designing relational entities and relationships with JPA.
- Managing database transactions.
- Handling concurrent seat-booking requests.
- Implementing Redis-based distributed locking concepts.
- Integrating React with a Spring Boot backend.
- Containerizing a multi-service application using Docker Compose.
- Writing unit tests for backend business logic.

---

## 🚀 Future Improvements

- Production deployment and cloud hosting.
- Payment gateway integration.
- Email booking confirmations.
- Automated booking expiry and seat-lock cleanup.
- CI/CD pipeline.
- Enhanced monitoring and logging.

---

## 👨‍💻 Author

**Akash Dutta**

BCA Student | Java Full-Stack Developer

- GitHub: [@akashdutta392004-dev](https://github.com/akashdutta392004-dev)

---

*Built as a full-stack learning and portfolio project to explore real-world movie ticket booking workflows and backend engineering concepts.*
