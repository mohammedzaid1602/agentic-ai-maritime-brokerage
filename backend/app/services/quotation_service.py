from app.agents.route_agent import RouteAgent
from app.agents.pricing_agent import PricingAgent
from app.agents.margin_agent import MarginAgent


class QuotationService:
    def __init__(self):
        self.route_agent = RouteAgent()
        self.pricing_agent = PricingAgent()
        self.margin_agent = MarginAgent()

    def _quote_route(
        self, route_data, cargo_type, containers, rank, include_admin_details
    ):
        route_id = route_data["route_id"]
        pricing_result = self.pricing_agent.calculate_pricing(
            route_id=route_id,
            base_freight=float(route_data["base_freight_usd"]),
        )
        if pricing_result["status"] != "success":
            return pricing_result

        margin_result = self.margin_agent.calculate_margin(
            cost_per_container=pricing_result["demand_adjusted_cost_usd"],
            target_margin_percent=pricing_result["target_margin_percent"],
        )
        if margin_result["status"] != "success":
            return margin_result

        containers = int(containers)
        selling_price = margin_result["selling_price_per_container_usd"]
        total_quotation = round(selling_price * containers, 2)
        total_cost = round(
            pricing_result["demand_adjusted_cost_usd"] * containers, 2
        )
        total_profit = round(total_quotation - total_cost, 2)

        markup_factor = 1 / (
            1 - pricing_result["target_margin_percent"] / 100
        )
        demand_factor = pricing_result["demand_factor"]
        component_rates = {
            "ocean_freight_per_container_usd": round(
                float(route_data["base_freight_usd"])
                * demand_factor
                * markup_factor,
                2,
            ),
            "fuel_surcharge_per_container_usd": round(
                pricing_result["fuel_surcharge_usd"]
                * demand_factor
                * markup_factor,
                2,
            ),
            "port_charges_per_container_usd": round(
                pricing_result["port_charge_usd"]
                * demand_factor
                * markup_factor,
                2,
            ),
            "risk_surcharge_per_container_usd": round(
                pricing_result["risk_surcharge_usd"]
                * demand_factor
                * markup_factor,
                2,
            ),
        }
        component_rates["ocean_freight_per_container_usd"] = round(
            component_rates["ocean_freight_per_container_usd"]
            + selling_price
            - sum(component_rates.values()),
            2,
        )

        cost_breakdown = {
            **component_rates,
            "ocean_freight_total_usd": round(
                component_rates["ocean_freight_per_container_usd"] * containers,
                2,
            ),
            "fuel_surcharge_total_usd": round(
                component_rates["fuel_surcharge_per_container_usd"] * containers,
                2,
            ),
            "port_charges_total_usd": round(
                component_rates["port_charges_per_container_usd"] * containers,
                2,
            ),
            "risk_surcharge_total_usd": round(
                component_rates["risk_surcharge_per_container_usd"] * containers,
                2,
            ),
            "rate_per_container_usd": round(selling_price, 2),
            "total_shipment_cost_usd": total_quotation,
        }

        option = {
            "route_id": route_id,
            "cargo_type": cargo_type,
            "rank": rank,
            "label": "Recommended" if rank == 1 else f"Alternative {rank - 1}",
            "route_type": route_data["route_type"],
            "transit_days": int(route_data["transit_days"]),
            "distance_nm": int(route_data["distance_nm"]),
            "transshipments": int(route_data["transshipments"]),
            "route_score": round(float(route_data.get("route_score", 0)), 2),
            "cost_breakdown": cost_breakdown,
        }

        if include_admin_details:
            option["admin_financials"] = {
                **pricing_result,
                "target_margin_percent": margin_result["target_margin_percent"],
                "selling_price_per_container_usd": selling_price,
                "profit_per_container_usd": margin_result[
                    "profit_per_container_usd"
                ],
                "actual_margin_percent": margin_result["actual_margin_percent"],
                "total_quotation_usd": total_quotation,
                "total_cost_usd": total_cost,
                "total_profit_usd": total_profit,
            }

        return option

    def generate_quotation(
        self,
        origin,
        destination,
        cargo_type,
        containers,
        include_admin_details=False,
    ):
        route_result = self.route_agent.analyze_route(
            origin=origin,
            destination=destination,
            cargo_type=cargo_type,
            containers=containers,
        )
        if route_result["status"] != "success":
            return route_result

        recommended_route = {
            "route_id": route_result["recommended_route"],
            "route_type": route_result["route_type"],
            "transit_days": route_result["transit_time_days"],
            "distance_nm": route_result["distance_nm"],
            "transshipments": route_result["transshipments"],
            "route_score": route_result["route_score"],
            "base_freight_usd": route_result["base_freight_usd"],
        }
        route_options = [recommended_route, *route_result["alternatives"][:2]]

        options = []
        for rank, route_data in enumerate(route_options, start=1):
            option = self._quote_route(
                route_data=route_data,
                cargo_type=cargo_type,
                containers=containers,
                rank=rank,
                include_admin_details=include_admin_details,
            )
            if "status" in option and option["status"] != "success":
                return option
            options.append(option)

        return {
            "status": "success",
            "shipment": {
                "origin": origin,
                "destination": destination,
                "cargo_type": cargo_type,
                "containers": containers,
            },
            "route_options": options,
            "message": "Dynamic quotation generated successfully.",
        }

    def quote_specific_route(
        self, origin, destination, route_id, cargo_type, containers
    ):
        self.route_agent.reload_routes()
        routes = self.route_agent.routes
        matching_routes = routes[
            (routes["route_id"].astype(str).str.casefold() == str(route_id).casefold())
            & (routes["origin"].astype(str).str.casefold() == origin.casefold())
            & (
                routes["destination"].astype(str).str.casefold()
                == destination.casefold()
            )
        ]
        if matching_routes.empty:
            return None

        route_data = matching_routes.iloc[0].to_dict()
        return self._quote_route(
            route_data=route_data,
            cargo_type=cargo_type,
            containers=containers,
            rank=1,
            include_admin_details=True,
        )
