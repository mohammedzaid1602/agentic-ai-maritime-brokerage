from contextlib import asynccontextmanager
from unittest import result
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional

from httpx import request

from app.models import (
    RouteRequest,
    UserSignUpRequest,
    UserLoginRequest,
    ResetPasswordRequest,
    ShipmentBookingRequest,
    ShipmentStatusUpdateRequest,
    RouteCreateRequest,
    RouteUpdateRequest,
    QuotationRequest
)
from app.services.quotation_service import QuotationService

from app.agents.route_agent import RouteAgent

from app.agents.weather_agent import WeatherAgent

from app.database import (
    init_db,
    backfill_shipment_financials,
    find_user_by_identifier,
    check_existing_user,
    create_user,
    sanitize_user_dict,
    get_all_users,
    reset_user_password,
    create_shipment_request,
    get_user_shipments,
    get_all_shipments,
    update_shipment_status,
    get_dashboard_stats
)
from app.auth import hash_password, verify_password

route_agent = RouteAgent()
quotation_service = QuotationService()
weather_agent = WeatherAgent() 

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize SQLite database, seed defaults, and backfill any legacy shipment financials
    init_db()
    backfill_shipment_financials(quotation_service)
    yield

app = FastAPI(
    title="Agentic Maritime Brokerage Platform",
    description="Maritime freight quotation & shipment management platform",
    version="1.2.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {
        "message": "Agentic Maritime Brokerage API is running",
        "project": "Maritime Freight Quotation Platform",
        "version": "1.1.0"
    }

# ================================================================= #
#                     AUTHENTICATION ENDPOINTS                      #
# ================================================================= #

@app.post("/api/auth/signup")
def signup(request: UserSignUpRequest):
    """Register a new user: validates details, hashes password, and stores in database."""
    if not request.firstName.strip() or not request.surname.strip() or not request.mobile.strip() or not request.email.strip() or not request.address.strip() or not request.password:
        return {"status": "error", "message": "All fields are required."}

    clean_email = request.email.strip().lower()

    if clean_email == "admin@maritime.com":
        return {
            "status": "error",
            "message": "Administrator email is reserved. Public sign-up is strictly for user accounts."
        }

    exists, conflict_msg = check_existing_user(clean_email, request.mobile.strip())
    if exists:
        return {
            "status": "error",
            "message": conflict_msg or "An account with this email or mobile number already exists."
        }

    # Hash the password securely using PBKDF2-SHA256 with unique salt
    password_hash = hash_password(request.password)

    new_user = create_user(
        first_name=request.firstName.strip(),
        surname=request.surname.strip(),
        mobile=request.mobile.strip(),
        email=clean_email,
        address=request.address.strip(),
        password_hash=password_hash,
        role="user"
    )

    return {
        "status": "success",
        "message": "User account created successfully! Welcome aboard.",
        "user": new_user
    }

@app.post("/api/auth/login")
def login(request: UserLoginRequest):
    """Authenticate user: finds user, verifies hashed password and returns user profile with role."""
    if not request.identifier.strip() or not request.password:
        return {"status": "error", "message": "Please enter your Email/Mobile and password."}

    user = find_user_by_identifier(request.identifier)
    if not user:
        return {"status": "error", "message": "Invalid credentials. Please verify your details or sign up."}

    # Verify password hash
    if not verify_password(request.password, user["password_hash"]):
        return {"status": "error", "message": "Invalid credentials. Please verify your details or sign up."}

    return {
        "status": "success",
        "message": f"Welcome back, {user['first_name']}!",
        "user": sanitize_user_dict(user)
    }

@app.post("/api/auth/reset-password")
def reset_password(request: ResetPasswordRequest):
    """Reset user password if email/mobile exists in database."""
    if not request.identifier.strip() or not request.newPassword.strip():
        return {"status": "error", "message": "Email/Mobile and new password are required."}

    if len(request.newPassword) < 4:
        return {"status": "error", "message": "New password must be at least 4 characters."}

    new_hash = hash_password(request.newPassword)
    success, msg = reset_user_password(request.identifier, new_hash)
    if success:
        return {"status": "success", "message": msg}
    return {"status": "error", "message": msg}

# ================================================================= #
#                    ROUTE INTELLIGENCE ENDPOINTS                   #
# ================================================================= #

