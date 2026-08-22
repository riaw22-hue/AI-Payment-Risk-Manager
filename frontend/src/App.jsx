import { useEffect, useState } from "react";
import "./App.css";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

const initialForm = {
  amount: "",
  oldbalanceOrg: "",
  newbalanceOrig: "",
  oldbalanceDest: "",
  newbalanceDest: "",
};

const getRiskClass = (risk) => {
  const value = String(risk || "").toLowerCase();

  if (value.includes("high")) return "high";
  if (value.includes("medium")) return "medium";
  if (value.includes("low")) return "low";

  return "medium";
};

function App() {
  const [formData, setFormData] = useState(initialForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  // Load saved history
  useEffect(() => {
    const saved = localStorage.getItem("paymentRiskHistory");

    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch {
        setHistory([]);
      }
    }
  }, []);

  // Save history
  useEffect(() => {
    localStorage.setItem(
      "paymentRiskHistory",
      JSON.stringify(history)
    );
  }, [history]);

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
      const response = await fetch(
        "https://ai-payment-risk-manager-1.onrender.com/predict",
        {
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
        }
      );

      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }

      const data = await response.json();

      let probability = Number(
        String(data.fraud_probability ?? 0).replace("%", "")
      );

      if (probability <= 1) {
        probability *= 100;
      }

      probability = Math.max(
        0,
        Math.min(100, probability)
      );

      const riskLevel = data.risk_level || "Unknown";

      const formattedResult = {
        ...data,
        risk_level: riskLevel,
        fraud_probability: probability,
      };

      setResult(formattedResult);

      const transaction = {
        id: Date.now(),
        amount: Number(formData.amount),
        probability,
        riskLevel,
        prediction: data.fraud_prediction,
        time: new Date().toLocaleString(),
      };

      setHistory((prev) => [
        transaction,
        ...prev,
      ].slice(0, 50));
    } catch (error) {
      console.error(error);

      setResult({
        error:
          "Backend connection failed. Please check the live API connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    if (
      window.confirm(
        "Are you sure you want to clear transaction history?"
      )
    ) {
      setHistory([]);
      setResult(null);
      localStorage.removeItem(
        "paymentRiskHistory"
      );
    }
  };

  const downloadCSV = () => {
    if (history.length === 0) {
      alert("No transaction history available.");
      return;
    }

    const headers = [
      "Time",
      "Amount",
      "Fraud Prediction",
      "Fraud Probability",
      "Risk Level",
    ];

    const rows = history.map((item) => [
      item.time,
      item.amount,
      item.prediction,
      `${item.probability.toFixed(2)}%`,
      item.riskLevel,
    ]);

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) =>
            `"${String(value).replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "payment-risk-report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const total = history.length;

  const low = history.filter(
    (item) =>
      getRiskClass(item.riskLevel) === "low"
  ).length;

  const medium = history.filter(
    (item) =>
      getRiskClass(item.riskLevel) === "medium"
  ).length;

  const high = history.filter(
    (item) =>
      getRiskClass(item.riskLevel) === "high"
  ).length;

  const chartData = [
    {
      name: "Low Risk",
      value: low,
      color: "#22c55e",
    },
    {
      name: "Medium Risk",
      value: medium,
      color: "#f59e0b",
    },
    {
      name: "High Risk",
      value: high,
      color: "#ef4444",
    },
  ].filter((item) => item.value > 0);

  const recommendation = result
    ? getRiskRecommendation(
        getRiskClass(result.risk_level)
      )
    : null;

  return (
    <div className="app">
      <div className="background-circle circle-one" />
      <div className="background-circle circle-two" />

      <div className="container">

        {/* HEADER */}
        <header className="header">
          <div className="logo">🛡️</div>

          <div>
            <h1>AI Payment Risk Manager</h1>

            <p>
              Intelligent payment fraud detection
              powered by machine learning
            </p>
          </div>
        </header>

        <div className="system-status">
          <span className="status-dot" />
          AI Risk Detection System Online
        </div>

        {/* FORM */}
        <section className="card">
          <div className="card-title">
            <h2>Transaction Analysis</h2>

            <span>
              Enter transaction details to detect
              potential fraud
            </span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid">

              <Input
                label="Transaction Amount"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                placeholder="Enter amount"
                prefix="₹"
              />

              <Input
                label="Old Balance (Origin)"
                name="oldbalanceOrg"
                value={formData.oldbalanceOrg}
                onChange={handleChange}
                placeholder="Enter old balance"
              />

              <Input
                label="New Balance (Origin)"
                name="newbalanceOrig"
                value={formData.newbalanceOrig}
                onChange={handleChange}
                placeholder="Enter new balance"
              />

              <Input
                label="Old Balance (Destination)"
                name="oldbalanceDest"
                value={formData.oldbalanceDest}
                onChange={handleChange}
                placeholder="Enter old balance"
              />

              <div className="input-group full-width">
                <label>
                  New Balance (Destination)
                </label>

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

            <div className="button-group">

              <button
                type="submit"
                className="predict-button"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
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
        </section>

        {/* RESULT */}
        {result && (
          <section
            className={`result-card ${
              result.error
                ? ""
                : getRiskClass(result.risk_level)
            }`}
          >
            {result.error ? (
              <div className="error-box">
                <span>⚠️</span>

                <div>
                  <strong>
                    Prediction Failed
                  </strong>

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

                    <h2>
                      Risk Analysis Result
                    </h2>
                  </div>

                  <span
                    className={`risk-badge ${getRiskClass(
                      result.risk_level
                    )}`}
                  >
                    {getRiskClass(
                      result.risk_level
                    ) === "high"
                      ? "🔴 "
                      : getRiskClass(
                          result.risk_level
                        ) === "medium"
                      ? "🟡 "
                      : "🟢 "}

                    {result.risk_level}
                  </span>
                </div>

                <div className="result-grid">

                  <div className="result-item">
                    <span>
                      Fraud Prediction
                    </span>

                    <strong>
                      {String(
                        result.fraud_prediction
                      )}
                    </strong>
                  </div>

                  <div className="result-item">
                    <span>
                      Transaction Amount
                    </span>

                    <strong>
                      ₹
                      {Number(
                        formData.amount
                      ).toLocaleString(
                        "en-IN"
                      )}
                    </strong>
                  </div>

                </div>

                <div className="probability-section">
                  <div className="probability-top">
                    <span>
                      Fraud Probability
                    </span>

                    <strong>
                      {Number(
                        result.fraud_probability
                      ).toFixed(2)}
                      %
                    </strong>
                  </div>

                  <div className="progress-bar">
                    <div
                      className={`progress-fill ${getRiskClass(
                        result.risk_level
                      )}`}
                      style={{
                        width: `${result.fraud_probability}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="recommendation">
                  <span>
                    {recommendation.icon}
                  </span>

                  <div>
                    <strong>
                      {recommendation.title}
                    </strong>

                    <p>
                      {recommendation.text}
                    </p>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* DASHBOARD */}
        <section className="dashboard">

          <div className="dashboard-header">
            <div>
              <div className="dashboard-label">
                OVERVIEW
              </div>

              <h2>
                Transaction Dashboard
              </h2>

              <p>
                Monitor AI-powered payment
                risk predictions.
              </p>
            </div>

            <div className="dashboard-actions">
              {history.length > 0 && (
                <button
                  className="download-button"
                  onClick={downloadCSV}
                >
                  📥 Download CSV
                </button>
              )}

              {history.length > 0 && (
                <button
                  className="clear-button"
                  onClick={clearHistory}
                >
                  🗑 Clear History
                </button>
              )}
            </div>
          </div>

          {/* STATISTICS */}
          <div className="stats-grid">

            <Stat
              icon="📊"
              label="Total Transactions"
              value={total}
              type="total"
            />

            <Stat
              icon="🟢"
              label="Low Risk"
              value={low}
              type="safe"
            />

            <Stat
              icon="🟡"
              label="Medium Risk"
              value={medium}
              type="warning"
            />

            <Stat
              icon="🔴"
              label="High Risk"
              value={high}
              type="danger"
            />

          </div>

          {/* ANALYTICS */}
          <div className="analytics-grid">

            <div className="history-card chart-card">
              <div className="history-title">
                <h3>
                  Risk Distribution
                </h3>

                <p>
                  Overall transaction risk
                  distribution
                </p>
              </div>

              {total === 0 ? (
                <div className="empty-history">
                  <div>📊</div>

                  <h3>
                    No analytics available
                  </h3>

                  <p>
                    Analyze transactions to
                    generate risk analytics.
                  </p>
                </div>
              ) : (
                <div className="chart-wrapper">
                  <ResponsiveContainer
                    width="100%"
                    height={280}
                  >
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={100}
                        paddingAngle={4}
                      >
                        {chartData.map(
                          (entry, index) => (
                            <Cell
                              key={index}
                              fill={entry.color}
                            />
                          )
                        )}
                      </Pie>

                      <Tooltip />

                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* SECURITY SUMMARY */}
            <div className="history-card security-card">
              <div className="history-title">
                <h3>
                  Security Summary
                </h3>

                <p>
                  Current fraud monitoring status
                </p>
              </div>

              <div className="security-content">

                <div className="security-icon">
                  🛡️
                </div>

                <h3>
                  {high > 0
                    ? "Attention Required"
                    : "System Looks Safe"}
                </h3>

                <p>
                  {high > 0
                    ? `${high} high-risk transaction${
                        high > 1 ? "s" : ""
                      } detected. Review recommended.`
                    : "No high-risk transactions detected in the current history."}
                </p>

                <div className="security-meter">
                  <div
                    style={{
                      width:
                        total > 0
                          ? `${(high / total) * 100}%`
                          : "0%",
                    }}
                  />
                </div>

                <small>
                  High-risk percentage:{" "}
                  <strong>
                    {total > 0
                      ? (
                          (high / total) *
                          100
                        ).toFixed(1)
                      : "0.0"}
                    %
                  </strong>
                </small>

              </div>
            </div>

          </div>

          {/* HISTORY TABLE */}
          <div className="history-card">

            <div className="history-title">
              <h3>
                Transaction History
              </h3>

              <p>
                Last 50 AI risk predictions
              </p>
            </div>

            {history.length === 0 ? (
              <div className="empty-history">
                <div>📭</div>

                <h3>
                  No transactions yet
                </h3>

                <p>
                  Your prediction results will
                  appear here after analyzing
                  transactions.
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
                    {history.map(
                      (item) => (
                        <tr key={item.id}>
                          <td>
                            {item.time}
                          </td>

                          <td>
                            ₹
                            {item.amount.toLocaleString(
                              "en-IN"
                            )}
                          </td>

                          <td>
                            {item.prediction}
                          </td>

                          <td>
                            {item.probability.toFixed(
                              2
                            )}
                            %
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
                      )
                    )}
                  </tbody>
                </table>

              </div>
            )}
          </div>

        </section>

        <footer>
          <span>
            🔒 Secure AI Fraud Detection
          </span>

          <span>•</span>

          <span>
            Machine Learning Powered
          </span>
        </footer>

      </div>
    </div>
  );
}

