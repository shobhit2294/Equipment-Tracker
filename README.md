# Equipment Tracker

A small full-stack equipment inventory app for the EyeROV take-home assignment. It tracks equipment name, type, and status; registered users can add, edit, delete, search, and filter records. Status and record changes sync to every open browser tab over WebSockets.

## Run with Docker

1. Copy `.env.example` to `.env`.
2. Start the app:

   ```powershell
   docker compose up --build -d
   ```

3. Open `http://localhost:8081` (or the port set by `FRONTEND_PORT` in `.env`).

The default local demo account is `admin` / `admin123`. You can also select **Create account** to register a new account; registration signs you in right away. Set a private `ADMIN_PASSWORD` and `JWT_SECRET` in `.env` before sharing the app.

Useful commands:

```powershell
docker compose logs -f backend frontend
docker compose down
```

The SQLite database lives in the named Docker volume `data`, so equipment and user accounts persist when containers are rebuilt or stopped.

## Features

- Equipment records with name, type, and one of four statuses: available, in use, maintenance, or retired.
- Create, edit, delete, and inline status changes.
- Search by name or type, filter by status, and click summary cards to filter quickly.
- Live WebSocket updates across open tabs, with automatic reconnect.
- Account registration and login. Passwords are stored as salted scrypt hashes; API and WebSocket access use expiring JWTs.
- Responsive layout for desktop and mobile.

## API overview

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/register` | Create an account and return a session token |
| `POST` | `/api/login` | Sign in and return a session token |
| `GET` | `/api/me` | Read the signed-in username |
| `GET` | `/api/equipment` | List equipment |
| `POST` | `/api/equipment` | Add an item |
| `PUT` | `/api/equipment/{id}` | Edit an item or change its status |
| `DELETE` | `/api/equipment/{id}` | Delete an item |
| WebSocket | `/api/ws?token={jwt}` | Receive live change notifications |

Protected HTTP routes accept `Authorization: Bearer <token>`. The frontend Nginx server proxies `/api` and WebSocket traffic to the backend service.

## Project layout

- `frontend/` - React and Vite UI, served by Nginx in Docker.
- `backend/` - FastAPI API, SQLAlchemy models, SQLite persistence, authentication, and WebSocket hub.
- `docker-compose.yml` - local app services and persistent database volume.
