# Technical Context — EnglishPath

## Công nghệ
| Thành phần | Công nghệ | Cổng mặc định |
|---|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router 7, Recharts | 5173 |
| Backend | Java 21, Spring Boot 3.2.x, Spring Data JPA, Maven, Flyway | 8080 |
| AI Service | Python 3.11, FastAPI, Uvicorn, Pydantic, uv | 8000 |
| Database | PostgreSQL 16 | 5432 |
| Messaging | Rocket.Chat 8.9 | 3001 |
| Storage | MinIO | Console 9001 |

## Chạy local
- Hệ thống: `docker compose up --build -d`
- Frontend: `cd frontend && npm install && npm run dev`
- Backend: `cd backend && mvn spring-boot:run`
- AI: `cd ai && uv venv`, cài requirements rồi chạy Uvicorn theo `ai/README.md`.

## Kiểm tra
- Frontend lint: `npm run lint`
- Frontend build: `npm run build`
- Backend build: `mvn clean package`
- Swagger: `http://localhost:8080/swagger-ui/index.html`
- AI health: `http://localhost:8000/health`

## Cấu hình quan trọng
Frontend dùng `VITE_API_BASE_URL` trong `.env.local`.
AI dùng `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MONTHLY_BUDGET_USD`.
Không commit file `.env` hoặc secret.

## Ghi chú môi trường
Docker Compose hiện dùng PostgreSQL, MinIO, Rocket.Chat và AI; README ghi backend/frontend dev server chạy riêng. Cần kiểm tra file Compose trước khi thay đổi quy trình khởi động.