/* INPUT COMPONENT */
function Input({
  label,
  name,
  value,
  onChange,
  placeholder,
  prefix,
}) {
  return (
    <div className="input-group">
      <label>{label}</label>

      {prefix ? (
        <div className="input-wrapper">
          <span>{prefix}</span>

          <input
            type="number"
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            min="0"
            step="any"
            required
          />
        </div>
      ) : (
        <input
          type="number"
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          min="0"
          step="any"
          required
        />
      )}
    </div>
  );
}

/* STAT COMPONENT */
function Stat({
  icon,
  label,
  value,
  type,
}) {
  return (
    <div className={`stat-card ${type}`}>
      <div className="stat-icon">
        {icon}
      </div>

      <div>
        <span>{label}</span>

        <strong>{value}</strong>
      </div>
    </div>
  );
}

/* RECOMMENDATION */
function getRiskRecommendation(risk) {
  if (risk === "high") {
    return {
      icon: "🚨",
      title: "Transaction requires attention",
      text:
        "High fraud risk detected. Consider reviewing and verifying this transaction before processing.",
    };
  }

  if (risk === "medium") {
    return {
      icon: "⚠️",
      title: "Moderate risk detected",
      text:
        "Some suspicious characteristics were detected. Additional verification is recommended.",
    };
  }

  return {
    icon: "✅",
    title: "Transaction appears safe",
    text:
      "The AI model has detected a relatively low fraud risk for this transaction.",
  };
}

export default App;