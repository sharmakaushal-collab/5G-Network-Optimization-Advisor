"""
app.py  –  Flask REST API for the 5G Network Optimization Advisor
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
from network_simulator import generate_current_metrics, generate_historical_metrics, CELL_IDS
from ai_analyzer import analyze_network, compute_cell_health, generate_recommendations
from watsonx_client import get_watsonx_recommendations, get_network_summary_insight
from ai_chat import chat_with_agent
import pandas as pd

app = Flask(__name__)
CORS(app)


@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({"status": "ok", "service": "5G Network Optimization Advisor"})


@app.route("/api/network/overview", methods=["GET"])
def network_overview():
    """Full network analysis: current snapshot + 24-hour history."""
    hours = int(request.args.get("hours", 24))
    current   = generate_current_metrics()
    historical = generate_historical_metrics(hours=hours)
    result    = analyze_network(current, historical)
    return jsonify(result)


@app.route("/api/network/live", methods=["GET"])
def live_metrics():
    """Current snapshot only — lightweight polling endpoint."""
    current = generate_current_metrics()
    cells_with_health = []
    for snap in current:
        h = compute_cell_health(snap)
        cells_with_health.append({**snap, **h})
    return jsonify({"cells": cells_with_health})


@app.route("/api/cell/<cell_id>", methods=["GET"])
def cell_detail(cell_id: str):
    """Full detail for a single cell including recommendations."""
    if cell_id not in CELL_IDS:
        return jsonify({"error": f"Unknown cell_id: {cell_id}"}), 404

    hours = int(request.args.get("hours", 24))
    historical = generate_historical_metrics(hours=hours)
    hist_df    = pd.DataFrame(historical)

    current  = generate_current_metrics()
    snap     = next(c for c in current if c["cell_id"] == cell_id)
    health   = compute_cell_health(snap)
    recs     = generate_recommendations(snap, health, hist_df)

    cell_hist = hist_df[hist_df["cell_id"] == cell_id].copy()
    cell_hist["hour"] = pd.to_datetime(cell_hist["timestamp"]).dt.hour
    timeseries = cell_hist[[
        "timestamp", "bandwidth_utilization", "latency_ms",
        "packet_loss_pct", "energy_kw", "connected_ues",
        "throughput_gbps", "sinr_db", "spec_efficiency",
    ]].to_dict("records")

    return jsonify({
        "snapshot":       snap,
        "health":         health,
        "recommendations": recs,
        "timeseries":     timeseries,
    })


@app.route("/api/cells", methods=["GET"])
def list_cells():
    """List all cell IDs with their current status."""
    current = generate_current_metrics()
    result = []
    for snap in current:
        h = compute_cell_health(snap)
        result.append({
            "cell_id": snap["cell_id"],
            "band":    snap["band"],
            "status":  h["status"],
            "overall_health": h["overall_health"],
            "bandwidth_utilization": snap["bandwidth_utilization"],
            "latency_ms": snap["latency_ms"],
            "connected_ues": snap["connected_ues"],
        })
    return jsonify({"cells": result})


@app.route("/api/network/recommendations", methods=["GET"])
def all_recommendations():
    """Aggregate recommendations across all cells, sorted by priority."""
    current    = generate_current_metrics()
    historical = generate_historical_metrics(hours=12)
    hist_df    = pd.DataFrame(historical)

    all_recs = []
    for snap in current:
        health = compute_cell_health(snap)
        recs   = generate_recommendations(snap, health, hist_df)
        for r in recs:
            all_recs.append({**r, "cell_id": snap["cell_id"], "band": snap["band"]})

    priority_order = {"Critical": 0, "Warning": 1, "Info": 2}
    all_recs.sort(key=lambda x: priority_order.get(x.get("priority", "Info"), 3))
    return jsonify({"recommendations": all_recs, "total": len(all_recs)})


@app.route("/api/network/anomalies", methods=["GET"])
def anomaly_report():
    """Anomaly detection report from historical data."""
    from ai_analyzer import detect_anomalies
    hours      = int(request.args.get("hours", 24))
    historical = generate_historical_metrics(hours=hours)
    annotated  = detect_anomalies(historical)
    anomalies  = [r for r in annotated if r["is_anomaly"]]
    # sort by anomaly score desc
    anomalies.sort(key=lambda x: x["anomaly_score"], reverse=True)
    return jsonify({"anomalies": anomalies[:50], "total_anomalies": len(anomalies)})


@app.route("/api/watsonx/cell/<cell_id>", methods=["GET"])
def watsonx_cell_insight(cell_id: str):
    """IBM watsonx.ai natural-language recommendations for a single cell."""
    if cell_id not in CELL_IDS:
        return jsonify({"error": f"Unknown cell_id: {cell_id}"}), 404
    current = generate_current_metrics()
    snap    = next(c for c in current if c["cell_id"] == cell_id)
    health  = compute_cell_health(snap)
    result  = get_watsonx_recommendations(snap, health)
    return jsonify(result)


@app.route("/api/watsonx/network", methods=["GET"])
def watsonx_network_insight():
    """IBM watsonx.ai executive summary for the entire network."""
    current = generate_current_metrics()
    historical = generate_historical_metrics(hours=6)
    analysis = analyze_network(current, historical)
    result   = get_network_summary_insight(analysis["network_summary"])
    return jsonify(result)


@app.route("/api/chat", methods=["POST"])
def chat():
    """AI Chat Agent — ask any question about the network."""
    body     = request.get_json(silent=True) or {}
    question = body.get("question", "").strip()
    if not question:
        return jsonify({"error": "question is required"}), 400
    result = chat_with_agent(question)
    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
