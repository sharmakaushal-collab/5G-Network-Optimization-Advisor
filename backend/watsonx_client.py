"""
watsonx_client.py
IBM watsonx.ai integration using Llama-3 model via Space ID.
Generates natural-language optimization recommendations for 5G cells.
"""

import os
from ibm_watsonx_ai import Credentials
from ibm_watsonx_ai.foundation_models import ModelInference
from ibm_watsonx_ai.metanames import GenTextParamsMetaNames as GenParams

try:
    from config import IBM_API_KEY, IBM_URL, IBM_MODEL_ID
    from config import IBM_SPACE_ID
except ImportError:
    IBM_API_KEY  = os.getenv("IBM_API_KEY", "")
    IBM_SPACE_ID = os.getenv("IBM_SPACE_ID", "")
    IBM_URL      = os.getenv("IBM_URL", "https://jp-tok.ml.cloud.ibm.com")
    IBM_MODEL_ID = os.getenv("IBM_MODEL_ID", "meta-llama/llama-3-3-70b-instruct")


def _get_model() -> ModelInference:
    credentials = Credentials(url=IBM_URL, api_key=IBM_API_KEY)
    return ModelInference(
        model_id=IBM_MODEL_ID,
        credentials=credentials,
        space_id=IBM_SPACE_ID,
        params={
            GenParams.MAX_NEW_TOKENS: 400,
            GenParams.MIN_NEW_TOKENS: 80,
            GenParams.TEMPERATURE:    0.3,
            GenParams.TOP_P:          0.9,
            GenParams.REPETITION_PENALTY: 1.1,
        }
    )


def build_prompt(snapshot: dict, health: dict) -> str:
    """Build a structured prompt for IBM Granite based on cell KPIs."""
    status   = health.get("status", "Unknown")
    score    = health.get("overall_health", 0)
    bw       = snapshot.get("bandwidth_utilization", 0)
    lat      = snapshot.get("latency_ms", 0)
    pkt      = snapshot.get("packet_loss_pct", 0)
    sinr     = snapshot.get("sinr_db", 0)
    nrg      = snapshot.get("energy_kw", 0)
    hs       = snapshot.get("handover_success_rate", 0)
    se       = snapshot.get("spec_efficiency", 0)
    ues      = snapshot.get("connected_ues", 0)
    band     = snapshot.get("band", "n78")
    cell_id  = snapshot.get("cell_id", "CELL_000")

    prompt = f"""You are an expert 5G telecom network optimization engineer. Analyze the following 5G cell performance metrics and provide specific, actionable optimization recommendations.

Cell Information:
- Cell ID: {cell_id}
- Frequency Band: {band}
- Network Status: {status} (Health Score: {score}/100)

Current KPI Metrics:
- Bandwidth Utilization: {bw}% (threshold: warning >70%, critical >90%)
- Latency: {lat} ms (threshold: warning >20ms, critical >40ms)
- Packet Loss: {pkt}% (threshold: warning >1%, critical >3%)
- SINR: {sinr} dB (threshold: warning <5dB, critical <0dB)
- Energy Consumption: {nrg} kW (threshold: warning >4kW, critical >5kW)
- Handover Success Rate: {hs}% (threshold: warning <90%, critical <80%)
- Spectral Efficiency: {se} bits/s/Hz
- Connected UEs: {ues}

Based on these metrics, provide 3 specific optimization recommendations. For each recommendation:
1. Identify the specific issue
2. Provide a concrete technical solution using 5G NR standards
3. State the expected performance improvement

Recommendations:"""
    return prompt


def get_watsonx_recommendations(snapshot: dict, health: dict) -> dict:
    """
    Call IBM watsonx.ai Granite model and return structured result.
    Falls back gracefully if API call fails.
    """
    try:
        model  = _get_model()
        prompt = build_prompt(snapshot, health)
        result = model.generate_text(prompt=prompt)

        return {
            "source":  "IBM watsonx.ai (granite-13b-instruct-v2)",
            "cell_id": snapshot.get("cell_id"),
            "status":  health.get("status"),
            "score":   health.get("overall_health"),
            "insight": result.strip(),
            "success": True,
        }

    except Exception as e:
        return {
            "source":  "IBM watsonx.ai",
            "cell_id": snapshot.get("cell_id"),
            "status":  health.get("status"),
            "score":   health.get("overall_health"),
            "insight": f"watsonx.ai temporarily unavailable: {str(e)}",
            "success": False,
        }


def get_network_summary_insight(network_summary: dict) -> dict:
    """
    Ask IBM Granite for a high-level network health summary and strategy.
    """
    try:
        model = _get_model()
        s = network_summary
        prompt = f"""You are an IBM 5G Network AI Advisor. Based on the following network-wide KPIs, provide a concise executive summary and top 3 strategic recommendations to improve the network.

Network KPIs:
- Average Health Score: {s.get('avg_health_score')}/100
- Average Bandwidth Utilization: {s.get('avg_bandwidth_utilization')}%
- Average Latency: {s.get('avg_latency_ms')} ms
- Average Packet Loss: {s.get('avg_packet_loss_pct')}%
- Average Energy per Cell: {s.get('avg_energy_kw')} kW
- Total Connected UEs: {s.get('total_connected_ues')}
- Total Throughput: {s.get('total_throughput_gbps')} Gbps
- Critical Cells: {s.get('critical_cells_count')}
- Degraded Cells: {s.get('degraded_cells_count')}
- Healthy Cells: {s.get('healthy_cells_count')}
- Critical Alerts: {s.get('critical_alerts')}
- Warning Alerts: {s.get('warning_alerts')}

Provide:
1. A 2-sentence executive summary of the network health
2. Top 3 strategic recommendations with expected impact

Analysis:"""

        result = model.generate_text(prompt=prompt)
        return {
            "source":  "IBM watsonx.ai (granite-13b-instruct-v2)",
            "insight": result.strip(),
            "success": True,
        }
    except Exception as e:
        return {
            "source":  "IBM watsonx.ai",
            "insight": f"watsonx.ai unavailable: {str(e)}",
            "success": False,
        }
