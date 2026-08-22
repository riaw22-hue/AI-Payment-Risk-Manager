function Dashboard({ history, onClear }) {
  const total = history.length;

  const high = history.filter(
    (item) => item.risk_level?.toLowerCase() === "high"
  ).length;

  const medium = history.filter(
    (item) => item.risk_level?.toLowerCase() === "medium"
  ).length;

  const low = history.filter(
    (item) => item.risk_level?.toLowerCase() === "low"
  ).length;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <span className="dashboard-label">OVERVIEW</span>
          <h2>Transaction Dashboard</h2>
          <p>Monitor your AI fraud detection results.</p>
        </div>

        {history.length > 0 && (
          <button className="clear-button" onClick={onClear}>
            🗑 Clear History
          </button>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card total">
          <div className="stat-icon">📊</div>
          <div>
            <span>Total Transactions</span>
            <strong>{total}</strong>
          </div>
        </div>

        <div className="stat-card safe">
          <div className="stat-icon">🟢</div>
          <div>
            <span>Low Risk</span>
            <strong>{low}</strong>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon">🟡</div>
          <div>
            <span>Medium Risk</span>
            <strong>{medium}</strong>
          </div>
        </div>

        <div className="stat-card danger">
          <div className="stat-icon">🔴</div>
          <div>
            <span>High Risk</span>
            <strong>{high}</strong>
          </div>
        </div>
      </div>

      <div className="history-card">
        <div className="history-title">
          <div>
            <h3>Transaction History</h3>
            <p>Recent AI risk predictions</p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="empty-history">
            <div>📭</div>
            <h3>No transactions yet</h3>
            <p>
              Your prediction results will appear here after analyzing a
              transaction.
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Amount</th>
                  <th>Prediction</th>
                  <th>Probability</th>
                  <th>Risk Level</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>

                    <td>
                      ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                    </td>

                    <td>{item.fraud_prediction}</td>

                    <td>{item.fraud_probability}</td>

                    <td>
                      <span
                        className={`table-risk ${
                          item.risk_level?.toLowerCase() || ""
                        }`}
                      >
                        {item.risk_level}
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
  );
}

export default Dashboard;