@app.get("/api/routes/options")
def get_route_options():
    """Returns ports strictly derived from routes.csv and the dynamic connectivity map."""
    try:
        route_agent.reload_routes()
        return route_agent.get_route_options()
    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }

@app.post("/api/routes/analyze")
def analyze_route(request: RouteRequest):
    """Evaluate optimal maritime routing based on routes.csv."""
    route_agent.reload_routes()
    result = route_agent.analyze_route(
        origin=request.origin,
        destination=request.destination,
        cargo_type=request.cargo_type,
        containers=request.containers
    )
    return result

# ================================================================= #
#                    SHIPMENT BOOKING ENDPOINTS                     #
# ================================================================= #

@app.post("/api/shipments/request")
def request_shipment(request: ShipmentBookingRequest):
    """Customer submits a shipment booking request with authoritative route pricing & admin margin logging."""
    if not request.userEmail.strip() or not request.origin.strip() or not request.destination.strip():
        return {"status": "error", "message": "Missing required shipment booking details."}

    quoted_option = quotation_service.quote_specific_route(
        origin=request.origin,
        destination=request.destination,
        route_id=request.recommendedRoute,
        cargo_type=request.cargoType,
        containers=request.containers
    )

    if quoted_option and "admin_financials" in quoted_option:
        fin = quoted_option["admin_financials"]
        resolved_route_id = quoted_option["route_id"]
        resolved_route_label = request.routeLabel or quoted_option["label"]
        resolved_transit_days = quoted_option["transit_days"]
        resolved_estimated_cost = fin["total_quotation_usd"]
        resolved_internal_cost = fin["total_cost_usd"]
        resolved_profit = fin["total_profit_usd"]
        resolved_margin = fin["actual_margin_percent"]
        resolved_breakdown = quoted_option["cost_breakdown"]
    else:
        resolved_route_id = request.recommendedRoute or "N/A"
        resolved_route_label = request.routeLabel or "Recommended Route"
        resolved_transit_days = request.transitDays or 0
        resolved_estimated_cost = float(request.estimatedCost or 0.0)
        resolved_internal_cost = round(resolved_estimated_cost * 0.85, 2)
        resolved_profit = round(resolved_estimated_cost - resolved_internal_cost, 2)
        resolved_margin = 15.0
        resolved_breakdown = None

    shipment = create_shipment_request({
        "user_id": request.userId,
        "user_name": request.userName,
        "user_email": request.userEmail,
        "origin": request.origin,
        "destination": request.destination,
        "cargo_type": request.cargoType,
        "containers": request.containers,
        "recommended_route": resolved_route_id,
        "route_label": resolved_route_label,
        "transit_days": resolved_transit_days,
        "estimated_cost": resolved_estimated_cost,
        "internal_cost": resolved_internal_cost,
        "profit_amount": resolved_profit,
        "margin_percent": resolved_margin,
        "cost_breakdown": resolved_breakdown,
        "special_instructions": request.specialInstructions
    })

    return {
        "status": "success",
        "message": f"Shipment #{shipment['id']} booked on {resolved_route_id}. Port operations will review and approve.",
        "shipment": shipment
    }

@app.get("/api/shipments/my")
def get_my_shipments(email: str = Query(...)):
    """Fetch shipments booked by the authenticated customer."""
    shipments = get_user_shipments(email)
    return {
        "status": "success",
        "count": len(shipments),
        "shipments": shipments
    }

@app.get("/api/shipments/all")
def get_all_shipments_api():
    """Fetch all customer shipments for admin dispatch."""
    shipments = get_all_shipments()
    return {
        "status": "success",
        "count": len(shipments),
        "shipments": shipments
    }

@app.patch("/api/shipments/{shipment_id}/status")
def update_shipment_status_api(shipment_id: int, request: ShipmentStatusUpdateRequest):
    """Update shipment status (Approved, In Transit, Delivered, Cancelled)."""
    updated = update_shipment_status(shipment_id, request.status)
    if updated:
        return {
            "status": "success",
            "message": f"Shipment #{shipment_id} status updated to '{request.status}'."
        }
    return {
        "status": "error",
        "message": f"Shipment #{shipment_id} not found."
    }

