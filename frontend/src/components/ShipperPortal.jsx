import { useState } from "react";
import {
  CompassIcon,
  RouteIcon,
  ShipIcon,
  ClockIcon,
  CheckIcon,
  AlertIcon,
  ArrowRightIcon,
  RefreshIcon,
  CloseIcon,
  ReceiptIcon,
  ContainerIcon,
} from "./Icons";
import CostBreakdownTable from "./CostBreakdownTable";

function formatUsd(amount) {
  return Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ShipperPortal({
  currentUser,
  originsList,
  destinationsList,
  routesMap,
  cargoTypesList,
  formData,
  setFormData,
  setDestinationsList,
  handleOriginChange,
  handleAnalyzeRoute,
  isAnalyzing,
  analysisError,
  setAnalysisError,
  analysisResult,
  setAnalysisResult,
  selectedRouteId,
  setSelectedRouteId,
  isBookingModalOpen,
  setIsBookingModalOpen,
  bookingNotes,
  setBookingNotes,
  bookingFeedback,
  setBookingFeedback,
  isSubmittingBooking,
  handleBookShipmentSubmit,
  myShipments,
  fetchMyShipments,
}) {
  const [inspectShipment, setInspectShipment] = useState(null);

  const routeOptions = (analysisResult?.route_options || []).slice(0, 3);
  const selectedRoute =
    routeOptions.find((opt) => opt.route_id === selectedRouteId) || routeOptions[0] || null;

  return (
    <main className="workspace-container">
      {/* Header Summary */}
      <section className="workspace-header-card fade-in-up">
        <div className="workspace-header-main">
          <span className="section-eyebrow">Meridian Route Desk</span>
          <h1>Move cargo with confidence.</h1>
          <p>
            Compare the recommended sailing with up to two alternatives. Review the full
            freight breakdown, then choose the route that fits your schedule and budget.
          </p>
          <div className="hero-assurance">
            <span className="hero-assurance-rule" aria-hidden="true" />
            <span>Clear route choices. Itemized customer pricing.</span>
          </div>
        </div>
        <div className="account-summary-strip">
          <div className="account-strip-item">
            <span className="strip-label">Registered Contact</span>
            <span className="strip-value">
              {currentUser.mobile} &middot; {currentUser.email}
            </span>
          </div>
          <div className="account-strip-item">
            <span className="strip-label">Port Facility</span>
            <span className="strip-value">{currentUser.address}</span>
          </div>
        </div>
      </section>

      {/* Route & Cargo Form */}
      <section className="panel-card fade-in-up delay-1">
        <div className="panel-header">
          <div className="panel-title-group">
            <span className="panel-icon-badge">
              <CompassIcon size={18} />
            </span>
            <div>
              <h2>Shipment Specifications</h2>
              <p className="panel-subtitle">
                Add your cargo details to compare available sailings and quoted costs.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleAnalyzeRoute}>
          <div className="quote-form-grid">
            <div className="field-block">
              <label className="field-label" htmlFor="quote-origin">
                Origin Port (POL)
              </label>
              <select
                id="quote-origin"
                className="field-input"
                value={formData.origin}
                onChange={(e) => handleOriginChange(e.target.value)}
                required
              >
                {originsList.map((port) => (
                  <option key={port} value={port}>
                    {port}
                  </option>
                ))}
              </select>
              <span className="field-hint">{originsList.length} departure ports active</span>
            </div>

            <div className="field-block">
              <label className="field-label" htmlFor="quote-destination">
                Destination Port (POD)
              </label>
              <select
                id="quote-destination"
                className="field-input"
                value={formData.destination}
                onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                required
              >
                {destinationsList.map((port) => (
                  <option key={port} value={port}>
                    {port}
                  </option>
                ))}
              </select>
              <span className="field-hint">
                {destinationsList.length} connected ports from {formData.origin || "origin"}
              </span>
            </div>

            <div className="field-block">
              <label className="field-label" htmlFor="quote-cargo">
                Cargo Classification
              </label>
              <select
                id="quote-cargo"
                className="field-input"
                value={formData.cargo_type}
                onChange={(e) => setFormData({ ...formData, cargo_type: e.target.value })}
                required
              >
                {cargoTypesList.map((cargo) => (
                  <option key={cargo} value={cargo}>
                    {cargo}
                  </option>
                ))}
              </select>
              <span className="field-hint">Container handling profile</span>
            </div>

            <div className="field-block">
              <label className="field-label" htmlFor="quote-containers">
                Container Volume (TEU)
              </label>
              <input
                id="quote-containers"
                type="number"
                min="1"
                max="5000"
                className="field-input mono"
                value={formData.containers}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    containers: Math.max(1, parseInt(e.target.value, 10) || 1),
                  })
                }
                required
              />
              <span className="field-hint">20-foot equivalent units</span>
            </div>
          </div>

          <div className="form-actions-bar">
            <button
              type="button"
              className="btn-secondary-outline"
              onClick={() => {
                if (originsList.length > 0) {
                  const firstOrig = originsList[0];
                  const dests = routesMap[firstOrig] || [];
                  setDestinationsList(dests);
                  setFormData({
                    origin: firstOrig,
                    destination: dests[0] || "",
                    cargo_type: cargoTypesList[0],
                    containers: 1,
                  });
                }
                setAnalysisResult(null);
                setSelectedRouteId(null);
                setAnalysisError("");
              }}
            >
              Reset Fields
            </button>

            <button type="submit" className="btn-primary-solid" disabled={isAnalyzing}>
              {isAnalyzing ? (
                <>
                  <span className="btn-spinner" />
                  <span>Evaluating Sea Lanes...</span>
                </>
              ) : (
                <>
                  <RouteIcon size={16} />
                  <span>Compare Routes &amp; Costs</span>
                </>
              )}
            </button>
          </div>
        </form>

        {analysisError && (
          <div className="status-banner error" style={{ marginTop: "1.25rem", marginBottom: 0 }}>
            <AlertIcon size={16} />
            <span>{analysisError}</span>
          </div>
        )}

        {/* Loading Shimmer */}
        {isAnalyzing && (
          <div className="analysis-skeleton" aria-hidden="true">
            <div className="skeleton-row">
              <div className="skeleton-card shimmer" />
              <div className="skeleton-card shimmer" />
              <div className="skeleton-card shimmer" />
            </div>
          </div>
        )}

        {/* Route Comparison & Selection */}
        {!isAnalyzing && analysisResult && routeOptions.length > 0 && (
          <div className="quote-results-section fade-in-up">
            <div className="results-section-top">
              <div>
                <span className="section-eyebrow">Step 2 &mdash; Select Routing Option</span>
                <h3>
                  Available Routes: {analysisResult.shipment.origin} to{" "}
                  {analysisResult.shipment.destination}
                </h3>
                <p className="results-intro">
                  Select a route to see its itinerary and complete customer cost breakdown.
                </p>
              </div>
              <div className="lane-pill-summary">
                <ContainerIcon size={15} />
                <span>
                  {analysisResult.shipment.containers} TEU &middot;{" "}
                  {analysisResult.shipment.cargo_type}
                </span>
              </div>
            </div>

            <div className="route-options-grid" role="group" aria-label="Available shipping routes">
              {routeOptions.map((option, index) => {
                const isSelected = selectedRoute?.route_id === option.route_id;
                const isRecommended = option.rank === 1;
                return (
                  <button
                    key={option.route_id}
                    type="button"
                    className={`route-option-card ${isSelected ? "selected" : ""} stagger-${index + 1}`}
                    onClick={() => setSelectedRouteId(option.route_id)}
                    aria-pressed={isSelected}
                    aria-label={`${option.label}: $${formatUsd(option.cost_breakdown.total_shipment_cost_usd)} total, ${option.transit_days} days`}
                  >
                    <div className="route-card-top">
                      <span
                        className={`route-rank-pill ${isRecommended ? "pill-primary" : "pill-alt"}`}
                      >
                        {option.label}
                      </span>
                      <span className="route-code-mono">{option.route_id}</span>
                    </div>

                    <div className="route-card-price">
                      <span className="price-amount mono">
                        ${formatUsd(option.cost_breakdown.total_shipment_cost_usd)}
                      </span>
                      <span className="price-caption">
                        ${formatUsd(option.cost_breakdown.rate_per_container_usd)} / TEU &middot;{" "}
                        {analysisResult.shipment.containers} container(s)
                      </span>
                    </div>

                    <div className="route-card-stats">
                      <div className="route-stat">
                        <span className="stat-lbl">Transit</span>
                        <span className="stat-val mono">{option.transit_days} days</span>
                      </div>
                      <div className="route-stat">
                        <span className="stat-lbl">Distance</span>
                        <span className="stat-val mono">
                          {Number(option.distance_nm).toLocaleString()} NM
                        </span>
                      </div>
                      <div className="route-stat">
                        <span className="stat-lbl">Transfers</span>
                        <span className="stat-val">
                          {option.transshipments === 0
                            ? "Direct"
                            : `${option.transshipments} stop${option.transshipments > 1 ? "s" : ""}`}
                        </span>
                      </div>
                      <div className="route-stat">
                        <span className="stat-lbl">Class</span>
                        <span className="stat-val">{option.route_type}</span>
                      </div>
                    </div>

                    <div className="route-score-row">
                      <div className="score-label-line">
                        <span>Routing Score</span>
                        <span className="mono">{option.route_score}/100</span>
                      </div>
                      <div className="score-track">
                        <div
                          className="score-fill"
                          style={{ width: `${Math.min(100, Math.max(8, option.route_score))}%` }}
                        />
                      </div>
                    </div>

                    <div className="route-select-footer">
                      {isSelected ? (
                        <span className="selected-indicator">
                          <CheckIcon size={15} />
                          Selected for Quote
                        </span>
                      ) : (
                        <span className="unselected-indicator">Choose {option.label}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Route Voyage & Itemized Cost Breakdown */}
            {selectedRoute && (
              <div className="selected-route-detail-panel fade-in-up" key={selectedRoute.route_id}>
                <div className="selected-detail-header">
                  <div className="selected-detail-title">
                    <span className="route-code-badge">{selectedRoute.route_id}</span>
                    <div>
                      <h4>
                        {selectedRoute.label} &mdash; {selectedRoute.route_type} Service
                      </h4>
                      <p>
                        {analysisResult.shipment.origin} to {analysisResult.shipment.destination} &middot;{" "}
                        {selectedRoute.transit_days} days &middot;{" "}
                        {Number(selectedRoute.distance_nm).toLocaleString()} nautical miles
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-primary-solid"
                    onClick={() => {
                      setBookingFeedback({ text: "", type: "" });
                      setIsBookingModalOpen(true);
                    }}
                  >
                    <span>Book Route {selectedRoute.route_id}</span>
                    <ArrowRightIcon size={16} />
                  </button>
                </div>

                {/* Animated Sea-Lane Trajectory */}
                <div className="voyage-trajectory-bar">
                  <div className="voyage-port">
                    <span className="port-dot origin-dot" />
                    <div>
                      <div className="port-role">Departure</div>
                      <div className="port-name">{analysisResult.shipment.origin}</div>
                    </div>
                  </div>

                  <div className="voyage-track-middle">
                    <div className="voyage-track-line">
                      <span className="voyage-vessel-marker" aria-hidden="true">
                        <ShipIcon size={15} />
                      </span>
                    </div>
                    <div className="voyage-track-meta mono">
                      {selectedRoute.transit_days}d &middot;{" "}
                      {selectedRoute.transshipments === 0
                        ? "Direct Sailing"
                        : `${selectedRoute.transshipments} Transshipment`}
                    </div>
                  </div>

                  <div className="voyage-port align-right">
                    <div>
                      <div className="port-role">Discharge</div>
                      <div className="port-name">{analysisResult.shipment.destination}</div>
                    </div>
                    <span className="port-dot dest-dot" />
                  </div>
                </div>

                {/* Itemized Shipment Cost Breakdown */}
                <div className="breakdown-section-wrap">
                  <div className="breakdown-section-head">
                    <h5>
                      <ReceiptIcon size={16} />
                      <span>Shipment Cost Breakdown ({selectedRoute.route_id})</span>
                    </h5>
                    <span className="tariff-note">
                      All-inclusive customer freight tariff in USD
                    </span>
                  </div>
                  <CostBreakdownTable
                    breakdown={selectedRoute.cost_breakdown}
                    containers={analysisResult.shipment.containers}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Shipper's Consignment Bookings */}
      <section className="panel-card fade-in-up delay-2">
        <div className="panel-header">
          <div className="panel-title-group">
            <span className="panel-icon-badge">
              <ClockIcon size={18} />
            </span>
            <div>
              <h2>My Consignment Bookings</h2>
              <p className="panel-subtitle">
                Live authorization status and itemized freight totals for your shipments.
              </p>
            </div>
          </div>
          <button type="button" className="btn-secondary-outline" onClick={fetchMyShipments}>
            <RefreshIcon size={14} />
            <span>Refresh</span>
          </button>
        </div>

        {myShipments.length === 0 ? (
          <div className="empty-box">
            No shipment bookings recorded yet. Compare routes above and select{" "}
            <strong>Book Route</strong> to submit your first booking request.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Selected Route</th>
                  <th>Trade Lane</th>
                  <th>Cargo &amp; Volume</th>
                  <th>Transit</th>
                  <th className="num-col">Total Freight</th>
                  <th>Status</th>
                  <th className="num-col">Breakdown</th>
                </tr>
              </thead>
              <tbody>
                {myShipments.map((s) => (
                  <tr key={s.id}>
                    <td className="mono">
                      <strong>#{s.id}</strong>
                    </td>
                    <td>
                      <div className="route-cell-stack">
                        <span className="route-code-badge sm">{s.recommendedRoute || "N/A"}</span>
                        <span className="cell-sub">{s.routeLabel || "Recommended Route"}</span>
                      </div>
                    </td>
                    <td>
                      <span className="lane-inline">
                        {s.origin} <ArrowRightIcon size={13} /> {s.destination}
                      </span>
                    </td>
                    <td>
                      <div>{s.cargoType}</div>
                      <div className="cell-sub mono">{s.containers} TEU</div>
                    </td>
                    <td className="mono">{s.transitDays} days</td>
                    <td className="num-col mono">
                      <strong>${formatUsd(s.estimatedCost)}</strong>
                    </td>
                    <td>
                      <span
                        className={`status-pill status-${s.status?.toLowerCase().replace(" ", "-")}`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="num-col">
                      {s.costBreakdown ? (
                        <button
                          type="button"
                          className="btn-table-action"
                          onClick={() => setInspectShipment(s)}
                        >
                          View Charges
                        </button>
                      ) : (
                        <span className="cell-sub">Standard</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Booking Confirmation Modal */}
      {isBookingModalOpen && selectedRoute && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-dialog modal-animate">
            <div className="modal-head">
              <div>
                <h3>Confirm Shipment Booking</h3>
                <p className="modal-sub">
                  {selectedRoute.label} ({selectedRoute.route_id}) &middot;{" "}
                  {analysisResult.shipment.origin} to {analysisResult.shipment.destination}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsBookingModalOpen(false)}
                aria-label="Close modal"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="modal-content-body">
              {bookingFeedback.text && (
                <div className={`status-banner ${bookingFeedback.type}`}>
                  {bookingFeedback.type === "error" ? (
                    <AlertIcon size={16} />
                  ) : (
                    <CheckIcon size={16} />
                  )}
                  <span>{bookingFeedback.text}</span>
                </div>
              )}

              <div className="modal-route-summary">
                <div className="summary-pair">
                  <span>Selected Route</span>
                  <strong className="mono">
                    {selectedRoute.route_id} ({selectedRoute.label})
                  </strong>
                </div>
                <div className="summary-pair">
                  <span>Cargo &amp; Volume</span>
                  <strong>
                    {analysisResult.shipment.cargo_type} &middot;{" "}
                    {analysisResult.shipment.containers} TEU
                  </strong>
                </div>
                <div className="summary-pair">
                  <span>Voyage Duration</span>
                  <strong className="mono">{selectedRoute.transit_days} Days</strong>
                </div>
                <div className="summary-pair">
                  <span>Distance</span>
                  <strong className="mono">
                    {Number(selectedRoute.distance_nm).toLocaleString()} NM
                  </strong>
                </div>
              </div>

              <CostBreakdownTable
                breakdown={selectedRoute.cost_breakdown}
                containers={analysisResult.shipment.containers}
              />

              <form onSubmit={handleBookShipmentSubmit} style={{ marginTop: "1.25rem" }}>
                <div className="field-block">
                  <label className="field-label" htmlFor="booking-notes">
                    Special Handling Instructions (Optional)
                  </label>
                  <textarea
                    id="booking-notes"
                    className="field-input field-textarea"
                    rows="3"
                    placeholder="Customs clearance notes, temperature setpoints, or consignee references..."
                    value={bookingNotes}
                    onChange={(e) => setBookingNotes(e.target.value)}
                  />
                </div>

                <div className="modal-footer-actions">
                  <button
                    type="button"
                    className="btn-secondary-outline"
                    onClick={() => setIsBookingModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary-solid"
                    disabled={isSubmittingBooking}
                  >
                    {isSubmittingBooking ? "Submitting..." : "Confirm Booking Request"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Past Booking Breakdown Modal */}
      {inspectShipment && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-dialog modal-animate">
            <div className="modal-head">
              <div>
                <h3>Shipment #{inspectShipment.id} Cost Breakdown</h3>
                <p className="modal-sub">
                  Route {inspectShipment.recommendedRoute} ({inspectShipment.routeLabel}) &middot;{" "}
                  {inspectShipment.origin} to {inspectShipment.destination}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setInspectShipment(null)}
                aria-label="Close breakdown"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="modal-content-body">
              <CostBreakdownTable
                breakdown={inspectShipment.costBreakdown}
                containers={inspectShipment.containers}
              />
              {inspectShipment.specialInstructions && (
                <div className="notes-box">
                  <span className="strip-label">Handling Notes</span>
                  <p>{inspectShipment.specialInstructions}</p>
                </div>
              )}
              <div className="modal-footer-actions">
                <button
                  type="button"
                  className="btn-primary-solid"
                  onClick={() => setInspectShipment(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
