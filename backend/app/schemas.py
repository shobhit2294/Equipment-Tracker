from datetime import datetime
from enum import Enum
from pydantic import BaseModel, ConfigDict, Field

class Status(str, Enum):
    available = "available"
    in_use = "in_use"
    maintenance = "maintenance"
    retired = "retired"

class EquipmentIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, use_enum_values=True)
    name: str = Field(min_length=1, max_length=100)
    type: str = Field(min_length=1, max_length=50)
    status: Status

class EquipmentOut(EquipmentIn):
    model_config = ConfigDict(from_attributes=True)
    id: int
    updated_at: datetime

class Login(BaseModel):
    username: str = Field(min_length=1, max_length=32)
    password: str = Field(min_length=1, max_length=128)


class Register(BaseModel):
    username: str = Field(min_length=3, max_length=32, pattern=r"^[A-Za-z0-9_.-]+$")
    password: str = Field(min_length=8, max_length=128)
