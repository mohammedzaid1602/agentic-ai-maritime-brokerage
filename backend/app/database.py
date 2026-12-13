import json
import sqlite3
import os
from pathlib import Path
from app.auth import hash_password
from typing import Optional, Dict, Any, List

DB_PATH = Path(__file__).resolve().parent / "data" / "users.db"

def get_connection():
    os.makedirs(DB_PATH.parent, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL,
            surname TEXT NOT NULL,
            mobile TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            address TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS shipment_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            user_name TEXT,
            user_email TEXT NOT NULL,
            origin TEXT NOT NULL,
            destination TEXT NOT NULL,
            cargo_type TEXT NOT NULL,
            containers INTEGER NOT NULL,
            recommended_route TEXT,
            route_label TEXT DEFAULT 'Recommended Route',
            transit_days INTEGER,
            estimated_cost REAL,
            internal_cost REAL DEFAULT 0,
            profit_amount REAL DEFAULT 0,
            margin_percent REAL DEFAULT 0,
            cost_breakdown_json TEXT,
            special_instructions TEXT,
            status TEXT DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()

    # Migrate existing shipment_requests table if columns are missing
    cursor.execute("PRAGMA table_info(shipment_requests)")
    existing_cols = {row[1] for row in cursor.fetchall()}
    migrations = [
        ("route_label", "TEXT DEFAULT 'Recommended Route'"),
        ("internal_cost", "REAL DEFAULT 0"),
        ("profit_amount", "REAL DEFAULT 0"),
        ("margin_percent", "REAL DEFAULT 0"),
        ("cost_breakdown_json", "TEXT"),
    ]
    for col_name, col_def in migrations:
        if col_name not in existing_cols:
            cursor.execute(f"ALTER TABLE shipment_requests ADD COLUMN {col_name} {col_def}")
    conn.commit()

    # Pre-seed initial admin and demo user if table is empty
    cursor.execute("SELECT COUNT(*) FROM users")
    count = cursor.fetchone()[0]

    if count == 0:
        initial_users = [
            (
                "Port",
                "Administrator",
                "+91 98765 43210",
                "admin@maritime.com",
                "Port Operation Center, Terminal 4, Gateway District",
                "admin",
                hash_password("admin@port")
            ),
            (
                "Demo",
                "Shipper",
                "+91 91234 56789",
                "user@maritime.com",
                "74 Harbor View Boulevard, Logistics Bay",
                "user",
                hash_password("user")
            )
        ]
        cursor.executemany("""
            INSERT INTO users (first_name, surname, mobile, email, address, role, password_hash)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, initial_users)
        conn.commit()

    # Pre-seed 2 sample shipment requests if shipment table is empty
    cursor.execute("SELECT COUNT(*) FROM shipment_requests")
    shipment_count = cursor.fetchone()[0]
    if shipment_count == 0:
        sample_shipments = [
            (
                2,
                "Demo Shipper",
                "user@maritime.com",
                "Chennai",
                "Rotterdam",
                "Dry Container (General)",
                2,
                "R001",
                24,
                3700.0,
                "Priority customs clearance required at Rotterdam terminal.",
                "Approved"
            ),
            (
                2,
                "Demo Shipper",
                "user@maritime.com",
                "Mumbai",
                "Hamburg",
                "Refrigerated (Reefer)",
                1,
                "R005",
                22,
                1800.0,
                "Temperature sensitive cargo maintained at -18C.",
                "Pending"
            )
        ]
        cursor.executemany("""
            INSERT INTO shipment_requests (
                user_id, user_name, user_email, origin, destination, cargo_type,
                containers, recommended_route, transit_days, estimated_cost, special_instructions, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, sample_shipments)
        conn.commit()

    conn.close()

def find_user_by_identifier(identifier: str):
    """Find user by case-insensitive email or mobile."""
    conn = get_connection()
    cursor = conn.cursor()
    clean_id = identifier.strip().lower()
    raw_id = identifier.strip()

    cursor.execute("""
        SELECT * FROM users
        WHERE LOWER(email) = ? OR mobile = ?
    """, (clean_id, raw_id))
    row = cursor.fetchone()
    conn.close()
    if row:
        return dict(row)
    return None

def check_existing_user(email: str, mobile: str):
    """Returns True if a user with the same email or mobile already exists."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT email, mobile FROM users
        WHERE LOWER(email) = ? OR mobile = ?
    """, (email.strip().lower(), mobile.strip()))
    row = cursor.fetchone()
    conn.close()
    if row:
        if row["email"].lower() == email.strip().lower():
            return True, "An account with this email address already exists."
        return True, "An account with this mobile number already exists."
    return False, None

def create_user(first_name: str, surname: str, mobile: str, email: str, address: str, password_hash: str, role: str = "user"):
    """Inserts a new user record and returns the user dict (without password_hash)."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO users (first_name, surname, mobile, email, address, role, password_hash)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (first_name.strip(), surname.strip(), mobile.strip(), email.strip().lower(), address.strip(), role, password_hash))
    conn.commit()
    user_id = cursor.lastrowid
    conn.close()

    return {
        "id": user_id,
        "firstName": first_name.strip(),
        "surname": surname.strip(),
        "mobile": mobile.strip(),
        "email": email.strip().lower(),
        "address": address.strip(),
        "role": role
    }

def reset_user_password(identifier: str, new_password_hash: str) -> tuple[bool, str]:
    """Reset user's password given their email or mobile."""
    conn = get_connection()
    cursor = conn.cursor()
    clean_id = identifier.strip().lower()
    raw_id = identifier.strip()

    cursor.execute("""
        SELECT id, email, first_name FROM users
        WHERE LOWER(email) = ? OR mobile = ?
    """, (clean_id, raw_id))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return False, "No registered account found with that email or mobile number."

    user_id = row["id"]
    cursor.execute("""
        UPDATE users
        SET password_hash = ?
        WHERE id = ?
    """, (new_password_hash, user_id))
    conn.commit()
    conn.close()
    return True, f"Password reset successful! You can now sign in with your new password."

def sanitize_user_dict(user: dict):
    """Converts DB row dict to safe user object for frontend without sensitive hashes."""
    return {
        "id": user.get("id"),
        "firstName": user.get("first_name"),
        "surname": user.get("surname"),
        "mobile": user.get("mobile"),
        "email": user.get("email"),
        "address": user.get("address"),
        "role": user.get("role")
    }

def get_all_users():
    """Returns all registered users with safe fields (no password hashes)."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, first_name, surname, mobile, email, address, role, created_at
        FROM users
        ORDER BY id ASC
    """)
    rows = cursor.fetchall()
    conn.close()
    return [
        {
            "id": r["id"],
            "firstName": r["first_name"],
            "surname": r["surname"],
            "mobile": r["mobile"],
            "email": r["email"],
            "address": r["address"],
            "role": r["role"],
            "createdAt": r["created_at"]
        }
        for r in rows
    ]

