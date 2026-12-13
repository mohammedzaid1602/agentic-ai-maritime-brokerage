import { useState } from "react";
import {
  AnchorMark,
  MailIcon,
  LockIcon,
  EyeIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  AlertIcon,
  CheckIcon,
  ShieldIcon,
} from "./Icons";

export default function AuthView({
  authMode,
  setAuthMode,
  authMessage,
  setAuthMessage,
  loginData,
  setLoginData,
  signUpData,
  setSignUpData,
  forgotData,
  setForgotData,
  handleLogin,
  handleSignUp,
  handleForgotPassword,
}) {
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  return (
    <div className="auth-stage">
      <div className="auth-split-shell">
        {/* Left Editorial / Maritime Chart Panel */}
        <aside className="auth-editorial-panel">
          <div className="auth-grid-overlay" aria-hidden="true" />
          <div className="auth-editorial-top">
            <div className="auth-brand-row">
              <span className="auth-brand-mark">
                <AnchorMark size={20} />
              </span>
              <div>
                <div className="auth-brand-name">Meridian Maritime</div>
                <div className="auth-brand-sub">Global Freight Brokerage</div>
              </div>
            </div>

            <div className="auth-hero-copy">
              <span className="eyebrow-tag">Ocean Freight Desk</span>
              <h1>Precision routing and transparent port-to-port costing.</h1>
              <p>
                Compare certified sea lanes, evaluate alternative transshipment
                schedules, and book containerized cargo with itemized tariff clarity.
              </p>
            </div>
          </div>

          {/* Animated Sea-Lane Vector Graphic */}
          <div className="auth-sea-chart" aria-hidden="true">
            <svg viewBox="0 0 420 150" className="sea-chart-svg">
              <defs>
                <linearGradient id="laneStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.85" />
                </linearGradient>
              </defs>
              {/* Latitude / Longitude hairlines */}
              <line x1="0" y1="35" x2="420" y2="35" stroke="rgba(148,163,184,0.12)" strokeDasharray="3 5" />
              <line x1="0" y1="75" x2="420" y2="75" stroke="rgba(148,163,184,0.12)" strokeDasharray="3 5" />
              <line x1="0" y1="115" x2="420" y2="115" stroke="rgba(148,163,184,0.12)" strokeDasharray="3 5" />

              {/* Primary and alternative arcs */}
              <path
                d="M 38 112 Q 210 24 382 48"
                fill="none"
                stroke="rgba(148,163,184,0.22)"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
              <path
                d="M 38 112 Q 225 128 382 48"
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="1.25"
                strokeDasharray="3 5"
              />
              <path
                d="M 38 112 Q 195 48 382 48"
                fill="none"
                stroke="url(#laneStroke)"
                strokeWidth="2.2"
                className="sea-lane-animated"
              />

              {/* Port Nodes */}
              <circle cx="38" cy="112" r="5" fill="#0ea5e9" />
              <circle cx="38" cy="112" r="10" fill="none" stroke="#38bdf8" strokeOpacity="0.4" className="port-ring-pulse" />
              <circle cx="212" cy="56" r="3.5" fill="#94a3b8" />
              <circle cx="382" cy="48" r="5" fill="#2dd4bf" />
              <circle cx="382" cy="48" r="10" fill="none" stroke="#2dd4bf" strokeOpacity="0.4" className="port-ring-pulse" />
            </svg>

            <div className="auth-chart-metrics">
              <div className="chart-metric">
                <span className="chart-metric-val">500</span>
                <span className="chart-metric-lbl">Certified Lanes</span>
              </div>
              <div className="chart-metric">
                <span className="chart-metric-val">3-Way</span>
                <span className="chart-metric-lbl">Route Comparison</span>
              </div>
              <div className="chart-metric">
                <span className="chart-metric-val">TEU</span>
                <span className="chart-metric-lbl">Itemized Tariffs</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <section className="auth-form-panel">
          <div className="auth-panel-inner">
            <div className="auth-panel-header">
              <h2>
                {authMode === "login" && "Sign in to your account"}
                {authMode === "signup" && "Create shipper account"}
                {authMode === "forgot" && "Reset account password"}
              </h2>
              <p>
                {authMode === "login" && "Enter your registered email or mobile number to access the brokerage desk."}
                {authMode === "signup" && "Register a customer profile to request quotes and manage cargo bookings."}
                {authMode === "forgot" && "Verify your email or mobile number to set a new password."}
              </p>
            </div>

            {authMode !== "forgot" && (
              <div className="segmented-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === "login"}
                  className={`segmented-tab ${authMode === "login" ? "active" : ""}`}
                  onClick={() => {
                    setAuthMode("login");
                    setAuthMessage({ text: "", type: "" });
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === "signup"}
                  className={`segmented-tab ${authMode === "signup" ? "active" : ""}`}
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthMessage({ text: "", type: "" });
                  }}
                >
                  Create Account
                </button>
              </div>
            )}

            {authMessage.text && (
              <div className={`status-banner ${authMessage.type}`} role="alert">
                <span className="status-banner-icon">
                  {authMessage.type === "error" ? <AlertIcon size={16} /> : <CheckIcon size={16} />}
                </span>
                <span>{authMessage.text}</span>
              </div>
            )}

            {/* LOGIN FORM (No quick-demo test buttons) */}
            {authMode === "login" && (
              <form onSubmit={handleLogin} className="auth-form-stack auth-login-form">
                <div className="field-block">
                  <label className="field-label" htmlFor="login-identifier">
                    Email or Mobile Number
                  </label>
                  <div className="input-shell">
                    <span className="input-leading-icon">
                      <MailIcon size={16} />
                    </span>
                    <input
                      id="login-identifier"
                      type="text"
                      className="field-input has-leading"
                      placeholder="name@company.com or +91 98765 43210"
                      value={loginData.identifier}
                      onChange={(e) => setLoginData({ ...loginData, identifier: e.target.value })}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="field-block">
                  <div className="field-label-row">
                    <label className="field-label" htmlFor="login-password">
                      Password
                    </label>
                    <button
                      type="button"
                      className="text-action-btn"
                      onClick={() => {
                        setAuthMode("forgot");
                        setAuthMessage({ text: "", type: "" });
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="input-shell">
                    <span className="input-leading-icon">
                      <LockIcon size={16} />
                    </span>
                    <input
                      id="login-password"
                      type={showLoginPassword ? "text" : "password"}
                      className="field-input has-leading has-trailing"
                      placeholder="Enter your password"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      required
                    />
                    <button
                      type="button"
                      className="input-trailing-btn"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      aria-label={showLoginPassword ? "Hide password" : "Show password"}
                    >
                      <EyeIcon size={16} open={showLoginPassword} />
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn-primary-solid full-width">
                  <span>Sign In</span>
                  <ArrowRightIcon size={16} />
                </button>
              </form>
            )}

            {/* SIGN UP FORM */}
            {authMode === "signup" && (
              <form onSubmit={handleSignUp} className="auth-form-stack">
                <div className="info-callout">
                  <ShieldIcon size={16} className="info-callout-icon" />
                  <span>
                    Public registration provisions a Shipper account. Port Administrator access is managed internally.
                  </span>
                </div>

                <div className="two-col-grid">
                  <div className="field-block">
                    <label className="field-label" htmlFor="signup-first">First Name</label>
                    <input
                      id="signup-first"
                      type="text"
                      className="field-input"
                      placeholder="John"
                      value={signUpData.firstName}
                      onChange={(e) => setSignUpData({ ...signUpData, firstName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field-block">
                    <label className="field-label" htmlFor="signup-surname">Surname</label>
                    <input
                      id="signup-surname"
                      type="text"
                      className="field-input"
                      placeholder="Doe"
                      value={signUpData.surname}
                      onChange={(e) => setSignUpData({ ...signUpData, surname: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="two-col-grid">
                  <div className="field-block">
                    <label className="field-label" htmlFor="signup-mobile">Mobile Number</label>
                    <input
                      id="signup-mobile"
                      type="tel"
                      className="field-input"
                      placeholder="+91 98765 43210"
                      value={signUpData.mobile}
                      onChange={(e) => setSignUpData({ ...signUpData, mobile: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field-block">
                    <label className="field-label" htmlFor="signup-email">Work Email</label>
                    <input
                      id="signup-email"
                      type="email"
                      className="field-input"
                      placeholder="john.doe@company.com"
                      value={signUpData.email}
                      onChange={(e) => setSignUpData({ ...signUpData, email: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="field-block">
                  <label className="field-label" htmlFor="signup-address">Port Facility / Business Address</label>
                  <textarea
                    id="signup-address"
                    className="field-input field-textarea"
                    rows="2"
                    placeholder="Street, Port District, City, Postal Code"
                    value={signUpData.address}
                    onChange={(e) => setSignUpData({ ...signUpData, address: e.target.value })}
                    required
                  />
                </div>

                <div className="two-col-grid">
                  <div className="field-block">
                    <label className="field-label" htmlFor="signup-password">Password</label>
                    <div className="input-shell">
                      <input
                        id="signup-password"
                        type={showSignupPassword ? "text" : "password"}
                        className="field-input has-trailing"
                        placeholder="Create password"
                        value={signUpData.password}
                        onChange={(e) => setSignUpData({ ...signUpData, password: e.target.value })}
                        required
                      />
                      <button
                        type="button"
                        className="input-trailing-btn"
                        onClick={() => setShowSignupPassword((prev) => !prev)}
                        aria-label={showSignupPassword ? "Hide password" : "Show password"}
                      >
                        <EyeIcon size={16} open={showSignupPassword} />
                      </button>
                    </div>
                  </div>
                  <div className="field-block">
                    <label className="field-label" htmlFor="signup-confirm">Confirm Password</label>
                    <input
                      id="signup-confirm"
                      type={showSignupPassword ? "text" : "password"}
                      className="field-input"
                      placeholder="Repeat password"
                      value={signUpData.confirmPassword}
                      onChange={(e) => setSignUpData({ ...signUpData, confirmPassword: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary-solid full-width">
                  <span>Create Shipper Account</span>
                  <ArrowRightIcon size={16} />
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {authMode === "forgot" && (
              <form onSubmit={handleForgotPassword} className="auth-form-stack">
                <div className="field-block">
                  <label className="field-label" htmlFor="forgot-identifier">Registered Email or Mobile</label>
                  <div className="input-shell">
                    <span className="input-leading-icon">
                      <MailIcon size={16} />
                    </span>
                    <input
                      id="forgot-identifier"
                      type="text"
                      className="field-input has-leading"
                      placeholder="name@company.com or +91 98765 43210"
                      value={forgotData.identifier}
                      onChange={(e) => setForgotData({ ...forgotData, identifier: e.target.value })}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="field-block">
                  <label className="field-label" htmlFor="forgot-new">New Password</label>
                  <div className="input-shell">
                    <span className="input-leading-icon">
                      <LockIcon size={16} />
                    </span>
                    <input
                      id="forgot-new"
                      type="password"
                      className="field-input has-leading"
                      placeholder="Minimum 4 characters"
                      value={forgotData.newPassword}
                      onChange={(e) => setForgotData({ ...forgotData, newPassword: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="field-block">
                  <label className="field-label" htmlFor="forgot-confirm">Confirm New Password</label>
                  <div className="input-shell">
                    <span className="input-leading-icon">
                      <LockIcon size={16} />
                    </span>
                    <input
                      id="forgot-confirm"
                      type="password"
                      className="field-input has-leading"
                      placeholder="Re-enter new password"
                      value={forgotData.confirmPassword}
                      onChange={(e) => setForgotData({ ...forgotData, confirmPassword: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary-solid full-width">
                  <span>Update Password</span>
                  <ArrowRightIcon size={16} />
                </button>

                <button
                  type="button"
                  className="btn-ghost-back"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthMessage({ text: "", type: "" });
                  }}
                >
                  <ArrowLeftIcon size={15} />
                  <span>Back to Sign In</span>
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
