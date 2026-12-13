import { useState, useEffect } from "react";
import { API_BASE_URL, generateQuotation } from "./services/routeApi";
import AuthView from "./components/AuthView";
import ShipperPortal from "./components/ShipperPortal";
import AdminPortal from "./components/AdminPortal";
import { AnchorMark, ShieldIcon } from "./components/Icons";
import "./App.css";

const DEFAULT_CARGO_TYPES = [
  "Dry Container (General)",
  "Refrigerated (Reefer)",
  "Hazardous Cargo (DG)",
  "Liquid Bulk / ISO Tank",
  "Breakbulk & Special",
];

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("maritime_current_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [authMode, setAuthMode] = useState("login");

  const [signUpData, setSignUpData] = useState({
    firstName: "",
    surname: "",
    mobile: "",
    email: "",
    address: "",
    password: "",
    confirmPassword: "",
  });

  const [loginData, setLoginData] = useState({
    identifier: "",
    password: "",
  });

  const [forgotData, setForgotData] = useState({
    identifier: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [authMessage, setAuthMessage] = useState({ text: "", type: "" });
  const [registeredUsers, setRegisteredUsers] = useState([]);

  // Port options strictly from routes.csv
  const [originsList, setOriginsList] = useState([]);
  const [destinationsList, setDestinationsList] = useState([]);
  const [routesMap, setRoutesMap] = useState({});
  const [cargoTypesList, setCargoTypesList] = useState(DEFAULT_CARGO_TYPES);

  // Quotation form & route selection state
  const [formData, setFormData] = useState({
    origin: "",
    destination: "",
    cargo_type: "Dry Container (General)",
    containers: 1,
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [analysisError, setAnalysisError] = useState("");

  // Shipment Booking & Shipper Bookings State
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingNotes, setBookingNotes] = useState("");
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [bookingFeedback, setBookingFeedback] = useState({ text: "", type: "" });
  const [myShipments, setMyShipments] = useState([]);

  // Admin Panel State
  const [adminTab, setAdminTab] = useState("dashboard");
  const [adminStats, setAdminStats] = useState(null);
  const [adminShipments, setAdminShipments] = useState([]);
  const [shipmentFilterStatus, setShipmentFilterStatus] = useState("all");
  const [adminRoutes, setAdminRoutes] = useState([]);
  const [routeSearchQuery, setRouteSearchQuery] = useState("");

  // Admin Route Modal (Add / Edit)
  const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
  const [routeModalMode, setRouteModalMode] = useState("add");
  const [routeFormData, setRouteFormData] = useState({
    route_id: "",
    origin: "",
    destination: "",
    distance_nm: 5000,
    transit_days: 15,
    transshipments: 0,
    route_type: "Standard",
    base_freight_usd: 1500,
  });
  const [routeModalMessage, setRouteModalMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    localStorage.removeItem("maritime_registered_users");
  }, []);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("maritime_current_user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("maritime_current_user");
    }
  }, [currentUser]);

  const fetchRouteOptions = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/routes/options`);
      if (res.ok) {
        const data = await res.json();
        if (data.status === "success") {
          const origins = data.origins || [];
          const map = data.routes_map || {};
          setOriginsList(origins);
          setRoutesMap(map);
          if (data.cargo_types?.length) setCargoTypesList(data.cargo_types);

          if (origins.length > 0) {
            const firstOrigin = origins[0];
            const connectedDests = map[firstOrigin] || [];
            setDestinationsList(connectedDests);
            setFormData((prev) => ({
              ...prev,
              origin: prev.origin && origins.includes(prev.origin) ? prev.origin : firstOrigin,
              destination:
                prev.destination && connectedDests.includes(prev.destination)
                  ? prev.destination
                  : connectedDests[0] || "",
            }));
          }
        }
      }
    } catch (err) {
      console.error("Backend route options offline:", err.message);
    }
  };

  useEffect(() => {
    fetchRouteOptions();
  }, []);

  const handleOriginChange = (newOrigin) => {
    const validDests = routesMap[newOrigin] || [];
    setDestinationsList(validDests);
    setFormData((prev) => ({
      ...prev,
      origin: newOrigin,
      destination: validDests.includes(prev.destination) ? prev.destination : validDests[0] || "",
    }));
  };

  const fetchMyShipments = async () => {
    if (!currentUser?.email) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/shipments/my?email=${encodeURIComponent(currentUser.email)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.status === "success") {
          setMyShipments(data.shipments || []);
        }
      }
    } catch (err) {
      console.error("Error fetching user shipments:", err.message);
    }
  };

  const fetchAdminData = async () => {
    if (currentUser?.role !== "admin") return;
    try {
      const [statsRes, shipRes, routesRes, usersRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/admin/dashboard-stats`),
        fetch(`${API_BASE_URL}/api/shipments/all`),
        fetch(`${API_BASE_URL}/api/admin/routes`),
        fetch(`${API_BASE_URL}/api/admin/users`),
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        if (statsData.status === "success") setAdminStats(statsData.stats);
      }
      if (shipRes.ok) {
        const shipData = await shipRes.json();
        if (shipData.status === "success") setAdminShipments(shipData.shipments || []);
      }
      if (routesRes.ok) {
        const routesData = await routesRes.json();
        if (routesData.status === "success") setAdminRoutes(routesData.routes || []);
      }
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        if (usersData.status === "success") setRegisteredUsers(usersData.users || []);
      }
    } catch (err) {
      console.error("Error fetching admin data:", err.message);
    }
  };

  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === "admin") {
        fetchAdminData();
      } else {
        fetchMyShipments();
      }
    }
  }, [currentUser]);

  // ----------------- Authentication Handlers ----------------- //

  const handleSignUp = async (e) => {
    e.preventDefault();
    setAuthMessage({ text: "", type: "" });

    const { firstName, surname, mobile, email, address, password, confirmPassword } = signUpData;
    if (!firstName.trim() || !surname.trim() || !mobile.trim() || !email.trim() || !address.trim() || !password) {
      setAuthMessage({ text: "Please complete all required registration fields.", type: "error" });
      return;
    }

    if (password !== confirmPassword) {
      setAuthMessage({ text: "Passwords do not match.", type: "error" });
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          surname: surname.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          address: address.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (data.status === "success") {
        setCurrentUser(data.user);
        setAuthMessage({ text: "", type: "" });
        setSignUpData({
          firstName: "",
          surname: "",
          mobile: "",
          email: "",
          address: "",
          password: "",
          confirmPassword: "",
        });
      } else {
        setAuthMessage({ text: data.message || "Registration failed.", type: "error" });
      }
    } catch {
      setAuthMessage({
        text: `Unable to reach authentication server at ${API_BASE_URL}. Please verify the backend is running.`,
        type: "error",
      });
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthMessage({ text: "", type: "" });

    const { identifier, password } = loginData;
    if (!identifier.trim() || !password) {
      setAuthMessage({ text: "Please enter your email or mobile number and password.", type: "error" });
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (data.status === "success") {
        setCurrentUser(data.user);
        setAuthMessage({ text: "", type: "" });
        setLoginData({ identifier: "", password: "" });
      } else {
        setAuthMessage({ text: data.message || "Invalid credentials.", type: "error" });
      }
    } catch {
      setAuthMessage({
        text: `Unable to reach authentication server at ${API_BASE_URL}. Please verify the backend is running.`,
        type: "error",
      });
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setAuthMessage({ text: "", type: "" });

    if (!forgotData.identifier.trim() || !forgotData.newPassword.trim()) {
      setAuthMessage({ text: "Please enter your email or mobile number and new password.", type: "error" });
      return;
    }

    if (forgotData.newPassword !== forgotData.confirmPassword) {
      setAuthMessage({ text: "New passwords do not match.", type: "error" });
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: forgotData.identifier.trim(),
          newPassword: forgotData.newPassword,
        }),
      });

      const data = await res.json();
      if (data.status === "success") {
        setAuthMessage({ text: data.message, type: "success" });
        setForgotData({ identifier: "", newPassword: "", confirmPassword: "" });
        setTimeout(() => {
          setAuthMode("login");
          setAuthMessage({ text: "Password updated. You may now sign in.", type: "success" });
        }, 1600);
      } else {
        setAuthMessage({ text: data.message || "Password reset failed.", type: "error" });
      }
    } catch {
      setAuthMessage({ text: "Network error connecting to password reset service.", type: "error" });
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAnalysisResult(null);
    setSelectedRouteId(null);
    setAnalysisError("");
    setMyShipments([]);
  };

  // ----------------- Route Analysis & Booking ----------------- //

  const handleAnalyzeRoute = async (e) => {
    e.preventDefault();
    setIsAnalyzing(true);
    setAnalysisError("");
    setAnalysisResult(null);
    setSelectedRouteId(null);
    setBookingFeedback({ text: "", type: "" });

    const payload = {
      origin: formData.origin,
      destination: formData.destination,
      cargo_type: formData.cargo_type,
      containers: parseInt(formData.containers, 10) || 1,
    };

    try {
      const data = await generateQuotation(payload);
      if (data.status === "success") {
        setAnalysisResult(data);
        const firstOption = data.route_options?.[0];
        if (firstOption) {
          setSelectedRouteId(firstOption.route_id);
        }
      } else {
        setAnalysisError(data.message || "No available shipping route found for the selected port pair.");
      }
    } catch {
      setAnalysisError(
        `Unable to reach quotation service at ${API_BASE_URL}. Please verify the FastAPI backend is running.`
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleBookShipmentSubmit = async (e) => {
    e.preventDefault();
    if (!analysisResult) return;

    const options = analysisResult.route_options || [];
    const chosenRoute = options.find((r) => r.route_id === selectedRouteId) || options[0];
    if (!chosenRoute) return;

    setIsSubmittingBooking(true);
    setBookingFeedback({ text: "", type: "" });

    const payload = {
      userId: currentUser?.id,
      userName: `${currentUser?.firstName || ""} ${currentUser?.surname || ""}`.trim() || "Shipper",
      userEmail: currentUser?.email,
      origin: analysisResult.shipment.origin,
      destination: analysisResult.shipment.destination,
      cargoType: analysisResult.shipment.cargo_type,
      containers: analysisResult.shipment.containers,
      recommendedRoute: chosenRoute.route_id,
      routeLabel: chosenRoute.label,
      transitDays: chosenRoute.transit_days,
      estimatedCost: chosenRoute.cost_breakdown.total_shipment_cost_usd,
      specialInstructions: bookingNotes,
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/shipments/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.status === "success") {
        setBookingFeedback({ text: data.message, type: "success" });
        setBookingNotes("");
        fetchMyShipments();
        setTimeout(() => setIsBookingModalOpen(false), 1600);
      } else {
        setBookingFeedback({ text: data.message || "Booking failed.", type: "error" });
      }
    } catch {
      setBookingFeedback({ text: "Error connecting to shipment booking service.", type: "error" });
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  // ----------------- Admin Operations ----------------- //

  const handleUpdateShipmentStatus = async (shipmentId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/shipments/${shipmentId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.status === "success") {
        fetchAdminData();
      }
    } catch (err) {
      alert("Failed to update shipment status: " + err.message);
    }
  };

  const openAddRouteModal = () => {
    setRouteModalMode("add");
    setRouteFormData({
      route_id: "",
      origin: originsList[0] || "Chennai",
      destination: destinationsList[0] || "Rotterdam",
      distance_nm: 6500,
      transit_days: 20,
      transshipments: 1,
      route_type: "Standard",
      base_freight_usd: 1750,
    });
    setRouteModalMessage({ text: "", type: "" });
    setIsRouteModalOpen(true);
  };

  const openEditRouteModal = (route) => {
    setRouteModalMode("edit");
    setRouteFormData({
      route_id: route.route_id,
      origin: route.origin,
      destination: route.destination,
      distance_nm: route.distance_nm,
      transit_days: route.transit_days,
      transshipments: route.transshipments,
      route_type: route.route_type,
      base_freight_usd: route.base_freight_usd,
    });
    setRouteModalMessage({ text: "", type: "" });
    setIsRouteModalOpen(true);
  };

  const handleRouteModalSubmit = async (e) => {
    e.preventDefault();
    setRouteModalMessage({ text: "", type: "" });

    const isAdd = routeModalMode === "add";
    const url = isAdd
      ? `${API_BASE_URL}/api/admin/routes`
      : `${API_BASE_URL}/api/admin/routes/${routeFormData.route_id}`;
    const method = isAdd ? "POST" : "PUT";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(routeFormData),
      });
      const data = await res.json();
      if (data.status === "success") {
        setRouteModalMessage({ text: data.message, type: "success" });
        fetchAdminData();
        fetchRouteOptions();
        setTimeout(() => setIsRouteModalOpen(false), 1200);
      } else {
        setRouteModalMessage({ text: data.message || "Operation failed", type: "error" });
      }
    } catch (err) {
      setRouteModalMessage({ text: "Error connecting to routes service: " + err.message, type: "error" });
    }
  };

  const handleDeleteRoute = async (routeId, origin, dest) => {
    if (!window.confirm(`Delete route ${routeId} (${origin} to ${dest}) from routes.csv?`)) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/routes/${routeId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.status === "success") {
        fetchAdminData();
        fetchRouteOptions();
      } else {
        alert(data.message || "Could not delete route.");
      }
    } catch (err) {
      alert("Error deleting route: " + err.message);
    }
  };

  if (!currentUser) {
    return (
      <AuthView
        authMode={authMode}
        setAuthMode={setAuthMode}
        authMessage={authMessage}
        setAuthMessage={setAuthMessage}
        loginData={loginData}
        setLoginData={setLoginData}
        signUpData={signUpData}
        setSignUpData={setSignUpData}
        forgotData={forgotData}
        setForgotData={setForgotData}
        handleLogin={handleLogin}
        handleSignUp={handleSignUp}
        handleForgotPassword={handleForgotPassword}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="top-navbar">
        <div className="navbar-inner">
          <div className="brand-lockup">
            <span className="brand-mark-box">
              <AnchorMark size={20} />
            </span>
            <div>
              <div className="brand-name">Meridian Maritime</div>
              <div className="brand-tag">
                {currentUser.role === "admin"
                  ? "Port Operations & Brokerage Administration"
                  : "Ocean Freight Quotation & Route Desk"}
              </div>
            </div>
          </div>

          <div className="nav-right">
            <div className="user-chip">
              <div className={`user-initials ${currentUser.role === "admin" ? "is-admin" : ""}`}>
                {currentUser.role === "admin" ? (
                  <ShieldIcon size={15} />
                ) : (
                  currentUser.firstName ? currentUser.firstName.charAt(0).toUpperCase() : "U"
                )}
              </div>
              <div className="user-chip-meta">
                <span className="user-chip-name">
                  {currentUser.firstName} {currentUser.surname}
                </span>
                <span className={`user-chip-role ${currentUser.role === "admin" ? "admin" : ""}`}>
                  {currentUser.role === "admin" ? "Administrator" : "Customer Shipper"}
                </span>
              </div>
            </div>

            <button type="button" className="btn-sign-out" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {currentUser.role === "admin" ? (
        <AdminPortal
          adminTab={adminTab}
          setAdminTab={setAdminTab}
          adminStats={adminStats}
          adminShipments={adminShipments}
          shipmentFilterStatus={shipmentFilterStatus}
          setShipmentFilterStatus={setShipmentFilterStatus}
          handleUpdateShipmentStatus={handleUpdateShipmentStatus}
          adminRoutes={adminRoutes}
          routeSearchQuery={routeSearchQuery}
          setRouteSearchQuery={setRouteSearchQuery}
          openAddRouteModal={openAddRouteModal}
          openEditRouteModal={openEditRouteModal}
          handleDeleteRoute={handleDeleteRoute}
          registeredUsers={registeredUsers}
          isRouteModalOpen={isRouteModalOpen}
          setIsRouteModalOpen={setIsRouteModalOpen}
          routeModalMode={routeModalMode}
          routeFormData={routeFormData}
          setRouteFormData={setRouteFormData}
          routeModalMessage={routeModalMessage}
          handleRouteModalSubmit={handleRouteModalSubmit}
          originsList={originsList}
          routesMap={routesMap}
          cargoTypesList={cargoTypesList}
        />
      ) : (
        <ShipperPortal
          currentUser={currentUser}
          originsList={originsList}
          destinationsList={destinationsList}
          routesMap={routesMap}
          cargoTypesList={cargoTypesList}
          formData={formData}
          setFormData={setFormData}
          setDestinationsList={setDestinationsList}
          handleOriginChange={handleOriginChange}
          handleAnalyzeRoute={handleAnalyzeRoute}
          isAnalyzing={isAnalyzing}
          analysisError={analysisError}
          setAnalysisError={setAnalysisError}
          analysisResult={analysisResult}
          setAnalysisResult={setAnalysisResult}
          selectedRouteId={selectedRouteId}
          setSelectedRouteId={setSelectedRouteId}
          isBookingModalOpen={isBookingModalOpen}
          setIsBookingModalOpen={setIsBookingModalOpen}
          bookingNotes={bookingNotes}
          setBookingNotes={setBookingNotes}
          bookingFeedback={bookingFeedback}
          setBookingFeedback={setBookingFeedback}
          isSubmittingBooking={isSubmittingBooking}
          handleBookShipmentSubmit={handleBookShipmentSubmit}
          myShipments={myShipments}
          fetchMyShipments={fetchMyShipments}
        />
      )}
    </div>
  );
}

export default App;