# ----------------- Shipment Requests Operations ----------------- #

def _parse_breakdown(raw_json: Optional[str]) -> Optional[Dict[str, Any]]:
    if not raw_json:
        return None
    try:
        return json.loads(raw_json)
    except Exception:
        return None


def backfill_shipment_financials(quotation_service) -> None:
    """Populate financial metrics and cost breakdowns for legacy shipment rows if missing."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, origin, destination, cargo_type, containers, recommended_route, estimated_cost
        FROM shipment_requests
        WHERE internal_cost IS NULL OR internal_cost = 0 OR cost_breakdown_json IS NULL
    """)
    rows = cursor.fetchall()
    for r in rows:
        quoted = quotation_service.quote_specific_route(
            origin=r["origin"],
            destination=r["destination"],
            route_id=r["recommended_route"],
            cargo_type=r["cargo_type"],
            containers=int(r["containers"] or 1),
        )
        if quoted and "admin_financials" in quoted:
            fin = quoted["admin_financials"]
            breakdown_str = json.dumps(quoted["cost_breakdown"])
            cursor.execute("""
                UPDATE shipment_requests
                SET estimated_cost = ?,
                    internal_cost = ?,
                    profit_amount = ?,
                    margin_percent = ?,
                    route_label = COALESCE(NULLIF(route_label, ''), ?),
                    cost_breakdown_json = ?
                WHERE id = ?
            """, (
                fin["total_quotation_usd"],
                fin["total_cost_usd"],
                fin["total_profit_usd"],
                fin["actual_margin_percent"],
                quoted["label"],
                breakdown_str,
                r["id"],
            ))
        else:
            # Graceful fallback if route was deleted
            est = float(r["estimated_cost"] or 0.0)
            internal = round(est * 0.85, 2)
            profit = round(est - internal, 2)
            cursor.execute("""
                UPDATE shipment_requests
                SET internal_cost = ?, profit_amount = ?, margin_percent = 15.0
                WHERE id = ?
            """, (internal, profit, r["id"]))
    conn.commit()
    conn.close()


