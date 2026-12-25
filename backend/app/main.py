from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from . import auth, models, schemas
from .database import Base, SessionLocal, engine, get_db
from .realtime import hub

Base.metadata.create_all(engine)
app = FastAPI(title="Equipment Tracker")
protected = [Depends(auth.require_user)]


def create_default_user() -> None:
    with SessionLocal() as db:
        existing = db.scalar(select(models.User).where(models.User.username == auth.DEFAULT_USER))
        if existing is None:
            db.add(models.User(username=auth.DEFAULT_USER, password_hash=auth.hash_password(auth.DEFAULT_PASSWORD)))
            db.commit()


create_default_user()

def find(db: Session, item_id: int) -> models.Equipment:
    item = db.get(models.Equipment, item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    return item

async def save(db: Session, item: models.Equipment):
    db.add(item)
    db.commit()
    db.refresh(item)
    await hub.broadcast({"event": "changed", "id": item.id})
    return item

def session_for(user: models.User) -> dict[str, str]:
    return {"token": auth.create_token(user.username), "username": user.username}


@app.post("/api/register", status_code=201)
def register(body: schemas.Register, db: Session = Depends(get_db)):
    username = body.username.lower()
    user = models.User(username=username, password_hash=auth.hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "That username is already taken.")
    db.refresh(user)
    return session_for(user)


@app.post("/api/login")
def login(body: schemas.Login, db: Session = Depends(get_db)):
    user = db.scalar(select(models.User).where(models.User.username == body.username.lower()))
    if user is None or not auth.verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Wrong username or password.")
    return session_for(user)

@app.get("/api/equipment", response_model=list[schemas.EquipmentOut], dependencies=protected)
def list_items(db: Session = Depends(get_db)):
    return db.scalars(select(models.Equipment).order_by(models.Equipment.id.desc())).all()


@app.get("/api/me")
def current_user(username: str = Depends(auth.require_user)):
    return {"username": username}

@app.post("/api/equipment", response_model=schemas.EquipmentOut, status_code=201, dependencies=protected)
async def create_item(body: schemas.EquipmentIn, db: Session = Depends(get_db)):
    return await save(db, models.Equipment(**body.model_dump()))

@app.put("/api/equipment/{item_id}", response_model=schemas.EquipmentOut, dependencies=protected)
async def update_item(item_id: int, body: schemas.EquipmentIn, db: Session = Depends(get_db)):
    item = find(db, item_id)
    for key, value in body.model_dump().items():
        setattr(item, key, value)
    return await save(db, item)

@app.delete("/api/equipment/{item_id}", status_code=204, dependencies=protected)
async def delete_item(item_id: int, db: Session = Depends(get_db)):
    db.delete(find(db, item_id))
    db.commit()
    await hub.broadcast({"event": "changed", "id": item_id})

@app.websocket("/api/ws")
async def websocket(ws: WebSocket, token: str = ""):
    if not auth.valid(token):
        return await ws.close(code=1008)
    await ws.accept()
    hub.clients.add(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        hub.clients.discard(ws)
