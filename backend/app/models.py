from pydantic import BaseModel
from typing import Optional

class RouteRequest(BaseModel):
    origin: str
    destination: str
    cargo_type: str
    containers: int

class QuotationRequest(BaseModel):
    origin: str
    destination: str
    cargo_type: str
    containers: int


class UserSignUpRequest(BaseModel):
    firstName: str
    surname: str
    mobile: str
    email: str
    address: str
    password: str

class UserLoginRequest(BaseModel):
    identifier: str
    password: str
    role: Optional[str] = None

class ResetPasswordRequest(BaseModel):
    identifier: str
    newPassword: str

class ShipmentBookingRequest(BaseModel):
    userId: Optional[int] = None
    userName: Optional[str] = "Shipper"
    userEmail: str
    origin: str
    destination: str
    cargoType: str
    containers: int
    recommendedRoute: Optional[str] = None
    routeLabel: Optional[str] = None
    transitDays: Optional[int] = None
    estimatedCost: Optional[float] = None
    specialInstructions: Optional[str] = None

class ShipmentStatusUpdateRequest(BaseModel):
    status: str

class RouteCreateRequest(BaseModel):
    route_id: Optional[str] = None
    origin: str
    destination: str
    distance_nm: int
    transit_days: int
    transshipments: int = 0
    route_type: str = "Standard"
    base_freight_usd: float

class RouteUpdateRequest(BaseModel):
    origin: Optional[str] = None
    destination: Optional[str] = None
    distance_nm: Optional[int] = None
    transit_days: Optional[int] = None
    transshipments: Optional[int] = None
    route_type: Optional[str] = None
    base_freight_usd: Optional[float] = None
