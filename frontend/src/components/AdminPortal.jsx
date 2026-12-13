import { useState } from "react";
import { generateAdminQuotation } from "../services/routeApi";
import CostBreakdownTable from "./CostBreakdownTable";
import {
  BarChartIcon,
  ContainerIcon,
  RouteIcon,
  UsersIcon,
  ClockIcon,
  CheckIcon,
  CloseIcon,
  ArrowRightIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  SearchIcon,
  AlertIcon,
  CompassIcon,
} from "./Icons";

function formatUsd(val) {
  return Number(val || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function AdminPortal({
  adminTab,
  setAdminTab,
  adminStats,
  adminShipments,
  shipmentFilterStatus,
  setShipmentFilterStatus,
  handleUpdateShipmentStatus,
  adminRoutes,
  routeSearchQuery,
  setRouteSearchQuery,
  openAddRouteModal,
  openEditRouteModal,
  handleDeleteRoute,
  registeredUsers,
  isRouteModalOpen,
  setIsRouteModalOpen,
  routeModalMode,
  routeFormData,
  setRouteFormData,
  routeModalMessage,
  handleRouteModalSubmit,
  originsList,
  routesMap,
  cargoTypesList,
}) {
  // Admin Margin & Profit Simulator state
  const [simOrigin, setSimOrigin] = useState(originsList[0] || "Chennai");
  const [simDest, setSimDest] = useState(
    (routesMap[originsList[0] || "Chennai"] || [])[0] || "Rotterdam"
  );
  const [simCargo, setSimCargo] = useState(cargoTypesList[0] || "Dry Container (General)");
  const [simContainers, setSimContainers] = useState(2);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState("");
  const [simResult, setSimResult] = useState(null);

  const simDests = routesMap[simOrigin] || [];

  const handleSimOriginChange = (newOrig) => {
    setSimOrigin(newOrig);
    const valid = routesMap[newOrig] || [];
    setSimDest(valid[0] || "");
  };

  const handleRunAdminSimulation = async (e) => {
    e.preventDefault();
    setSimLoading(true);
    setSimError("");
    try {
      const data = await generateAdminQuotation({
        origin: simOrigin,
        destination: simDest,
        cargo_type: simCargo,
        containers: parseInt(simContainers, 10) || 1,
      });
      if (data.status === "success") {
        setSimResult(data);
      } else {
        setSimError(data.message || "Unable to compute route margin analysis.");
      }
    } catch {
      setSimError("Could not connect to admin quotation endpoint.");
    } finally {
      setSimLoading(false);
    }
  };

  const pendingShipments = adminShipments.filter((s) => s.status === "Pending");

  const filteredAdminShipments = adminShipments.filter((s) => {
    if (shipmentFilterStatus === "all") return true;
    return s.status?.toLowerCase() === shipmentFilterStatus.toLowerCase();
  });

  const filteredRoutes = adminRoutes.filter((r) => {
    if (!routeSearchQuery.trim()) return true;
    const q = routeSearchQuery.toLowerCase();
    return (
      r.route_id?.toLowerCase().includes(q) ||
      r.origin?.toLowerCase().includes(q) ||
      r.destination?.toLowerCase().includes(q) ||
      r.route_type?.toLowerCase().includes(q)
    );
  });

  return (
    <main className="workspace-main">
      {/* Admin Tab Navigation */}
      <nav className="admin-tab-bar" aria-label="Admin sections">
        <button
          type="button"
          className={`admin-tab-item ${adminTab === "dashboard" ? "active" : ""}`}
          onClick={() => setAdminTab("dashboard")}
        >
          <BarChartIcon size={16} />
          <span>Operational Overview</span>
        </button>
        <button
          type="button"
          className={`admin-tab-item ${adminTab === "shipments" ? "active" : ""}`}
          onClick={() => setAdminTab("shipments")}
        >
          <ContainerIcon size={16} />
          <span>Shipment Bookings</span>
          {pendingShipments.length > 0 && (
            <span className="tab-counter">{pendingShipments.length}</span>
          )}
        </button>
        <button
          type="button"
          className={`admin-tab-item ${adminTab === "margins" ? "active" : ""}`}
          onClick={() => setAdminTab("margins")}
        >
          <CompassIcon size={16} />
          <span>Route &amp; Rate Analyzer</span>
        </button>
        <button
          type="button"
          className={`admin-tab-item ${adminTab === "routes" ? "active" : ""}`}
          onClick={() => setAdminTab("routes")}
        >
          <RouteIcon size={16} />
          <span>Routes &amp; Tariffs</span>
          <span className="tab-counter subtle">{adminRoutes.length}</span>
        </button>
        <button
          type="button"
          className={`admin-tab-item ${adminTab === "users" ? "active" : ""}`}
          onClick={() => setAdminTab("users")}
        >
          <UsersIcon size={16} />
          <span>Shippers</span>
          <span className="tab-counter subtle">{registeredUsers.length}</span>
        </button>
      </nav>

      {/* TAB 1: OPERATIONAL OVERVIEW WITH PROFIT & MARGIN KPIs */}
      {adminTab === "dashboard" && (
        <div className="admin-panel-view reveal-up">
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Total Bookings</div>
              <div className="kpi-value mono-num">{adminStats?.totalShipments || 0}</div>
              <div className="kpi-sub">Consignments across all shippers</div>
            </div>

            <div className="kpi-card warn">
              <div className="kpi-label">Pending Approvals</div>
              <div className="kpi-value mono-num">{adminStats?.pendingShipments || 0}</div>
              <div className="kpi-sub">Awaiting dispatch authorization</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Quoted Freight Revenue</div>
              <div className="kpi-value mono-num">${formatUsd(adminStats?.totalFreightValueUsd || 0)}</div>
              <div className="kpi-sub">Active non-cancelled consignments</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Internal Carrier Cost</div>
              <div className="kpi-value mono-num">${formatUsd(adminStats?.totalInternalCostUsd || 0)}</div>
              <div className="kpi-sub">Demand-adjusted operating cost</div>
            </div>

            <div className="kpi-card profit-highlight">
              <div className="kpi-label">Gross Brokerage Profit</div>
              <div className="kpi-value mono-num profit-val">
                ${formatUsd(adminStats?.totalProfitUsd || 0)}
              </div>
              <div className="kpi-sub">
                Avg Margin:{" "}
                <strong className="mono-num">{Number(adminStats?.averageMarginPercent || 0).toFixed(2)}%</strong>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Network Coverage</div>
              <div className="kpi-value mono-num">{adminStats?.totalRoutes || adminRoutes.length}</div>
              <div className="kpi-sub">
                {adminStats?.totalShippers || 0} active shipper accounts
              </div>
            </div>
          </div>

          {/* Pending Approvals Queue */}
          <section className="surface-card" style={{ marginTop: "1.5rem" }}>
            <div className="surface-header">
              <div className="surface-title-group">
                <span className="surface-icon-badge">
                  <ClockIcon size={18} />
                </span>
                <div>
                  <h2>Pending Shipment Approvals</h2>
                  <p className="surface-sub">
                    Review customer route selection, internal carrier cost, and brokerage profit before dispatch
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn-secondary-outline sm"
                onClick={() => setAdminTab("shipments")}
              >
                <span>View All Bookings</span>
                <ArrowRightIcon size={14} />
              </button>
            </div>

            {pendingShipments.length === 0 ? (
              <div className="empty-state-box">
                All shipment requests have been reviewed. No pending authorizations in queue.
              </div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Booking</th>
                      <th>Shipper</th>
                      <th>Route Selected</th>
                      <th>Lane &amp; Volume</th>
                      <th className="num-col">Quoted Price</th>
                      <th className="num-col">Internal Cost</th>
                      <th className="num-col">Profit &amp; Margin</th>
                      <th>Decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingShipments.map((s) => (
                      <tr key={s.id}>
                        <td className="mono-num"><strong>#{s.id}</strong></td>
                        <td>
                          <div><strong>{s.userName}</strong></div>
                          <div className="table-muted-sub">{s.userEmail}</div>
                        </td>
                        <td>
                          <span className="route-code-pill">{s.recommendedRoute || "N/A"}</span>
                          <div className="table-muted-sub">{s.routeLabel || "Recommended Route"}</div>
                        </td>
                        <td>
                          <div className="lane-cell">
                            <strong>{s.origin}</strong>
                            <ArrowRightIcon size={13} />
                            <strong>{s.destination}</strong>
                          </div>
                          <div className="table-muted-sub">{s.cargoType} · {s.containers} TEU</div>
                        </td>
                        <td className="num-col mono-num"><strong>${formatUsd(s.estimatedCost)}</strong></td>
                        <td className="num-col mono-num">${formatUsd(s.internalCost)}</td>
                        <td className="num-col">
                          <div className="profit-cell mono-num">+${formatUsd(s.profitAmount)}</div>
                          <div className="margin-badge mono-num">{Number(s.marginPercent || 0).toFixed(2)}%</div>
                        </td>
                        <td>
                          <div className="action-btn-group">
                            <button
                              type="button"
                              className="btn-approve"
                              onClick={() => handleUpdateShipmentStatus(s.id, "Approved")}
                            >
                              <CheckIcon size={14} />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              className="btn-reject"
                              onClick={() => handleUpdateShipmentStatus(s.id, "Cancelled")}
                            >
                              <CloseIcon size={14} />
                              <span>Reject</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: SHIPMENT BOOKINGS (FULL PROFIT & MARGIN VISIBILITY) */}
      {adminTab === "shipments" && (
        <div className="admin-panel-view reveal-up">
          <section className="surface-card">
            <div className="surface-header wrap-header">
              <div className="surface-title-group">
                <span className="surface-icon-badge">
                  <ContainerIcon size={18} />
                </span>
                <div>
                  <h2>Customer Shipment Bookings</h2>
                  <p className="surface-sub">Complete dispatch ledger with quoted revenue, internal cost, profit, and margin</p>
                </div>
              </div>

              <div className="filter-pills">
                {["all", "Pending", "Approved", "In Transit", "Delivered", "Cancelled"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`filter-pill-btn ${shipmentFilterStatus.toLowerCase() === st.toLowerCase() ? "active" : ""}`}
                    onClick={() => setShipmentFilterStatus(st)}
                  >
                    {st === "all" ? "All" : st}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Shipper</th>
                    <th>Trade Lane</th>
                    <th>Chosen Route</th>
                    <th>Cargo</th>
                    <th className="num-col">Customer Quote</th>
                    <th className="num-col">Internal Cost</th>
                    <th className="num-col">Profit</th>
                    <th className="num-col">Margin %</th>
                    <th>Status</th>
                    <th>Dispatch</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdminShipments.length === 0 ? (
                    <tr>
                      <td colSpan="11" className="empty-table-cell">
                        No shipment bookings match the selected status filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAdminShipments.map((s) => (
                      <tr key={s.id}>
                        <td className="mono-num"><strong>#{s.id}</strong></td>
                        <td>
                          <div><strong>{s.userName}</strong></div>
                          <div className="table-muted-sub">{s.userEmail}</div>
                          {s.specialInstructions && (
                            <div className="table-note-sub" title={s.specialInstructions}>
                              {s.specialInstructions}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="lane-cell">
                            <strong>{s.origin}</strong>
                            <ArrowRightIcon size={13} />
                            <strong>{s.destination}</strong>
                          </div>
                        </td>
                        <td>
                          <span className="route-code-pill">{s.recommendedRoute || "N/A"}</span>
                          <div className="table-muted-sub">
                            {s.routeLabel || "Recommended"} · {s.transitDays}d
                          </div>
                        </td>
                        <td>
                          <div>{s.cargoType}</div>
                          <div className="table-muted-sub">{s.containers} TEU</div>
                        </td>
                        <td className="num-col mono-num">
                          <strong>${formatUsd(s.estimatedCost)}</strong>
                        </td>
                        <td className="num-col mono-num">${formatUsd(s.internalCost)}</td>
                        <td className="num-col mono-num profit-cell">+${formatUsd(s.profitAmount)}</td>
                        <td className="num-col">
                          <span className="margin-badge mono-num">
                            {Number(s.marginPercent || 0).toFixed(2)}%
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill status-${s.status?.toLowerCase().replace(" ", "-")}`}>
                            {s.status}
                          </span>
                        </td>
                        <td>
                          <select
                            className="inline-status-select"
                            value={s.status}
                            onChange={(e) => handleUpdateShipmentStatus(s.id, e.target.value)}
                            aria-label={`Update status for shipment ${s.id}`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="In Transit">In Transit</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: ADMIN PROFIT & MARGIN ANALYZER (PER-LANE RECOMMENDED + ALT 1 + ALT 2) */}
      {adminTab === "margins" && (
        <div className="admin-panel-view reveal-up">
          <section className="surface-card">
            <div className="surface-header">
              <div className="surface-title-group">
                <span className="surface-icon-badge">
                  <CompassIcon size={18} />
                </span>
                <div>
                  <h2>Optimized Routes &amp; Rate Analysis</h2>
                  <p className="surface-sub">
                    Compare the recommended sailing and alternatives, review customer rates, and inspect internal margins without creating a booking.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleRunAdminSimulation} className="quote-form">
              <div className="quote-form-grid">
                <div className="field-block">
                  <label className="field-label" htmlFor="sim-origin">Origin Port</label>
                  <select
                    id="sim-origin"
                    className="field-input"
                    value={simOrigin}
                    onChange={(e) => handleSimOriginChange(e.target.value)}
                  >
                    {originsList.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="field-block">
                  <label className="field-label" htmlFor="sim-dest">Destination Port</label>
                  <select
                    id="sim-dest"
                    className="field-input"
                    value={simDest}
                    onChange={(e) => setSimDest(e.target.value)}
                  >
                    {simDests.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="field-block">
                  <label className="field-label" htmlFor="sim-cargo">Cargo Type</label>
                  <select
                    id="sim-cargo"
                    className="field-input"
                    value={simCargo}
                    onChange={(e) => setSimCargo(e.target.value)}
                  >
                    {cargoTypesList.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="field-block">
                  <label className="field-label" htmlFor="sim-teu">Containers (TEU)</label>
                  <input
                    id="sim-teu"
                    type="number"
                    min="1"
                    max="5000"
                    className="field-input mono-input"
                    value={simContainers}
                    onChange={(e) => setSimContainers(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  />
                </div>
              </div>

              <div className="form-actions-bar">
                <button type="submit" className="btn-primary-solid" disabled={simLoading}>
                  <span>{simLoading ? "Analyzing Routes..." : "Analyze Routes & Rates"}</span>
                  <ArrowRightIcon size={16} />
                </button>
              </div>
            </form>

            {simError && (
              <div className="status-banner error" style={{ marginTop: "1rem" }}>
                <span className="status-banner-icon"><AlertIcon size={16} /></span>
                <span>{simError}</span>
              </div>
            )}

            {simResult && simResult.route_options?.length > 0 && (
              <div className="admin-margin-grid">
                {simResult.route_options.map((opt) => {
                  const fin = opt.admin_financials;
                  return (
                    <div key={opt.route_id} className="admin-margin-card">
                      <div className="route-card-top">
                        <span className={`route-rank-badge rank-${opt.rank}`}>{opt.label}</span>
                        <span className="route-code-mono">{opt.route_id}</span>
                      </div>

                      <div className="route-card-stats admin-route-stats">
                        <div className="route-stat">
                          <span className="stat-lbl">Transit</span>
                          <span className="stat-val mono-num">{opt.transit_days} days</span>
                        </div>
                        <div className="route-stat">
                          <span className="stat-lbl">Distance</span>
                          <span className="stat-val mono-num">
                            {Number(opt.distance_nm).toLocaleString()} NM
                          </span>
                        </div>
                        <div className="route-stat">
                          <span className="stat-lbl">Transfers</span>
                          <span className="stat-val">
                            {opt.transshipments === 0
                              ? "Direct"
                              : `${opt.transshipments} stop${opt.transshipments > 1 ? "s" : ""}`}
                          </span>
                        </div>
                        <div className="route-stat">
                          <span className="stat-lbl">Service</span>
                          <span className="stat-val">{opt.route_type}</span>
                        </div>
                      </div>

                      <div className="route-score-row admin-route-score">
                        <div className="score-label-line">
                          <span>Routing Score</span>
                          <span className="mono-num">{opt.route_score}/100</span>
                        </div>
                        <div className="score-track">
                          <div
                            className="score-fill"
                            style={{ width: `${Math.min(100, Math.max(8, opt.route_score))}%` }}
                          />
                        </div>
                      </div>

                      <div className="admin-rate-summary">
                        <div>
                          <span className="spec-lbl">Customer rate</span>
                          <div className="admin-customer-total mono-num">
                            ${formatUsd(opt.cost_breakdown.total_shipment_cost_usd)}
                          </div>
                        </div>
                        <span className="admin-rate-per-container mono-num">
                          ${formatUsd(opt.cost_breakdown.rate_per_container_usd)} / TEU
                        </span>
                      </div>

                      <CostBreakdownTable
                        breakdown={opt.cost_breakdown}
                        containers={simResult.shipment.containers}
                      />

                      <div className="admin-financials-label">Internal margin analysis</div>
                      <div className="admin-margin-headline">
                        <div>
                          <span className="spec-lbl">Gross Profit ({simResult.shipment.containers} TEU)</span>
                          <div className="profit-hero mono-num">+${formatUsd(fin?.total_profit_usd)}</div>
                        </div>
                        <span className="margin-pill-lg mono-num">
                          {Number(fin?.actual_margin_percent || 0).toFixed(2)}% Margin
                        </span>
                      </div>

                      <table className="mini-ledger">
                        <tbody>
                          <tr>
                            <td>Base Freight / TEU</td>
                            <td className="num-col mono-num">${formatUsd(fin?.base_freight_usd)}</td>
                          </tr>
                          <tr>
                            <td>Fuel + Port + Risk / TEU</td>
                            <td className="num-col mono-num">
                              ${formatUsd((fin?.fuel_surcharge_usd || 0) + (fin?.port_charge_usd || 0) + (fin?.risk_surcharge_usd || 0))}
                            </td>
                          </tr>
                          <tr>
                            <td>Operating Cost / TEU</td>
                            <td className="num-col mono-num">${formatUsd(fin?.operating_cost_usd)}</td>
                          </tr>
                          <tr>
                            <td>Demand Multiplier</td>
                            <td className="num-col mono-num">{fin?.demand_factor}x</td>
                          </tr>
                          <tr>
                            <td>Demand-Adjusted Cost / TEU</td>
                            <td className="num-col mono-num">${formatUsd(fin?.demand_adjusted_cost_usd)}</td>
                          </tr>
                          <tr>
                            <td>Target Margin</td>
                            <td className="num-col mono-num">{fin?.target_margin_percent}%</td>
                          </tr>
                          <tr className="total-row">
                            <td>Total Internal Cost</td>
                            <td className="num-col mono-num">${formatUsd(fin?.total_cost_usd)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: ROUTES & TARIFFS MANAGEMENT */}
      {adminTab === "routes" && (
        <div className="admin-panel-view reveal-up">
          <section className="surface-card">
            <div className="surface-header wrap-header">
              <div className="surface-title-group">
                <span className="surface-icon-badge">
                  <RouteIcon size={18} />
                </span>
                <div>
                  <h2>Network Routes &amp; Margin Schedule</h2>
                  <p className="surface-sub">Manage trade lanes in routes.csv and monitor per-TEU internal cost, selling rate, and margin</p>
                </div>
              </div>

              <div className="routes-toolbar">
                <div className="input-shell search-shell">
                  <span className="input-leading-icon">
                    <SearchIcon size={15} />
                  </span>
                  <input
                    type="text"
                    className="field-input has-leading compact"
                    placeholder="Filter by ID, port, service..."
                    value={routeSearchQuery}
                    onChange={(e) => setRouteSearchQuery(e.target.value)}
                  />
                </div>
                <button type="button" className="btn-primary-solid sm" onClick={openAddRouteModal}>
                  <PlusIcon size={15} />
                  <span>Add Route</span>
                </button>
              </div>
            </div>

            <div className="table-scroll tall">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Origin</th>
                    <th>Destination</th>
                    <th className="num-col">Distance</th>
                    <th className="num-col">Transit</th>
                    <th>Type</th>
                    <th className="num-col">Base Cost</th>
                    <th className="num-col">Adj. Cost</th>
                    <th className="num-col">Quote / TEU</th>
                    <th className="num-col">Profit / TEU</th>
                    <th className="num-col">Margin</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoutes.length === 0 ? (
                    <tr>
                      <td colSpan="12" className="empty-table-cell">
                        No routes match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredRoutes.map((r) => (
                      <tr key={r.route_id}>
                        <td><span className="route-code-pill">{r.route_id}</span></td>
                        <td><strong>{r.origin}</strong></td>
                        <td><strong>{r.destination}</strong></td>
                        <td className="num-col mono-num">{Number(r.distance_nm).toLocaleString()} NM</td>
                        <td className="num-col mono-num">{r.transit_days}d</td>
                        <td>
                          <span className={`service-pill type-${r.route_type?.toLowerCase()}`}>
                            {r.route_type}
                          </span>
                        </td>
                        <td className="num-col mono-num">${formatUsd(r.base_freight_usd)}</td>
                        <td className="num-col mono-num">${formatUsd(r.demand_adjusted_cost_usd)}</td>
                        <td className="num-col mono-num"><strong>${formatUsd(r.selling_price_per_container_usd)}</strong></td>
                        <td className="num-col mono-num profit-cell">+${formatUsd(r.profit_per_container_usd)}</td>
                        <td className="num-col">
                          <span className="margin-badge mono-num">
                            {Number(r.actual_margin_percent || r.target_margin_percent || 0).toFixed(1)}%
                          </span>
                        </td>
                        <td>
                          <div className="action-btn-group">
                            <button
                              type="button"
                              className="btn-icon-action"
                              onClick={() => openEditRouteModal(r)}
                              title="Edit route"
                              aria-label={`Edit route ${r.route_id}`}
                            >
                              <EditIcon size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon-action danger"
                              onClick={() => handleDeleteRoute(r.route_id, r.origin, r.destination)}
                              title="Delete route"
                              aria-label={`Delete route ${r.route_id}`}
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: REGISTERED SHIPPERS */}
      {adminTab === "users" && (
        <div className="admin-panel-view reveal-up">
          <section className="surface-card">
            <div className="surface-header">
              <div className="surface-title-group">
                <span className="surface-icon-badge">
                  <UsersIcon size={18} />
                </span>
                <div>
                  <h2>Registered Accounts Directory</h2>
                  <p className="surface-sub">Verified shipper and administrator accounts</p>
                </div>
              </div>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Full Name</th>
                    <th>Role</th>
                    <th>Email</th>
                    <th>Mobile</th>
                    <th>Registered Address</th>
                  </tr>
                </thead>
                <tbody>
                  {registeredUsers.map((user) => (
                    <tr key={user.id || user.email}>
                      <td className="mono-num"><strong>#{user.id}</strong></td>
                      <td><strong>{user.firstName} {user.surname}</strong></td>
                      <td>
                        <span className={`role-badge ${user.role === "admin" ? "admin" : "shipper"}`}>
                          {user.role === "admin" ? "Administrator" : "Shipper"}
                        </span>
                      </td>
                      <td>{user.email}</td>
                      <td className="mono-num">{user.mobile}</td>
                      <td>{user.address}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ROUTE ADD / EDIT MODAL */}
      {isRouteModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="route-modal-title">
          <div className="modal-panel">
            <div className="modal-head">
              <div>
                <span className="eyebrow-muted">Network Configuration</span>
                <h3 id="route-modal-title">
                  {routeModalMode === "add" ? "Add Maritime Trade Route" : `Edit Route ${routeFormData.route_id}`}
                </h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsRouteModalOpen(false)}
                aria-label="Close modal"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            {routeModalMessage.text && (
              <div className={`status-banner ${routeModalMessage.type}`} style={{ margin: "1rem 1.5rem 0" }}>
                <span className="status-banner-icon">
                  {routeModalMessage.type === "error" ? <AlertIcon size={16} /> : <CheckIcon size={16} />}
                </span>
                <span>{routeModalMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleRouteModalSubmit} className="modal-content">
              <div className="two-col-grid">
                <div className="field-block">
                  <label className="field-label" htmlFor="route-orig">Origin Port</label>
                  <input
                    id="route-orig"
                    type="text"
                    className="field-input"
                    placeholder="Chennai"
                    value={routeFormData.origin}
                    onChange={(e) => setRouteFormData({ ...routeFormData, origin: e.target.value })}
                    required
                  />
                </div>
                <div className="field-block">
                  <label className="field-label" htmlFor="route-dest">Destination Port</label>
                  <input
                    id="route-dest"
                    type="text"
                    className="field-input"
                    placeholder="Rotterdam"
                    value={routeFormData.destination}
                    onChange={(e) => setRouteFormData({ ...routeFormData, destination: e.target.value })}
                    required
                  />
                </div>
                <div className="field-block">
                  <label className="field-label" htmlFor="route-dist">Distance (NM)</label>
                  <input
                    id="route-dist"
                    type="number"
                    className="field-input mono-input"
                    value={routeFormData.distance_nm}
                    onChange={(e) =>
                      setRouteFormData({ ...routeFormData, distance_nm: parseInt(e.target.value, 10) || 0 })
                    }
                    required
                  />
                </div>
                <div className="field-block">
                  <label className="field-label" htmlFor="route-days">Transit Time (Days)</label>
                  <input
                    id="route-days"
                    type="number"
                    className="field-input mono-input"
                    value={routeFormData.transit_days}
                    onChange={(e) =>
                      setRouteFormData({ ...routeFormData, transit_days: parseInt(e.target.value, 10) || 0 })
                    }
                    required
                  />
                </div>
                <div className="field-block">
                  <label className="field-label" htmlFor="route-trans">Transshipments</label>
                  <input
                    id="route-trans"
                    type="number"
                    min="0"
                    max="5"
                    className="field-input mono-input"
                    value={routeFormData.transshipments}
                    onChange={(e) =>
                      setRouteFormData({ ...routeFormData, transshipments: parseInt(e.target.value, 10) || 0 })
                    }
                    required
                  />
                </div>
                <div className="field-block">
                  <label className="field-label" htmlFor="route-type">Route Type</label>
                  <select
                    id="route-type"
                    className="field-input"
                    value={routeFormData.route_type}
                    onChange={(e) => setRouteFormData({ ...routeFormData, route_type: e.target.value })}
                  >
                    <option value="Standard">Standard</option>
                    <option value="Alternative">Alternative</option>
                    <option value="Express">Express</option>
                  </select>
                </div>
              </div>

              <div className="field-block">
                <label className="field-label" htmlFor="route-freight">Base Freight Rate per TEU ($ USD)</label>
                <input
                  id="route-freight"
                  type="number"
                  step="0.01"
                  className="field-input mono-input"
                  value={routeFormData.base_freight_usd}
                  onChange={(e) =>
                    setRouteFormData({ ...routeFormData, base_freight_usd: parseFloat(e.target.value) || 0 })
                  }
                  required
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary-outline" onClick={() => setIsRouteModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-solid">
                  {routeModalMode === "add" ? "Save Route" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
