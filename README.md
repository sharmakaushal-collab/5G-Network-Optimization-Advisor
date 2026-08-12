# 5G Network Optimization Advisor — IBM Internship Project

> **AI-Powered 5G Network Analytics Dashboard** — Problem Statement No. 23

---

## 🚀 Live Demo

```
Backend  → http://localhost:5000
Dashboard → Open dashboard.html in browser
```

---

## 📋 Problem Statement

Build an AI-powered 5G Network Optimization Advisor that:
1. **Analyzes Network Traffic** — Bandwidth, latency, packet loss, SINR
2. **Detects Performance Issues** — Isolation Forest anomaly detection
3. **Provides Recommendations** — 9-category AI optimization engine
4. **Visualizes Network Insights** — Interactive real-time dashboard + AI Chat

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.13, Flask 3.x, Flask-CORS |
| AI/ML | Scikit-Learn (Isolation Forest), SciPy, NumPy, Pandas |
| Frontend | HTML5, CSS3, JavaScript, Chart.js |
| AI Chat | Built-in NLP engine + IBM watsonx.ai (Llama-3.3-70B) |
| IBM Integration | ibm-watsonx-ai SDK |

---

## 📁 Project Structure

```
5G-Network-Optimizer/
├── backend/
│   ├── app.py                  # Flask REST API (9 endpoints)
│   ├── ai_analyzer.py          # AI engine: scoring, anomaly detection, recommendations
│   ├── ai_chat.py              # AI Chat Agent (watsonx + built-in NLP)
│   ├── network_simulator.py    # Realistic 5G metric generator
│   ├── watsonx_client.py       # IBM watsonx.ai integration
│   ├── config.py               # IBM credentials (DO NOT COMMIT)
│   └── requirements.txt        # Python dependencies
├── dashboard.html              # Complete single-file dashboard + chat
└── README.md
```

---

## ⚙️ Setup & Run

### Prerequisites
- Python 3.8+
- pip

### Install Dependencies
```bash
cd 5G-Network-Optimizer/backend
pip install -r requirements.txt
```

### Start Backend
```bash
python app.py
# Runs on http://localhost:5000
```

### Open Dashboard
Double-click `dashboard.html` — opens in browser automatically.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Service health check |
| GET | `/api/network/overview` | Full AI analysis (all cells) |
| GET | `/api/network/live` | Real-time snapshot |
| GET | `/api/cells` | All 12 cell tower statuses |
| GET | `/api/cell/<id>` | Single cell deep-dive |
| GET | `/api/network/recommendations` | All AI recommendations |
| GET | `/api/network/anomalies` | Isolation Forest results |
| GET | `/api/watsonx/network` | IBM Granite network summary |
| POST | `/api/chat` | AI Chat Agent |

---

## 🤖 AI Features

| Feature | Technology |
|---------|-----------|
| Anomaly Detection | Isolation Forest (sklearn, n=200, 5% contamination) |
| Health Scoring | Weighted multi-metric KPI scoring (0–100) |
| Trend Analysis | SciPy linear regression on rolling window |
| Recommendation Engine | 9-category domain expert rule engine |
| AI Chat Agent | Natural language Q&A on live network data |
| IBM watsonx.ai | Llama-3.3-70B via IBM Cloud (jp-tok) |

---

## 📊 Dashboard Pages

| Page | Features |
|------|---------|
| **Dashboard** | 6 KPI cards, alerts, 24h trends, radar chart, energy chart |
| **Cell Towers** | 12-cell table, click for drill-down with timeseries |
| **Recommendations** | Filterable AI recommendations by priority & category |
| **Anomaly Detection** | Isolation Forest results with anomaly score chart |
| **AI Chat** | 🛰️ Chat widget (bottom-right) — ask anything about the network |

---

## 💬 AI Chat Examples

```
"What is the network health?"
"Which cells are critical?"
"Show bandwidth utilization"
"Tell me about CELL_001"
"What are the top recommendations?"
"Are there any anomalies?"
"How is energy consumption?"
```

---

## 📈 Sample Output

```
Network Health Score  : 61/100
Active Cells          : 12
Total Connected UEs   : 3,700+
Network Throughput    : 900+ Gbps
Critical Alerts       : 6-18 (varies by time)
AI Recommendations    : 40-60 generated
Anomalies Detected    : 3-8 (Isolation Forest)
```

---

## 🏢 IBM Internship

- **Problem Statement:** No. 23 — AI-Based 5G Network Optimization Advisor
- **Built with:** IBM Bob AI Assistant
- **IBM Integration:** watsonx.ai (ibm-watsonx-ai SDK), Llama-3.3-70B

---

## 📄 License

MIT License — Free to use for educational purposes.
