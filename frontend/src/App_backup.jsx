import { useState } from "react";
import "./App.css";

function App() {
  const initialForm = {
    amount: "",
    oldbalanceOrg: "",
    newbalanceOrig: "",
    oldbalanceDest: "",
    newbalanceDest: "",
  };

  const [formData, setFormData] = useState(initialForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleReset = () => {
    setFormData(initialForm);
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("http://127.0.0.1:8000/predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Number(formData.amount),
          oldbalanceOrg: Number(formData.oldbalanceOrg),
          newbalanceOrig: Number(formData.newbalanceOrig),
          oldbalanceDest: Number(formData.oldbalanceDest),
          newbalanceDest: Number(formData.newbalanceDest),
        }),
      });

      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }

      const data = await response.json();

      const riskLevel = data.risk_level || "Unknown";

      let probability = Number(
        String(data.fraud_probability || "0").replace("%", "")
      );

      // Backend कडून probability 0-1 मध्ये आली तर percentage मध्ये convert
      if (probability <= 1) {
        probability = probability * 100;
      }

      probability = Math.max(0, Math.min(100, probability));

      const formattedResult = {
        ...data,
        risk_level: riskLevel,
        fraud_probability: probability,
      };

      setResult(formattedResult);

      // Latest transaction history
      const transaction = {
        id: Date.now(),
        amount: Number(formData.amount),
        probability,
        riskLevel,
        prediction: data.fraud_prediction,
        time: new Date().toLocaleTimeString(),
      };

      setHistory((prev) => [transaction, ...prev].slice(0, 10));
    } catch (error) {
      console.error(error);

      setResult({
        error:
          "Backend se connection nahi ho pa raha. Please make sure FastAPI server is running.",
      });
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    setResult(null);
  };

  const totalTransactions = history.length;

  const lowRisk = history.filter(
    (item) => item.riskLevel.toLowerCase() === "low"
  ).length;

  const mediumRisk = history.filter(
    (item) => item.riskLevel.toLowerCase() === "medium"
  ).length;

  const highRisk = history.filter(
    (item) => item.riskLevel.toLowerCase() === "high"
  ).length;

  const getRiskClass = (risk) => {
    const value = String(risk).toLowerCase();

    if (value.includes("high")) return "high";
    if (value.includes("medium")) return "medium";
    if (value.includes("low")) return "low";

    return "medium";
  };

  const riskClass = result ? getRiskClass(result.risk_level) : "";

  const getRecommendation = (risk) => {
    if (risk === "high") {
      return {
        icon: "🚨",
        title: "Transaction requires attention",
        text:
          "This transaction shows a high fraud risk. Consider reviewing the transaction before processing.",
      };
    }

    if (risk === "medium") {
      return {
        icon: "⚠️",
        title: "Moderate risk detected",
        text:
          "This transaction has some suspicious characteristics. Additional verification is recommended.",
      };
    }

    return {
      icon: "✅",
      title: "Transaction appears safe",
      text:
        "The AI model has detected a relatively low fraud risk for this transaction.",
    };
  };

  return (
    <div className="app">
      {/* Background decoration */}
      <div className="background-circle circle-one"></div>
      <div className="background-circle circle-two"></div>

      <div className="container">
        {/* ================= HEADER ================= */}
        <div className="header">
          <div className="logo">🛡️</div>

          <div>
            <h1>AI Payment Risk Manager</h1>
            <p>
              Intelligent fraud detection powered by machine learning
            </p>
          </div>
        </div>

        {/* ================= STATUS ================= */}
        <div className="system-status">
          <span className="status-dot"></span>
          AI Risk Detection System Online
        </div>

        {/* ================= FORM CARD ================= */}
        <div className="card">
          <div className="card-title">
            <h2>Transaction Analysis</h2>
            <span>
              Enter transaction details to detect potential fraud
            </span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid">
              {/* Amount */}
              <div className="input-group">
                <label>Transaction Amount</label>

                <div className="input-wrapper">
                  <span>₹</span>

                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    placeholder="Enter amount"
                    min="0"
                    step="any"
                    required
                  />
                </div>
              </div>

              {/* Old Origin */}
              <div className="input-group">
                <label>Old Balance (Origin)</label>

                <input
                  type="number"
                  name="oldbalanceOrg"
                  value={formData.oldbalanceOrg}
                  onChange={handleChange}
                  placeholder="Enter old balance"
                  min="0"
                  step="any"
                  required
                />
              </div>

              {/* New Origin */}
              <div className="input-group">
                <label>New Balance (Origin)</label>

                <input
                  type="number"
                  name="newbalanceOrig"
                  value={formData.newbalanceOrig}
                  onChange={handleChange}
                  placeholder="Enter new balance"
                  min="0"
                  step="any"
                  required
                />
              </div>

              {/* Old Destination */}
              <div className="input-group">
                <label>Old Balance (Destination)</label>

                <input
                  type="number"
                  name="oldbalanceDest"
                  value={formData.oldbalanceDest}
                  onChange={handleChange}
                  placeholder="Enter old balance"
                  min="0"
                  step="any"
                  required
                />
              </div>

              {/* New Destination */}
              <div className="input-group full-width">
                <label>New Balance (Destination)</label>

                <input
                  type="number"
                  name="newbalanceDest"
                  value={formData.newbalanceDest}
                  onChange={handleChange}
                  placeholder="Enter new balance"
                  min="0"
                  step="any"
                  required
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="button-group">
              <button
                type="submit"
                className="predict-button"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Analyzing Transaction...
                  </>
                ) : (
                  "🔍 Predict Payment Risk"
                )}
              </button>

              <button
                type="button"
                className="reset-button"
                onClick={handleReset}
              >
                ↻ Reset
              </button>
            </div>
          </form>
        </div>

        {/* ================= RESULT ================= */}
        {result && (
          <div className={`result-card ${riskClass}`}>
            {result.error ? (
              <div className="error-box">
                <span>⚠️</span>

                <div>
                  <strong>Prediction Failed</strong>

                  <p>{result.error}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="result-header">
                  <div>
                    <div className="result-label">
                      AI ANALYSIS COMPLETE
                    </div>

                    <h2>Risk Analysis Result</h2>
                  </div>

                  <span className={`risk-badge ${riskClass}`}>
                    {riskClass === "high" && "🔴 "}
                    {riskClass === "medium" && "🟡 "}
                    {riskClass === "low" && "🟢 "}
                    {result.risk_level}
                  </span>
                </div>

                {/* Result stats */}
                <div className="result-grid">
                  <div className="result-item">
                    <span>Fraud Prediction</span>

                    <strong>
                      {String(result.fraud_prediction)}
                    </strong>
                  </div>

                  <div className="result-item">
                    <span>Transaction Amount</span>

                    <strong>
                      ₹{Number(formData.amount).toLocaleString("en-IN")}
                    </strong>
                  </div>
                </div>

                {/* Probability */}
                <div className="probability-section">
                  <div className="probability-top">
                    <span>Fraud Probability</span>

                    <strong>
                      {Number(result.fraud_probability).toFixed(2)}%
                    </strong>
                  </div>

                  <div className="progress-bar">
                    <div
                      className={`progress-fill ${riskClass}`}
                      style={{
                        width: `${result.fraud_probability}%`,
                      }}
                    ></div>
                  </div>
                </div>

                {/* Recommendation */}
                {(() => {
                  const recommendation =
                    getRecommendation(riskClass);

                  return (
                    <div className="recommendation">
                      <span>{recommendation.icon}</span>

                      <div>
                        <strong>
                          {recommendation.title}
                        </strong>

                        <p>{recommendation.text}</p>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {/* ================= DASHBOARD ================= */}
        <div className="dashboard">
          <div className="dashboard-header">
            <div>
              <div className="dashboard-label">OVERVIEW</div>

              <h2>Transaction Dashboard</h2>

              <p>
                Monitor your AI fraud detection results.
              </p>
            </div>

            {history.length > 0 && (
              <button
                className="clear-button"
                onClick={clearHistory}
              >
                🗑 Clear History
              </button>
            )}
          </div>

          {/* Stats */}
          <div className="stats-grid">
            <div className="stat-card total">
              <div className="stat-icon">📊</div>

              <div>
                <span>Total Transactions</span>
                <strong>{totalTransactions}</strong>
              </div>
            </div>

            <div className="stat-card safe">
              <div className="stat-icon">🟢</div>

              <div>
                <span>Low Risk</span>
                <strong>{lowRisk}</strong>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">🟡</div>

              <div>
                <span>Medium Risk</span>
                <strong>{mediumRisk}</strong>
              </div>
            </div>

            <div className="stat-card danger">
              <div className="stat-icon">🔴</div>

              <div>
                <span>High Risk</span>
                <strong>{highRisk}</strong>
              </div>
            </div>
          </div>

          {/* ================= HISTORY ================= */}
          <div className="history-card">
            <div className="history-title">
              <h3>Transaction History</h3>

              <p>
                Recent AI risk predictions
              </p>
            </div>

            {history.length === 0 ? (
              <div className="empty-history">
                <div>📭</div>

                <h3>No transactions yet</h3>

                <p>
                  Your prediction results will appear here
                  after analyzing a transaction.
                </p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Amount</th>
                      <th>Prediction</th>
                      <th>Probability</th>
                      <th>Risk</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td>{item.time}</td>

                        <td>
                          ₹
                          {item.amount.toLocaleString(
                            "en-IN"
                          )}
                        </td>

                        <td>{item.prediction}</td>

                        <td>
                          {item.probability.toFixed(2)}%
                        </td>

                        <td>
                          <span
                            className={`table-risk ${getRiskClass(
                              item.riskLevel
                            )}`}
                          >
                            {item.riskLevel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* ================= FOOTER ================= */}
        <footer>
          <span>🔒 Secure AI Fraud Detection</span>
          <span>•</span>
          <span>Powered by Machine Learning</span>
        </footer>
      </div>
    </div>
  );
}

export default App;
