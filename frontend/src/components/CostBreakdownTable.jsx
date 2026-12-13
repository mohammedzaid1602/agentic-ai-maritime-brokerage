function formatUsd(amount) {
  return Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function CostBreakdownTable({ breakdown, containers }) {
  if (!breakdown) return null;
  const total = Number(breakdown.total_shipment_cost_usd) || 1;
  const oceanPct = Math.max(4, (breakdown.ocean_freight_total_usd / total) * 100);
  const fuelPct = Math.max(2, (breakdown.fuel_surcharge_total_usd / total) * 100);
  const portPct = Math.max(2, (breakdown.port_charges_total_usd / total) * 100);
  const riskPct = Math.max(2, 100 - oceanPct - fuelPct - portPct);

  const lineItems = [
    {
      label: "Base Ocean Freight",
      code: "OFC",
      perTeu: breakdown.ocean_freight_per_container_usd,
      total: breakdown.ocean_freight_total_usd,
      dotClass: "seg-ocean",
    },
    {
      label: "Bunker / Fuel Adjustment",
      code: "BAF",
      perTeu: breakdown.fuel_surcharge_per_container_usd,
      total: breakdown.fuel_surcharge_total_usd,
      dotClass: "seg-fuel",
    },
    {
      label: "Port & Terminal Handling",
      code: "THC",
      perTeu: breakdown.port_charges_per_container_usd,
      total: breakdown.port_charges_total_usd,
      dotClass: "seg-port",
    },
    {
      label: "Maritime Risk & Security Surcharge",
      code: "RSC",
      perTeu: breakdown.risk_surcharge_per_container_usd,
      total: breakdown.risk_surcharge_total_usd,
      dotClass: "seg-risk",
    },
  ];

  return (
    <div className="cost-breakdown-box">
      <div className="cost-proportion-bar" aria-hidden="true">
        <div className="cost-bar-seg seg-ocean" style={{ width: `${oceanPct}%` }} />
        <div className="cost-bar-seg seg-fuel" style={{ width: `${fuelPct}%` }} />
        <div className="cost-bar-seg seg-port" style={{ width: `${portPct}%` }} />
        <div className="cost-bar-seg seg-risk" style={{ width: `${riskPct}%` }} />
      </div>

      <table className="breakdown-table">
        <thead>
          <tr>
            <th>Freight Component</th>
            <th className="num-col">Per Container (TEU)</th>
            <th className="num-col">Total ({containers} TEU)</th>
          </tr>
        </thead>
        <tbody>
          {lineItems.map((item) => (
            <tr key={item.code}>
              <td>
                <span className={`legend-dot ${item.dotClass}`} />
                <span className="charge-name">{item.label}</span>
                <span className="charge-code">{item.code}</span>
              </td>
              <td className="num-col mono">${formatUsd(item.perTeu)}</td>
              <td className="num-col mono">${formatUsd(item.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="breakdown-total-row">
            <td>Total Shipment Cost (USD)</td>
            <td className="num-col mono">${formatUsd(breakdown.rate_per_container_usd)}</td>
            <td className="num-col mono total-amount">
              ${formatUsd(breakdown.total_shipment_cost_usd)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
