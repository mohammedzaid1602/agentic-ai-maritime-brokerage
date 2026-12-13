import os
import pandas as pd
from typing import Optional, Dict, Any, List

class RouteAgent:
    def __init__(self):
        # Find the project root directory
        current_file = os.path.abspath(__file__)
        project_root = os.path.dirname(
            os.path.dirname(
                os.path.dirname(current_file)
            )
        )
 
        # Location of our route dataset
        self.dataset_path = os.path.join(
            project_root,
            "app",
            "data",
            "routes.csv"
        )
 
        # Load route dataset
        self.reload_routes()

    def reload_routes(self):
        """Reload routes dataframe from routes.csv."""
        self.routes = pd.read_csv(self.dataset_path)

    def get_route_options(self) -> Dict[str, Any]:
        """Return unique origins, destinations, and a dynamic origin->destinations map strictly from routes.csv."""
        origins = sorted(self.routes["origin"].dropna().unique().tolist())
        destinations = sorted(self.routes["destination"].dropna().unique().tolist())
        
        # Build map of connected destinations for each origin
        routes_map = {}
        for orig in origins:
            matching_dests = sorted(
                self.routes[self.routes["origin"].str.lower() == orig.lower()]["destination"]
                .dropna()
                .unique()
                .tolist()
            )
            routes_map[orig] = matching_dests

        return {
            "status": "success",
            "origins": origins,
            "destinations": destinations,
            "routes_map": routes_map,
            "cargo_types": [
                "Dry Container (General)",
                "Refrigerated (Reefer)",
                "Hazardous Cargo (DG)",
                "Liquid Bulk / ISO Tank",
                "Breakbulk & Special"
            ]
        }

    def analyze_route(
        self,
        origin: str,
        destination: str,
        cargo_type: str,
        containers: int
    ) -> Dict[str, Any]:
        # Find routes matching origin and destination
        matching_routes = self.routes[
            (self.routes["origin"].str.lower() == origin.lower())
            &
            (self.routes["destination"].str.lower() == destination.lower())
        ].copy()
 
        # If no route exists
        if matching_routes.empty:
            return {
                "status": "error",
                "message": "No route found for the given origin & destination"
            }

        max_transit = matching_routes["transit_days"].max()

        matching_routes["transit_score"] = (100-(matching_routes["transit_days"]/ max_transit* 100))
        
        max_distance = matching_routes["distance_nm"].max()

        matching_routes["distance_score"] = (100-(matching_routes["distance_nm"]/max_distance*100))

        matching_routes["transshipment_score"] = (100-(matching_routes["transshipments"]*20))

        matching_routes["route_score"] = (matching_routes["transit_score"]*0.40+
                                          matching_routes["distance_score"]*0.25+
                                          matching_routes["transshipment_score"]*0.35
                                          )
        
        matching_routes = matching_routes.sort_values("route_score",ascending=False)
        # Best route
        best_route = matching_routes.iloc[0]
        # 8. Prepare alternative routes (sorted by route_score descending)
        alternatives = []
        for rank, (_, route) in enumerate(
            matching_routes.iloc[1:].iterrows(),
            start=2
        ):
            alternatives.append({
                "rank": rank,
                "route_id": route["route_id"],
                "route_type": route["route_type"],
                "transit_days": int(route["transit_days"]),
                "distance_nm": int(route["distance_nm"]),
                "transshipments": int(route["transshipments"]),
                "route_score": round(float(route["route_score"]), 2),
                "base_freight_usd": float(route["base_freight_usd"]),
                "score_breakdown": {
                    "transit_score": round(float(route["transit_score"]), 2),
                    "distance_score": round(float(route["distance_score"]), 2),
                    "transshipment_score": round(float(route["transshipment_score"]), 2)
                }
            })

        # 9. Return recommendation and alternatives
        return {
            "status": "success",
            "origin": origin,
            "destination": destination,
            "cargo_type": cargo_type,
            "containers": containers,
            "recommended_route": best_route["route_id"],
            "recommendation_rank": 1,
            "candidate_routes": len(matching_routes),
            "route_type": best_route["route_type"],
            "transit_time_days": int(best_route["transit_days"]),
            "distance_nm": int(best_route["distance_nm"]),
            "transshipments": int(best_route["transshipments"]),
            "route_score": round(float(best_route["route_score"]), 2),
            "score_breakdown": {
                "transit_score": round(float(best_route["transit_score"]), 2),
                "distance_score": round(float(best_route["distance_score"]), 2),
                "transshipment_score": round(float(best_route["transshipment_score"]), 2)
            },
            "base_freight_usd": float(best_route["base_freight_usd"]),
            "alternatives": alternatives,
            "reason": (
                "Route selected using weighted "
                "transit time, distance, and "
                "transshipment analysis."
            )
        }
    def get_all_routes(self) -> List[Dict[str, Any]]:
        """Return all routes as a list of dictionaries."""
        self.reload_routes()
        return self.routes.to_dict(orient="records")

    def add_route(self, route_data: Dict[str, Any]) -> Dict[str, Any]:
        """Add a new route to routes.csv and reload."""
        self.reload_routes()

        # Generate route_id if not provided
        route_id = (route_data.get("route_id") or "").strip()
        if not route_id:
            # Find next R number
            existing_ids = [int(rid[1:]) for rid in self.routes["route_id"] if str(rid).startswith("R") and str(rid)[1:].isdigit()]
            next_num = max(existing_ids, default=0) + 1
            route_id = f"R{next_num:03d}"

        new_row = {
            "route_id": route_id,
            "origin": str(route_data["origin"]).strip(),
            "destination": str(route_data["destination"]).strip(),
            "distance_nm": int(route_data.get("distance_nm", 1000)),
            "transit_days": int(route_data.get("transit_days", 10)),
            "transshipments": int(route_data.get("transshipments", 0)),
            "route_type": str(route_data.get("route_type", "Standard")).strip(),
            "base_freight_usd": float(route_data.get("base_freight_usd", 1500.0))
        }

        # Append new row
        self.routes = pd.concat([self.routes, pd.DataFrame([new_row])], ignore_index=True)
        self.routes.to_csv(self.dataset_path, index=False)
        self.reload_routes()
        return new_row

    def update_route(self, route_id: str, route_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Update an existing route in routes.csv."""
        self.reload_routes()
        mask = self.routes["route_id"].astype(str).str.lower() == str(route_id).lower()
        if not self.routes[mask].any().any():
            return None

        idx = self.routes[mask].index[0]
        if "origin" in route_data:
            self.routes.at[idx, "origin"] = str(route_data["origin"]).strip()
        if "destination" in route_data:
            self.routes.at[idx, "destination"] = str(route_data["destination"]).strip()
        if "distance_nm" in route_data:
            self.routes.at[idx, "distance_nm"] = int(route_data["distance_nm"])
        if "transit_days" in route_data:
            self.routes.at[idx, "transit_days"] = int(route_data["transit_days"])
        if "transshipments" in route_data:
            self.routes.at[idx, "transshipments"] = int(route_data["transshipments"])
        if "route_type" in route_data:
            self.routes.at[idx, "route_type"] = str(route_data["route_type"]).strip()
        if "base_freight_usd" in route_data:
            self.routes.at[idx, "base_freight_usd"] = float(route_data["base_freight_usd"])

        self.routes.to_csv(self.dataset_path, index=False)
        self.reload_routes()
        return self.routes.loc[idx].to_dict()

    def delete_route(self, route_id: str) -> bool:
        """Delete route by route_id from routes.csv."""
        self.reload_routes()
        mask = self.routes["route_id"].astype(str).str.lower() == str(route_id).lower()
        if not self.routes[mask].any().any():
            return False

        self.routes = self.routes[~mask]
        self.routes.to_csv(self.dataset_path, index=False)
        self.reload_routes()
        return True
