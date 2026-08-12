"""
ai_chat.py
5G Network AI Chat Agent — answers questions about the network using live data.
Works with or without IBM watsonx.ai (falls back to built-in AI engine).
"""

import re
import pandas as pd
from network_simulator import generate_current_metrics, generate_historical_metrics
from ai_analyzer import analyze_network, compute_cell_health, generate_recommendations

# ── Try watsonx ───────────────────────────────────────────────────────────────
try:
    from ibm_watsonx_ai import Credentials
    from ibm_watsonx_ai.foundation_models import ModelInference
    from ibm_watsonx_ai.metanames import GenTextParamsMetaNames as GenParams
    from config import IBM_API_KEY, IBM_URL, IBM_MODEL_ID, IBM_SPACE_ID
    _WATSONX_AVAILABLE = True
except Exception:
    _WATSONX_AVAILABLE = False


def _get_model():
    credentials = Credentials(url=IBM_URL, api_key=IBM_API_KEY)
    return ModelInference(
        model_id=IBM_MODEL_ID,
        credentials=credentials,
        space_id=IBM_SPACE_ID,
        params={
            GenParams.MAX_NEW_TOKENS: 500,
            GenParams.TEMPERATURE:    0.4,
            GenParams.TOP_P:          0.9,
            GenParams.REPETITION_PENALTY: 1.1,
        }
    )


# ── Context builder ───────────────────────────────────────────────────────────
def _build_network_context() -> tuple[dict, str]:
    """Fetch live data and build a text summary for the AI context."""
    current    = generate_current_metrics()
    historical = generate_historical_metrics(hours=6)
    analysis   = analyze_network(current, historical)
    ns         = analysis["network_summary"]

    context_text = f"""
Current 5G Network Status:
- Network Health Score: {ns['avg_health_score']}/100
- Average Bandwidth Utilization: {ns['avg_bandwidth_utilization']}%
- Average Latency: {ns['avg_latency_ms']} ms
- Average Packet Loss: {ns['avg_packet_loss_pct']}%
- Average Energy per Cell: {ns['avg_energy_kw']} kW
- Total Connected UEs (devices): {ns['total_connected_ues']}
- Total Network Throughput: {ns['total_throughput_gbps']} Gbps
- Critical Cells: {ns['critical_cells_count']} ({', '.join(analysis['critical_cells']) or 'None'})
- Degraded Cells: {ns['degraded_cells_count']} ({', '.join(analysis['degraded_cells']) or 'None'})
- Healthy Cells: {ns['healthy_cells_count']}
- Critical Alerts: {ns['critical_alerts']}
- Warning Alerts: {ns['warning_alerts']}

Top Issues by Category: {', '.join(f"{k}:{v}" for k,v in list(analysis['recommendation_categories'].items())[:5])}
""".strip()

    return analysis, context_text