def create_shipment_request(data: Dict[str, Any]) -> Dict[str, Any]:
    """Insert a customer shipment booking request into SQLite and return customer-safe payload."""
    conn = get_connection()
    cursor = conn.cursor()
    breakdown_json = json.dumps(data["cost_breakdown"]) if data.get("cost_breakdown") else None
    cursor.execute("""
        INSERT INTO shipment_requests (
            user_id, user_name, user_email, origin, destination, cargo_type,
            containers, recommended_route, route_label, transit_days, estimated_cost,
            internal_cost, profit_amount, margin_percent, cost_breakdown_json,
            special_instructions, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data.get("user_id"),
        data.get("user_name", "Shipper"),
        data.get("user_email", "").strip().lower(),
        data.get("origin", "").strip(),
        data.get("destination", "").strip(),
        data.get("cargo_type", "Dry Container (General)"),
        int(data.get("containers", 1)),
        str(data.get("recommended_route", "N/A")),
        str(data.get("route_label") or "Recommended Route"),
        int(data.get("transit_days", 0)),
        float(data.get("estimated_cost", 0.0)),
        float(data.get("internal_cost", 0.0)),
        float(data.get("profit_amount", 0.0)),
        float(data.get("margin_percent", 0.0)),
        breakdown_json,
        (data.get("special_instructions") or "").strip(),
        "Pending"
    ))
    conn.commit()
    req_id = cursor.lastrowid
    conn.close()

    return {
        "id": req_id,
        "userName": data.get("user_name"),
        "userEmail": data.get("user_email"),
        "origin": data.get("origin"),
        "destination": data.get("destination"),
        "cargoType": data.get("cargo_type"),
        "containers": int(data.get("containers", 1)),
        "recommendedRoute": data.get("recommended_route"),
        "routeLabel": data.get("route_label") or "Recommended Route",
        "transitDays": int(data.get("transit_days", 0)),
        "estimatedCost": float(data.get("estimated_cost", 0.0)),
        "costBreakdown": data.get("cost_breakdown"),
        "specialInstructions": data.get("special_instructions", ""),
        "status": "Pending"
    }


def get_user_shipments(user_email: str) -> List[Dict[str, Any]]:
    """Retrieve all shipments requested by a specific user (never exposing internal cost/profit/margin)."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, user_id, user_name, user_email, origin, destination, cargo_type,
               containers, recommended_route, route_label, transit_days, estimated_cost,
               cost_breakdown_json, special_instructions, status, created_at
        FROM shipment_requests
        WHERE LOWER(user_email) = ?
        ORDER BY id DESC
    """, (user_email.strip().lower(),))
    rows = cursor.fetchall()
    conn.close()
    return [
        {
            "id": r["id"],
            "userId": r["user_id"],
            "userName": r["user_name"],
            "userEmail": r["user_email"],
            "origin": r["origin"],
            "destination": r["destination"],
            "cargoType": r["cargo_type"],
            "containers": r["containers"],
            "recommendedRoute": r["recommended_route"],
            "routeLabel": r["route_label"] or "Recommended Route",
            "transitDays": r["transit_days"],
            "estimatedCost": r["estimated_cost"],
            "costBreakdown": _parse_breakdown(r["cost_breakdown_json"]),
            "specialInstructions": r["special_instructions"],
            "status": r["status"],
            "createdAt": r["created_at"]
        }
        for r in rows
    ]


def get_all_shipments() -> List[Dict[str, Any]]:
    """Retrieve all shipments across the platform for admin, including internal cost, profit & margin."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM shipment_requests
        ORDER BY id DESC
    """)
    rows = cursor.fetchall()
    conn.close()
    return [
        {
            "id": r["id"],
            "userId": r["user_id"],
            "userName": r["user_name"],
            "userEmail": r["user_email"],
            "origin": r["origin"],
            "destination": r["destination"],
            "cargoType": r["cargo_type"],
            "containers": r["containers"],
            "recommendedRoute": r["recommended_route"],
            "routeLabel": r["route_label"] or "Recommended Route",
            "transitDays": r["transit_days"],
            "estimatedCost": r["estimated_cost"],
            "internalCost": round(float(r["internal_cost"] or 0.0), 2),
            "profitAmount": round(float(r["profit_amount"] or 0.0), 2),
            "marginPercent": round(float(r["margin_percent"] or 0.0), 2),
            "costBreakdown": _parse_breakdown(r["cost_breakdown_json"]),
            "specialInstructions": r["special_instructions"],
            "status": r["status"],
            "createdAt": r["created_at"]
        }
        for r in rows
    ]


def update_shipment_status(shipment_id: int, new_status: str) -> bool:
    """Update status of a shipment request (e.g. Approved, In Transit, Delivered, Cancelled)."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE shipment_requests
        SET status = ?
        WHERE id = ?
    """, (new_status.strip(), shipment_id))
    conn.commit()
    updated = cursor.rowcount > 0
    conn.close()
    return updated


def get_dashboard_stats() -> Dict[str, Any]:
    """Calculate platform KPIs including profit & margin for the admin dashboard."""
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM shipment_requests")
    total_shipments = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM shipment_requests WHERE status = 'Pending'")
    pending_shipments = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM shipment_requests WHERE status = 'Approved'")
    approved_shipments = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM shipment_requests WHERE status = 'In Transit'")
    transit_shipments = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM users WHERE role = 'user'")
    total_shippers = cursor.fetchone()[0]

    cursor.execute("""
        SELECT COALESCE(SUM(estimated_cost), 0.0),
               COALESCE(SUM(internal_cost), 0.0),
               COALESCE(SUM(profit_amount), 0.0)
        FROM shipment_requests
        WHERE status != 'Cancelled'
    """)
    row = cursor.fetchone()
    total_freight_val = float(row[0] or 0.0)
    total_internal_cost = float(row[1] or 0.0)
    total_profit = float(row[2] or 0.0)
    avg_margin = (total_profit / total_freight_val * 100) if total_freight_val > 0 else 0.0

    conn.close()
    return {
        "totalShipments": total_shipments,
        "pendingShipments": pending_shipments,
        "approvedShipments": approved_shipments,
        "inTransitShipments": transit_shipments,
        "totalShippers": total_shippers,
        "totalFreightValueUsd": round(total_freight_val, 2),
        "totalInternalCostUsd": round(total_internal_cost, 2),
        "totalProfitUsd": round(total_profit, 2),
        "averageMarginPercent": round(avg_margin, 2)
    }