# ================================================================= #
#                       ADMIN PANEL ENDPOINTS                       #
# ================================================================= #

@app.get("/api/admin/dashboard-stats")
def get_dashboard_metrics():
    """Retrieve operational KPIs including profit & margin for the administrative dashboard."""
    route_agent.reload_routes()
    stats = get_dashboard_stats()
    stats["totalRoutes"] = len(route_agent.routes)
    return {
        "status": "success",
        "stats": stats
    }

@app.get("/api/admin/users")
def list_users():
    """Retrieve all registered users for the admin dashboard."""
    users = get_all_users()
    return {
        "status": "success",
        "count": len(users),
        "users": users
    }

@app.get("/api/admin/routes")
def admin_get_routes():
    """Fetch all routes from routes.csv enriched with pricing & margin metrics for admin management."""
    routes = route_agent.get_all_routes()
    enriched_routes = []
    for r in routes:
        pricing = quotation_service.pricing_agent.calculate_pricing(
            route_id=r["route_id"],
            base_freight=r["base_freight_usd"]
        )
        margin = quotation_service.margin_agent.calculate_margin(
            cost_per_container=pricing["demand_adjusted_cost_usd"],
            target_margin_percent=pricing["target_margin_percent"]
        )
        enriched_routes.append({
            **r,
            "operating_cost_usd": pricing["operating_cost_usd"],
            "demand_factor": pricing["demand_factor"],
            "demand_adjusted_cost_usd": pricing["demand_adjusted_cost_usd"],
            "target_margin_percent": pricing["target_margin_percent"],
            "selling_price_per_container_usd": margin["selling_price_per_container_usd"],
            "profit_per_container_usd": margin["profit_per_container_usd"],
            "actual_margin_percent": margin["actual_margin_percent"],
        })
    return {
        "status": "success",
        "count": len(enriched_routes),
        "routes": enriched_routes
    }

@app.post("/api/admin/routes")
def admin_create_route(request: RouteCreateRequest):
    """Add a new trade lane route to routes.csv."""
    try:
        new_route = route_agent.add_route(request.model_dump())
        return {
            "status": "success",
            "message": f"Route {new_route['route_id']} ({new_route['origin']} -> {new_route['destination']}) created successfully.",
            "route": new_route
        }
    except Exception as e:
        return {"status": "error", "message": f"Failed to add route: {str(e)}"}

@app.put("/api/admin/routes/{route_id}")
def admin_update_route(route_id: str, request: RouteUpdateRequest):
    """Edit route parameters in routes.csv."""
    try:
        update_data = {k: v for k, v in request.model_dump().items() if v is not None}
        updated_route = route_agent.update_route(route_id, update_data)
        if updated_route:
            return {
                "status": "success",
                "message": f"Route {route_id} updated successfully.",
                "route": updated_route
            }
        return {"status": "error", "message": f"Route {route_id} not found."}
    except Exception as e:
        return {"status": "error", "message": f"Failed to update route: {str(e)}"}

@app.delete("/api/admin/routes/{route_id}")
def admin_delete_route(route_id: str):
    """Delete a route from routes.csv."""
    deleted = route_agent.delete_route(route_id)
    if deleted:
        return {
            "status": "success",
            "message": f"Route {route_id} deleted successfully."
        }
    return {
        "status": "error",
        "message": f"Route {route_id} not found."
    }

@app.post("/api/quotations/generate")
def generate_quotation(request: QuotationRequest):
    """Customer-facing quotation endpoint: returns Recommended + Alternatives 1 & 2 with cost breakdown (no profit/margin)."""
    return quotation_service.generate_quotation(
        origin=request.origin,
        destination=request.destination,
        cargo_type=request.cargo_type,
        containers=request.containers,
        include_admin_details=False
    )

@app.post("/api/admin/quotations/generate")
def generate_admin_quotation(request: QuotationRequest):
    """Admin-only quotation endpoint: includes full internal cost, gross profit, and margin percentage."""
    return quotation_service.generate_quotation(
        origin=request.origin,
        destination=request.destination,
        cargo_type=request.cargo_type,
        containers=request.containers,
        include_admin_details=True
    )

@app.get("/api/weather/{route_id}") 
def assess_weather(route_id: str): 
    result = weather_agent.assess_weather( 
    route_id=route_id 
    ) 
    return result