# ── Keyword-based local AI (no watsonx needed) ────────────────────────────────
def _local_chat(question: str, analysis: dict, context: str) -> str:
    """Rule-based intelligent responses using live network data."""
    q   = question.lower()
    ns  = analysis["network_summary"]
    cells = analysis["cells"]

    # Health / status
    if any(w in q for w in ["health", "status", "overall", "how is", "network doing", "summary"]):
        score = ns["avg_health_score"]
        label = "Healthy ✅" if score >= 80 else "Degraded ⚠️" if score >= 55 else "Critical 🔴"
        return (f"**Network Health: {score}/100 — {label}**\n\n"
                f"• {ns['healthy_cells_count']} cells healthy, {ns['degraded_cells_count']} degraded, {ns['critical_cells_count']} critical\n"
                f"• {ns['critical_alerts']} critical alerts, {ns['warning_alerts']} warnings active\n"
                f"• Total connected devices: {ns['total_connected_ues']:,}\n"
                f"• Network throughput: {ns['total_throughput_gbps']} Gbps")

    # Bandwidth
    if any(w in q for w in ["bandwidth", "congestion", "utilization", "capacity", "traffic"]):
        high = [c for c in cells if c["bandwidth_utilization"] >= 80]
        resp = f"**Bandwidth Utilization: Avg {ns['avg_bandwidth_utilization']}%**\n\n"
        if high:
            resp += f"⚠️ {len(high)} cells with high bandwidth (≥80%):\n"
            for c in sorted(high, key=lambda x: -x["bandwidth_utilization"])[:4]:
                resp += f"  • {c['cell_id']}: {c['bandwidth_utilization']}% ({c['status']})\n"
        else:
            resp += "✅ All cells within normal bandwidth range."
        resp += f"\n💡 Recommendation: {'Activate Carrier Aggregation and load balancing immediately.' if ns['avg_bandwidth_utilization'] > 80 else 'Monitor and schedule proactive capacity review.'}"
        return resp

    # Latency
    if any(w in q for w in ["latency", "delay", "slow", "response time", "lag"]):
        high_lat = [c for c in cells if c["latency_ms"] >= 20]
        resp = f"**Average Latency: {ns['avg_latency_ms']} ms**\n\n"
        if high_lat:
            resp += f"⚠️ {len(high_lat)} cells with elevated latency:\n"
            for c in sorted(high_lat, key=lambda x: -x["latency_ms"])[:4]:
                resp += f"  • {c['cell_id']}: {c['latency_ms']} ms\n"
            resp += "\n💡 Deploy Mobile Edge Computing (MEC) nodes and optimize URLLC slicing."
        else:
            resp += "✅ Latency is within 5G SLA targets across all cells."
        return resp

    # Energy
    if any(w in q for w in ["energy", "power", "consumption", "electricity", "efficiency"]):
        high_e = [c for c in cells if c["energy_kw"] >= 4]
        resp = f"**Average Energy Consumption: {ns['avg_energy_kw']} kW per cell**\n\n"
        if high_e:
            resp += f"🔋 {len(high_e)} cells with high energy usage:\n"
            for c in sorted(high_e, key=lambda x: -x["energy_kw"])[:4]:
                resp += f"  • {c['cell_id']}: {c['energy_kw']} kW\n"
            resp += "\n💡 Enable AI-driven cell sleep mode during off-peak hours (2–6 AM) and dynamic power scaling."
        else:
            resp += "✅ Energy consumption is within normal operating range."
        return resp

    # Critical cells
    if any(w in q for w in ["critical", "worst", "problem", "issue", "fault", "alert", "alarm"]):
        crit = analysis["critical_cells"]
        deg  = analysis["degraded_cells"]
        resp = f"**{ns['critical_alerts']} Critical Alerts, {ns['warning_alerts']} Warnings**\n\n"
        if crit:
            resp += f"🔴 Critical cells ({len(crit)}): {', '.join(crit)}\n"
        if deg:
            resp += f"🟡 Degraded cells ({len(deg)}): {', '.join(deg)}\n"
        if not crit and not deg:
            resp += "✅ No critical or degraded cells detected."
        resp += f"\n💡 Immediate action required on: {crit[0] if crit else 'None'}"
        return resp

    # Specific cell query
    cell_match = re.search(r'cell[_\s]?(\d+)', q)
    if cell_match:
        num    = cell_match.group(1).zfill(3)
        cid    = f"CELL_{num}"
        cell   = next((c for c in cells if c["cell_id"] == cid), None)
        if cell:
            return (f"**{cid} — {cell['status']} (Health: {cell['overall_health']}/100)**\n\n"
                    f"• Band: {cell['band']}\n"
                    f"• Bandwidth: {cell['bandwidth_utilization']}%\n"
                    f"• Latency: {cell['latency_ms']} ms\n"
                    f"• Packet Loss: {cell['packet_loss_pct']}%\n"
                    f"• SINR: {cell['sinr_db']} dB\n"
                    f"• Energy: {cell['energy_kw']} kW\n"
                    f"• Connected UEs: {cell['connected_ues']}\n"
                    f"• Congestion Level: {cell['congestion_level']}\n\n"
                    f"💡 Top issue: {cell['recommendations'][0]['issue'] if cell['recommendations'] else 'None'}")
        return f"Cell {cid} not found. Available cells: CELL_001 to CELL_012."

    # Recommendations
    if any(w in q for w in ["recommend", "fix", "improve", "optimize", "suggestion", "what should", "how to"]):
        cats = analysis["recommendation_categories"]
        top  = sorted(cats.items(), key=lambda x: -x[1])[:3]
        resp = "**Top Optimization Recommendations:**\n\n"
        for i, cell in enumerate(sorted(cells, key=lambda x: x["overall_health"])[:3], 1):
            recs = cell.get("recommendations", [])
            crit_rec = next((r for r in recs if r["priority"] == "Critical"), recs[0] if recs else None)
            if crit_rec:
                resp += f"{i}. **{cell['cell_id']}** [{cell['status']}]: {crit_rec['issue']}\n"
                resp += f"   → {crit_rec['recommendation'][:120]}...\n\n"
        resp += f"📊 Main categories needing attention: {', '.join(c for c,_ in top)}"
        return resp

    # Anomalies
    if any(w in q for w in ["anomal", "unusual", "detect", "abnormal", "outlier"]):
        anom = analysis.get("anomaly_summary", [])
        if anom:
            resp = f"**{len(anom)} anomalous cells detected by Isolation Forest AI:**\n\n"
            for a in anom[:5]:
                resp += f"• {a['cell_id']}: anomaly score {a['anomaly_score']:.3f}\n"
            resp += "\n💡 Investigate these cells for unusual traffic patterns or hardware issues."
        else:
            resp = "✅ No anomalies detected in the current monitoring window."
        return resp

    # UEs / devices
    if any(w in q for w in ["ue", "device", "user", "connected", "subscriber"]):
        top_ues = sorted(cells, key=lambda x: -x["connected_ues"])[:3]
        resp = f"**Total Connected UEs: {ns['total_connected_ues']:,}**\n\n"
        resp += "Top 3 busiest cells:\n"
        for c in top_ues:
            resp += f"  • {c['cell_id']}: {c['connected_ues']} UEs ({c['bandwidth_utilization']}% BW)\n"
        return resp

    # Throughput
    if any(w in q for w in ["throughput", "speed", "gbps", "mbps", "data rate"]):
        return (f"**Total Network Throughput: {ns['total_throughput_gbps']} Gbps**\n\n"
                f"• Average per cell: {round(ns['total_throughput_gbps']/12, 2)} Gbps\n"
                f"• Connected devices: {ns['total_connected_ues']:,}\n"
                f"• Bandwidth utilization: {ns['avg_bandwidth_utilization']}%\n\n"
                f"💡 {'Network is near capacity — consider spectrum expansion.' if ns['avg_bandwidth_utilization'] > 80 else 'Throughput levels are healthy.'}")

    # Help / capabilities
    if any(w in q for w in ["help", "what can", "capabilities", "ask", "hello", "hi"]):
        return ("**Hello! I'm your 5G Network AI Assistant 🛰️**\n\n"
                "I can answer questions about your live network. Try asking:\n\n"
                "• *What is the network health status?*\n"
                "• *Which cells are critical?*\n"
                "• *Show me bandwidth utilization*\n"
                "• *What is the latency across the network?*\n"
                "• *How is the energy consumption?*\n"
                "• *Tell me about CELL_001*\n"
                "• *What are the top recommendations?*\n"
                "• *Are there any anomalies?*\n"
                "• *How many devices are connected?*")

    # Default — give general summary
    return (f"**Live Network Summary:**\n\n"
            f"• Health Score: {ns['avg_health_score']}/100\n"
            f"• Bandwidth: {ns['avg_bandwidth_utilization']}% | Latency: {ns['avg_latency_ms']} ms\n"
            f"• UEs: {ns['total_connected_ues']:,} | Throughput: {ns['total_throughput_gbps']} Gbps\n"
            f"• Alerts: {ns['critical_alerts']} critical, {ns['warning_alerts']} warnings\n\n"
            f"Try asking about: bandwidth, latency, energy, critical cells, recommendations, or a specific cell like CELL_001.")


# ── Main chat function ─────────────────────────────────────────────────────────
def chat_with_agent(question: str) -> dict:
    """
    Main entry point. Tries watsonx first, falls back to local AI.
    """
    analysis, context = _build_network_context()

    # Try IBM watsonx.ai first
    if _WATSONX_AVAILABLE:
        try:
            model  = _get_model()
            prompt = f"""You are an expert 5G Network AI Advisor. Answer the user's question using the live network data below.
Be concise, technical, and actionable. Use bullet points. Keep answer under 200 words.

{context}

User Question: {question}

Answer:"""
            result = model.generate_text(prompt=prompt)
            return {
                "answer":  result.strip(),
                "source":  "IBM watsonx.ai (Llama-3.3-70B)",
                "success": True,
                "context": context,
            }
        except Exception:
            pass  # Fall through to local AI

    # Local AI fallback
    answer = _local_chat(question, analysis, context)
    return {
        "answer":  answer,
        "source":  "5G Network AI Engine (Built-in)",
        "success": True,
        "context": context,
    }
