"""
ai_analyzer.py
Core AI engine: anomaly detection, congestion scoring, KPI grading,
and generation of actionable optimization recommendations.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from scipy import stats
from typing import Any


# ─── Thresholds ────────────────────────────────────────────────────────────────
THRESHOLDS = {
    "bandwidth_utilization": {"warning": 70, "critical": 90},
    "latency_ms":            {"warning": 20, "critical": 40},
    "packet_loss_pct":       {"warning": 1,  "critical": 3},
    "sinr_db":               {"warning": 5,  "critical": 0},
    "energy_kw":             {"warning": 4,  "critical": 5},
    "handover_success_rate": {"warning": 90, "critical": 80},   # lower is worse
    "spec_efficiency":       {"warning": 4,  "critical": 3},    # lower is worse
}

FEATURES = [
    "bandwidth_utilization", "latency_ms", "packet_loss_pct",
    "sinr_db", "connected_ues", "throughput_gbps",
    "energy_kw", "spec_efficiency", "handover_success_rate",
]


# ─── KPI Scoring ───────────────────────────────────────────────────────────────
def _score_metric(value: float, metric: str) -> float:
    """
    Returns 0–100 health score for a single metric.
    Higher is better.
    """
    lo = THRESHOLDS.get(metric)
    if lo is None:
        return 75.0

    warn = lo["warning"]
    crit = lo["critical"]
    inv = metric in ("handover_success_rate", "spec_efficiency")  # higher = better

    if inv:
        if value >= warn:
            return 100.0
        if value <= crit:
            return 0.0
        return round(100 * (value - crit) / (warn - crit), 1)
    else:
        if value <= warn:
            return 100.0
        if value >= crit:
            return 0.0
        return round(100 * (1 - (value - warn) / (crit - warn)), 1)


def compute_cell_health(snapshot: dict) -> dict:
    """Compute overall health score (0–100) and per-metric scores for one cell."""
    scores = {
        "bandwidth_score":    _score_metric(snapshot["bandwidth_utilization"], "bandwidth_utilization"),
        "latency_score":      _score_metric(snapshot["latency_ms"], "latency_ms"),
        "packet_loss_score":  _score_metric(snapshot["packet_loss_pct"], "packet_loss_pct"),
        "sinr_score":         _score_metric(snapshot["sinr_db"], "sinr_db"),
        "energy_score":       _score_metric(snapshot["energy_kw"], "energy_kw"),
        "handover_score":     _score_metric(snapshot["handover_success_rate"], "handover_success_rate"),
        "efficiency_score":   _score_metric(snapshot["spec_efficiency"], "spec_efficiency"),
    }
    weights = [0.25, 0.20, 0.15, 0.15, 0.10, 0.10, 0.05]
    overall = round(float(np.dot(list(scores.values()), weights)), 1)
    scores["overall_health"] = overall

    if overall >= 80:
        scores["status"] = "Healthy"
    elif overall >= 55:
        scores["status"] = "Degraded"
    else:
        scores["status"] = "Critical"

    return scores


# ─── Anomaly Detection ─────────────────────────────────────────────────────────
def detect_anomalies(records: list[dict]) -> list[dict]:
    """
    Run Isolation Forest on historical records.
    Returns each record with an `is_anomaly` boolean and `anomaly_score` float.
    """
    df = pd.DataFrame(records)
    available = [f for f in FEATURES if f in df.columns]
    X = df[available].fillna(df[available].median())

    scaler = StandardScaler()
    Xs = scaler.fit_transform(X)

    clf = IsolationForest(n_estimators=200, contamination=0.05, random_state=42)
    clf.fit(Xs)
    preds = clf.predict(Xs)           # 1 = normal, -1 = anomaly
    scores = clf.score_samples(Xs)    # negative; more negative = more anomalous

    result = []
    for i, rec in enumerate(records):
        r = dict(rec)
        r["is_anomaly"] = bool(preds[i] == -1)
        r["anomaly_score"] = round(float(-scores[i]), 4)  # flip so higher = worse
        result.append(r)
    return result


# ─── Congestion Analysis ───────────────────────────────────────────────────────
def _congestion_level(bw: float, latency: float, pkt_loss: float) -> str:
    score = 0
    if bw >= 90:        score += 3
    elif bw >= 70:      score += 1
    if latency >= 40:   score += 3
    elif latency >= 20: score += 1
    if pkt_loss >= 3:   score += 3
    elif pkt_loss >= 1: score += 1
    if score >= 5:      return "Severe"
    if score >= 3:      return "Moderate"
    if score >= 1:      return "Mild"
    return "None"


# ─── Trend Analysis ────────────────────────────────────────────────────────────
def _trend(values: list[float]) -> str:
    if len(values) < 3:
        return "stable"
    slope, _, _, p_value, _ = stats.linregress(range(len(values)), values)
    if p_value > 0.1:
        return "stable"
    return "increasing" if slope > 0 else "decreasing"


# ─── Recommendations Engine ────────────────────────────────────────────────────
def generate_recommendations(snapshot: dict, health: dict, historical_df: pd.DataFrame | None = None) -> list[dict]:
    """
    Generate prioritised, actionable recommendations for a cell.
    """
    recs: list[dict] = []
    bw  = snapshot["bandwidth_utilization"]
    lat = snapshot["latency_ms"]
    pkt = snapshot["packet_loss_pct"]
    sinr= snapshot["sinr_db"]
    nrg = snapshot["energy_kw"]
    hs  = snapshot["handover_success_rate"]
    se  = snapshot["spec_efficiency"]
    band= snapshot["band"]

    # ── Bandwidth / Congestion ──────────────────────────────────────────────
    if bw >= 90:
        recs.append({
            "category": "Congestion",
            "priority": "Critical",
            "issue": f"Bandwidth utilization is critically high ({bw}%)",
            "recommendation": (
                "Activate Carrier Aggregation (CA) to combine additional spectrum bands. "
                "Trigger immediate load-balancing to offload UEs to adjacent cells. "
                "Enable traffic shaping & QoS policies to prioritize mission-critical services."
            ),
            "impact": "High",
            "estimated_gain": "30–50% throughput improvement",
        })
    elif bw >= 70:
        recs.append({
            "category": "Bandwidth",
            "priority": "Warning",
            "issue": f"Bandwidth utilization is elevated ({bw}%)",
            "recommendation": (
                "Schedule proactive load redistribution during off-peak hours. "
                "Review beam-forming parameters to improve spatial reuse. "
                "Consider activating Dynamic Spectrum Sharing (DSS) with 4G layer."
            ),
            "impact": "Medium",
            "estimated_gain": "15–25% capacity headroom",
        })

    # ── Latency ────────────────────────────────────────────────────────────
    if lat >= 40:
        recs.append({
            "category": "Latency",
            "priority": "Critical",
            "issue": f"Latency is critically high ({lat} ms) — violates 5G SLA",
            "recommendation": (
                "Deploy Mobile Edge Computing (MEC) nodes to bring processing closer to UEs. "
                "Optimize RAN slicing for URLLC (Ultra-Reliable Low-Latency) traffic. "
                "Review and reduce transmission overhead in the fronthaul/backhaul links."
            ),
            "impact": "High",
            "estimated_gain": "Reduce latency to <10 ms",
        })
    elif lat >= 20:
        recs.append({
            "category": "Latency",
            "priority": "Warning",
            "issue": f"Latency is elevated ({lat} ms)",
            "recommendation": (
                "Enable HARQ (Hybrid ARQ) process optimization to reduce retransmission delays. "
                "Review scheduler parameters and reduce MAC layer processing time. "
                "Validate backhaul link quality and consider upgrading to fiber if using microwave."
            ),
            "impact": "Medium",
            "estimated_gain": "10–15 ms latency reduction",
        })

    # ── Packet Loss ────────────────────────────────────────────────────────
    if pkt >= 3:
        recs.append({
            "category": "Reliability",
            "priority": "Critical",
            "issue": f"Packet loss ({pkt}%) exceeds acceptable threshold",
            "recommendation": (
                "Investigate RF interference sources and perform inter-cell interference coordination (ICIC). "
                "Enable Robust Header Compression (RoHC) to reduce retransmission overhead. "
                "Increase MIMO order or beam-steering to improve link robustness."
            ),
            "impact": "High",
            "estimated_gain": "Packet loss < 0.5%",
        })
    elif pkt >= 1:
        recs.append({
            "category": "Reliability",
            "priority": "Warning",
            "issue": f"Packet loss ({pkt}%) slightly elevated",
            "recommendation": (
                "Enable link adaptation with finer CQI granularity. "
                "Perform antenna tilt optimization to improve coverage. "
                "Monitor for interference from neighboring cells on overlapping bands."
            ),
            "impact": "Low",
            "estimated_gain": "Packet loss < 0.1%",
        })

    # ── Signal Quality ─────────────────────────────────────────────────────
    if sinr <= 0:
        recs.append({
            "category": "Signal Quality",
            "priority": "Critical",
            "issue": f"SINR is critically low ({sinr} dB) — heavy interference detected",
            "recommendation": (
                "Run automated Antenna Tilt & Azimuth Optimization (SON). "
                "Deploy Fractional Frequency Reuse (FFR) to limit inter-cell interference. "
                f"Consider switching to mmWave band (n258/n260) for short-range high-density areas. "
                "Activate interference cancellation in the baseband processor."
            ),
            "impact": "High",
            "estimated_gain": "SINR improvement of 5–10 dB",
        })
    elif sinr <= 5:
        recs.append({
            "category": "Signal Quality",
            "priority": "Warning",
            "issue": f"SINR ({sinr} dB) is below recommended level",
            "recommendation": (
                "Enable Coordinated Multi-Point (CoMP) transmission for cell-edge UEs. "
                "Review power control settings and apply uplink power control optimization. "
                "Validate antenna configuration and feeder cable integrity."
            ),
            "impact": "Medium",
            "estimated_gain": "3–5 dB SINR gain",
        })

    # ── Energy Efficiency ─────────────────────────────────────────────────
    if nrg >= 5:
        recs.append({
            "category": "Energy",
            "priority": "Critical",
            "issue": f"Energy consumption is very high ({nrg} kW)",
            "recommendation": (
                "Enable AI-driven cell sleep mode during low traffic periods (2–6 AM). "
                "Apply dynamic power scaling: reduce transmit power during off-peak hours. "
                "Implement Energy Harvesting integration (solar/wind) at tower sites. "
                "Review PA (Power Amplifier) efficiency and consider GaN-based PA upgrade."
            ),
            "impact": "High",
            "estimated_gain": "20–35% energy savings (≈ 800 kWh/month/cell)",
        })
    elif nrg >= 4:
        recs.append({
            "category": "Energy",
            "priority": "Warning",
            "issue": f"Energy consumption is elevated ({nrg} kW)",
            "recommendation": (
                "Activate Massive MIMO energy saving features (port muting). "
                "Use traffic-aware carrier shutdown on sub-6 GHz bands. "
                "Align baseband cooling cycles to traffic patterns."
            ),
            "impact": "Medium",
            "estimated_gain": "10–20% energy reduction",
        })

    # ── Handover Performance ──────────────────────────────────────────────
    if hs < 80:
        recs.append({
            "category": "Mobility",
            "priority": "Critical",
            "issue": f"Handover success rate is critically low ({hs}%)",
            "recommendation": (
                "Recalibrate A3/A5 handover trigger thresholds in RRC configuration. "
                "Enable X2/Xn interface optimization for faster inter-cell handshakes. "
                "Audit neighbor cell list (NCL) — remove stale/incorrect neighbors. "
                "Review UE measurement report filtering timers."
            ),
            "impact": "High",
            "estimated_gain": "HSR > 98%",
        })
    elif hs < 90:
        recs.append({
            "category": "Mobility",
            "priority": "Warning",
            "issue": f"Handover success rate ({hs}%) below target",
            "recommendation": (
                "Optimize Time-to-Trigger (TTT) and hysteresis margins. "
                "Validate synchronization between eNBs/gNBs. "
                "Enable MLB (Mobility Load Balancing) SON function."
            ),
            "impact": "Medium",
            "estimated_gain": "HSR > 95%",
        })

    # ── Spectral Efficiency ───────────────────────────────────────────────
    if se < 3:
        recs.append({
            "category": "Spectral Efficiency",
            "priority": "Warning",
            "issue": f"Spectral efficiency is low ({se} bits/s/Hz)",
            "recommendation": (
                "Upgrade to 64T64R Massive MIMO to improve spatial multiplexing gains. "
                "Enable 256-QAM modulation for UEs with strong signal conditions. "
                "Tune rank indicator (RI) reporting to maximize MIMO layer utilization."
            ),
            "impact": "Medium",
            "estimated_gain": "Spectral efficiency > 5 bits/s/Hz",
        })

    # ── Trend-based proactive ─────────────────────────────────────────────
    if historical_df is not None and len(historical_df) >= 6:
        cell_hist = historical_df[historical_df["cell_id"] == snapshot["cell_id"]].tail(12)
        if len(cell_hist) >= 3:
            bw_trend  = _trend(cell_hist["bandwidth_utilization"].tolist())
            lat_trend = _trend(cell_hist["latency_ms"].tolist())
            if bw_trend == "increasing" and bw < 70:
                recs.append({
                    "category": "Proactive",
                    "priority": "Info",
                    "issue": "Bandwidth utilization trend is increasing (predictive alert)",
                    "recommendation": (
                        "Pre-position spare capacity: pre-activate dormant carriers. "
                        "Schedule network capacity review within 48 hours."
                    ),
                    "impact": "Low",
                    "estimated_gain": "Prevents future congestion",
                })
            if lat_trend == "increasing" and lat < 20:
                recs.append({
                    "category": "Proactive",
                    "priority": "Info",
                    "issue": "Latency trend is increasing (predictive alert)",
                    "recommendation": (
                        "Review backhaul utilization trends. "
                        "Pre-allocate URLLC slices before peak hours."
                    ),
                    "impact": "Low",
                    "estimated_gain": "Prevents SLA violations",
                })

    # ── If all green ──────────────────────────────────────────────────────
    if not recs:
        recs.append({
            "category": "Status",
            "priority": "Info",
            "issue": "All KPIs within optimal range",
            "recommendation": (
                "Maintain current configuration. "
                "Continue AI-driven monitoring. "
                "Schedule routine preventive maintenance per SLA calendar."
            ),
            "impact": "None",
            "estimated_gain": "Sustained optimal performance",
        })

    return recs


# ─── Full Analysis Pipeline ────────────────────────────────────────────────────
def analyze_network(current_metrics: list[dict], historical_metrics: list[dict]) -> dict[str, Any]:
    """
    Master analysis function.
    Returns a structured result used directly by the Flask API.
    """
    hist_df = pd.DataFrame(historical_metrics) if historical_metrics else None

    analyzed_cells = []
    all_health_scores = []
    total_recs = {"Critical": 0, "Warning": 0, "Info": 0}
    category_counts: dict[str, int] = {}

    for snap in current_metrics:
        health = compute_cell_health(snap)
        recs   = generate_recommendations(snap, health, hist_df)
        congestion = _congestion_level(
            snap["bandwidth_utilization"], snap["latency_ms"], snap["packet_loss_pct"]
        )

        for r in recs:
            p = r.get("priority", "Info")
            if p in total_recs:
                total_recs[p] += 1
            cat = r.get("category", "Other")
            category_counts[cat] = category_counts.get(cat, 0) + 1

        all_health_scores.append(health["overall_health"])
        analyzed_cells.append({
            **snap,
            **health,
            "congestion_level": congestion,
            "recommendations": recs,
        })

    # Network-wide KPIs
    avg_health = round(float(np.mean(all_health_scores)), 1)
    avg_bw     = round(float(np.mean([c["bandwidth_utilization"] for c in current_metrics])), 1)
    avg_lat    = round(float(np.mean([c["latency_ms"]           for c in current_metrics])), 2)
    avg_pkt    = round(float(np.mean([c["packet_loss_pct"]      for c in current_metrics])), 3)
    avg_nrg    = round(float(np.mean([c["energy_kw"]            for c in current_metrics])), 2)
    total_ues  = int(sum(c["connected_ues"]                     for c in current_metrics))
    total_tput = round(float(sum(c["throughput_gbps"]           for c in current_metrics)), 2)

    critical_cells = [c["cell_id"] for c in analyzed_cells if c["status"] == "Critical"]
    degraded_cells = [c["cell_id"] for c in analyzed_cells if c["status"] == "Degraded"]

    # Anomaly detection on historical data
    anomaly_summary = []
    if historical_metrics:
        anomalous = [r for r in detect_anomalies(historical_metrics) if r["is_anomaly"]]
        if anomalous:
            adf = pd.DataFrame(anomalous)
            top = adf.groupby("cell_id")["anomaly_score"].mean().nlargest(5).reset_index()
            anomaly_summary = top.to_dict("records")

    # Hourly trend for chart (avg bandwidth_utilization per hour)
    hourly_trend = []
    if hist_df is not None:
        hist_df["hour"] = pd.to_datetime(hist_df["timestamp"]).dt.hour
        hourly_agg = hist_df.groupby("hour").agg(
            avg_bw=("bandwidth_utilization", "mean"),
            avg_lat=("latency_ms", "mean"),
            avg_energy=("energy_kw", "mean"),
        ).reset_index()
        hourly_trend = hourly_agg.round(2).to_dict("records")

    return {
        "network_summary": {
            "avg_health_score":        avg_health,
            "avg_bandwidth_utilization": avg_bw,
            "avg_latency_ms":          avg_lat,
            "avg_packet_loss_pct":     avg_pkt,
            "avg_energy_kw":           avg_nrg,
            "total_connected_ues":     total_ues,
            "total_throughput_gbps":   total_tput,
            "critical_cells_count":    len(critical_cells),
            "degraded_cells_count":    len(degraded_cells),
            "healthy_cells_count":     len(current_metrics) - len(critical_cells) - len(degraded_cells),
            "critical_alerts":         total_recs["Critical"],
            "warning_alerts":          total_recs["Warning"],
            "info_alerts":             total_recs["Info"],
        },
        "cells": analyzed_cells,
        "critical_cells": critical_cells,
        "degraded_cells": degraded_cells,
        "anomaly_summary": anomaly_summary,
        "recommendation_categories": category_counts,
        "hourly_trend": hourly_trend,
    }
