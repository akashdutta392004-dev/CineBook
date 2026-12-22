# 🎬 CineBook — Movie Ticket Booking Platform

A full-stack movie ticket booking application built with **Java 25, Spring Boot, React, TypeScript, MySQL, and Redis**.

CineBook allows customers to explore movies, browse showtimes, select seats, book tickets, and manage their bookings. It also provides an administrative dashboard for managing movies, theatres, screens, shows, and bookings.

The application is deployed using **AWS EC2 and Vercel**, with Docker Compose managing the backend infrastructure.

**Live Demo:** https://cinebook-portfolio.vercel.app  
**Backend Health:** http://16.4.79.218/api/v1/health  
**GitHub Repository:** https://github.com/akashdutta392004-dev/CineBook

---

## ✨ Features

### 👤 Customer

- User registration and login.
- Email OTP verification during registration.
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
- Email OTP verification using Gmail SMTP.
- BCrypt password hashing.
- Role-based authorization (CUSTOMER / ADMIN).
- Spring Data JPA and Hibernate.
- MySQL relational database.
- Redis-based temporary seat locking with TTL.
- Lua script for ownership-safe lock release.
- Pessimistic database locking to prevent conflicting bookings.
- Transactional booking operations.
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
| Email Verification | JavaMailSender, Gmail SMTP, OTP |
| Database | MySQL 8 |
| ORM | Spring Data JPA, Hibernate |
| Caching & Locking | Redis |
| Build Tool | Maven |
| Containerization | Docker, Docker Compose |
| Testing | JUnit, Mockito, H2 |
| Cloud Deployment | AWS EC2, Vercel |

---

## 🏗️ Application Architecture

CineBook follows a layered backend architecture. The React frontend communicates with Spring Boot through REST APIs. Spring Security handles authentication and authorization, while business services coordinate booking operations and database interactions.

```mermaid
flowchart TD
    A["React Frontend<br/>TypeScript + Vite"]
    A -->|"REST API Requests"| B

    subgraph Backend["Spring Boot Backend"]
        B["Spring Boot API"]
        C["Spring Security"]
        D["JWT Authentication"]
        E["Business Services"]
        F["Booking Logic"]

        B --> C
        B --> D
        B --> E
        E --> F
    end

    E --> G[("MySQL Database<br/>Persistent Data")]
    F --> H[("Redis<br/>Temporary Seat Locks")]
```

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

## 📧 Email OTP Verification

CineBook implements email verification during customer registration.

- Generates a six-digit OTP using Java's `SecureRandom`.
- Sends the OTP through Gmail SMTP.
- Stores a hashed OTP in Redis with a 5-minute expiration.
- Implements a 60-second resend cooldown.
- Limits incorrect verification attempts.
- Activates the customer account after successful verification.

Existing accounts are preserved as verified to maintain compatibility.

---

## ☁️ Deployment Architecture

CineBook is deployed using a combination of AWS and Vercel.

- **Frontend:** Hosted on Vercel.
- **Backend:** Spring Boot application running on AWS EC2.
- **Database:** MySQL running in Docker on EC2.
- **Caching and locking:** Redis running in Docker on EC2.
- **Container orchestration:** Docker Compose.

```mermaid
flowchart TD
    U["Users"] --> V["React Frontend<br/>Vercel"]
    V -->|"HTTP REST API"| E

    subgraph AWS["AWS EC2 - Ubuntu"]
        E["Spring Boot Backend"]
        E --> M[("MySQL 8")]
        E --> R[("Redis")]
    end

    E --> S["Gmail SMTP<br/>Email OTP"]
```

### Live Application

| Component | URL / Platform |
|---|---|
| Frontend | https://cinebook-portfolio.vercel.app |
| Backend Health Check | http://16.4.79.218/api/v1/health |
| Frontend Hosting | Vercel |
| Backend Hosting | AWS EC2 |
| Database | MySQL on EC2 |
| Redis | Redis on EC2 |

---

## 🐳 Local Docker Setup

CineBook can also be run locally using Docker Compose.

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

Update the placeholder values with your own database credentials, JWT secret, and required SMTP configuration.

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

Run the backend test suite using Maven.

**Linux / macOS:**

```bash
./mvnw test
```

**Windows PowerShell:**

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
- Email OTP verification and account activation.
- Securing endpoints using role-based authorization.
- Designing relational entities and relationships with JPA.
- Managing database transactions.
- Handling concurrent seat-booking requests.
- Implementing Redis-based distributed locking concepts.
- Integrating React with a Spring Boot backend.
- Containerizing a multi-service application using Docker Compose.
- Deploying a full-stack application using AWS EC2 and Vercel.
- Writing unit tests for backend business logic.

---

## 🚀 Future Improvements

- Payment gateway integration.
- Booking confirmation email notifications.
- HTTPS and custom domain configuration.
- Automated CI/CD pipeline.
- Enhanced monitoring and logging.
- Additional API rate limiting and security hardening.

---

## 👨‍💻 Author

**Akash Dutta**

BCA Student | Java Full-Stack Developer

- GitHub: [@akashdutta392004-dev](https://github.com/akashdutta392004-dev)
- Project Repository: [CineBook](https://github.com/akashdutta392004-dev/CineBook)
- Live Application: [CineBook](https://cinebook-portfolio.vercel.app)

---

*Built as a full-stack learning and portfolio project to explore real-world movie ticket booking workflows, backend engineering concepts, concurrency handling, and cloud deployment.*
