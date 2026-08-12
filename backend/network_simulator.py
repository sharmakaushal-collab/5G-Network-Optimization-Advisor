"""
network_simulator.py
Generates realistic synthetic 5G network metrics for multiple cells/towers.
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import random

CELL_IDS = [f"CELL_{i:03d}" for i in range(1, 13)]  # 12 cells

CELL_LOCATIONS = {
    cid: {"lat": 19.0 + random.uniform(-0.5, 0.5), "lon": 72.8 + random.uniform(-0.5, 0.5)}
    for cid in CELL_IDS
}

BAND_MAP = {
    "CELL_001": "n78", "CELL_002": "n77", "CELL_003": "n258",
    "CELL_004": "n78", "CELL_005": "n260", "CELL_006": "n77",
    "CELL_007": "n78", "CELL_008": "n258", "CELL_009": "n260",
    "CELL_010": "n77", "CELL_011": "n78", "CELL_012": "n258",
}

# Traffic load profiles (hour-of-day multiplier: 0–1)
HOURLY_PROFILE = [
    0.15, 0.10, 0.08, 0.07, 0.08, 0.12,
    0.30, 0.55, 0.75, 0.82, 0.85, 0.88,
    0.90, 0.88, 0.85, 0.80, 0.82, 0.92,
    0.95, 1.00, 0.95, 0.85, 0.70, 0.45,
]


def _traffic_multiplier(dt: datetime) -> float:
    base = HOURLY_PROFILE[dt.hour]
    # Weekend dip
    if dt.weekday() >= 5:
        base *= 0.80
    return base + np.random.normal(0, 0.04)


def generate_snapshot(cell_id: str, dt: datetime) -> dict:
    """Return one metric snapshot for a cell at a given timestamp."""
    rng = np.random.default_rng(seed=int(dt.timestamp()) % 100000 + hash(cell_id) % 10000)

    load = float(np.clip(_traffic_multiplier(dt) + rng.normal(0, 0.05), 0.05, 1.0))

    # Bandwidth: 100–400 Mbps per cell, scaled by load
    bw_capacity = rng.uniform(200, 400)
    bandwidth_utilization = float(np.clip(load + rng.normal(0, 0.06), 0, 1))
    bandwidth_mbps = round(bw_capacity * bandwidth_utilization, 2)

    # Latency: 1–50 ms, higher under congestion
    base_latency = 2.0
    latency_ms = round(float(base_latency + 45 * (bandwidth_utilization ** 3) + rng.exponential(1.5)), 2)

    # Packet loss: 0–8 %, worse when overloaded
    packet_loss = round(float(np.clip(rng.exponential(0.5) * bandwidth_utilization ** 2, 0, 8)), 3)

    # Signal quality (RSRP dBm): -140 to -44
    rsrp = round(float(rng.uniform(-120, -50) + (1 - bandwidth_utilization) * 20), 1)

    # SINR (dB): -10 to 30
    sinr = round(float(rng.uniform(-5, 30) - bandwidth_utilization * 8), 1)

    # Connected UEs (devices)
    max_ues = int(rng.integers(200, 600))
    connected_ues = int(np.clip(int(max_ues * load + rng.normal(0, 10)), 0, max_ues))

    # Throughput (Gbps aggregate)
    throughput_gbps = round(bandwidth_mbps * connected_ues / 1000, 3)

    # Energy consumption (kW)
    idle_power = rng.uniform(0.8, 1.5)
    energy_kw = round(float(idle_power + 3.5 * bandwidth_utilization + rng.normal(0, 0.1)), 2)

    # Spectrum efficiency (bits/s/Hz)
    spec_efficiency = round(float(np.clip(rng.uniform(3, 8) * (1 - 0.4 * bandwidth_utilization), 1, 8)), 2)

    # Handover success rate (%)
    handover_rate = round(float(np.clip(98 - 15 * bandwidth_utilization + rng.normal(0, 1), 70, 99.9)), 1)

    return {
        "timestamp": dt.isoformat(),
        "cell_id": cell_id,
        "band": BAND_MAP[cell_id],
        "lat": CELL_LOCATIONS[cell_id]["lat"],
        "lon": CELL_LOCATIONS[cell_id]["lon"],
        "bandwidth_utilization": round(bandwidth_utilization * 100, 1),   # %
        "bandwidth_mbps": bandwidth_mbps,
        "latency_ms": latency_ms,
        "packet_loss_pct": packet_loss,
        "rsrp_dbm": rsrp,
        "sinr_db": sinr,
        "connected_ues": connected_ues,
        "throughput_gbps": throughput_gbps,
        "energy_kw": energy_kw,
        "spec_efficiency": spec_efficiency,
        "handover_success_rate": handover_rate,
    }


def generate_current_metrics() -> list[dict]:
    """Live snapshot for all cells at current time."""
    now = datetime.now()
    return [generate_snapshot(cid, now) for cid in CELL_IDS]


def generate_historical_metrics(hours: int = 24) -> list[dict]:
    """Time-series for all cells over the last `hours` hours."""
    now = datetime.now().replace(minute=0, second=0, microsecond=0)
    records = []
    for h in range(hours, 0, -1):
        ts = now - timedelta(hours=h)
        for cid in CELL_IDS:
            records.append(generate_snapshot(cid, ts))
    return records
