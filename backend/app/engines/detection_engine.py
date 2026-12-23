from __future__ import annotations

import statistics
from typing import Any


DEFAULT_THRESHOLDS = {
    "response_time_warning_ms": 500.0,
    "response_time_critical_ms": 1500.0,
    "error_rate_warning": 0.02,
    "error_rate_critical": 0.08,
    "pool_utilization_warning": 0.80,
    "pool_utilization_critical": 0.95,
    "cpu_utilization_warning": 0.75,
    "cpu_utilization_critical": 0.90,
}


def detect_anomalies_from_metrics(
    service_metrics: list[dict[str, Any]],
    thresholds: dict[str, float] | None = None,
) -> list[dict[str, Any]]:
    """
    Deterministic rule-based + z-score anomaly detection.
    Never claims live telemetry unless caller supplies live telemetry.
    """
    rules = {**DEFAULT_THRESHOLDS, **(thresholds or {})}
    findings: list[dict[str, Any]] = []

    latencies = [float(m["response_time_ms"]) for m in service_metrics if m.get("response_time_ms") is not None]
    mean_lat = statistics.mean(latencies) if len(latencies) >= 3 else None
    std_lat = statistics.stdev(latencies) if len(latencies) >= 3 else 0.0

    for item in service_metrics:
        service = item.get("service", "Unknown")
        reasons: list[str] = []
        severity = "LOW"

        rt = item.get("response_time_ms")
        if rt is not None:
            rt = float(rt)
            if rt >= rules["response_time_critical_ms"]:
                reasons.append(f"Elevated latency ({rt:.0f} ms >= {rules['response_time_critical_ms']:.0f} ms critical threshold)")
                severity = "HIGH"
            elif rt >= rules["response_time_warning_ms"]:
                reasons.append(f"Latency warning ({rt:.0f} ms >= {rules['response_time_warning_ms']:.0f} ms warning threshold)")
                severity = max(severity, "MEDIUM", key=_sev_rank)

            if mean_lat is not None and std_lat > 0:
                z = (rt - mean_lat) / std_lat
                if z >= 1.8:
                    reasons.append(f"Statistical latency outlier (z-score={z:.2f})")

        err_rate = item.get("error_rate")
        if err_rate is not None:
            err_rate = float(err_rate)
            if err_rate >= rules["error_rate_critical"]:
                reasons.append(f"High error rate ({err_rate * 100:.1f}%)")
                severity = "HIGH"
            elif err_rate >= rules["error_rate_warning"]:
                reasons.append(f"Elevated error rate ({err_rate * 100:.1f}%)")
                severity = max(severity, "MEDIUM", key=_sev_rank)

        pool_util = item.get("db_pool_utilization")
        if pool_util is not None:
            pool_util = float(pool_util)
            if pool_util >= rules["pool_utilization_critical"]:
                reasons.append(f"Database connection pool exhaustion ({pool_util * 100:.0f}% used)")
                severity = "HIGH"
            elif pool_util >= rules["pool_utilization_warning"]:
                reasons.append(f"Database connection pool nearing capacity ({pool_util * 100:.0f}% used)")
                severity = max(severity, "MEDIUM", key=_sev_rank)

        cpu_util = item.get("cpu_utilization")
        if cpu_util is not None:
            cpu_util = float(cpu_util)
            if cpu_util >= rules["cpu_utilization_critical"]:
                reasons.append(f"Critical CPU saturation ({cpu_util * 100:.0f}%)")
                severity = "HIGH"
            elif cpu_util >= rules["cpu_utilization_warning"]:
                reasons.append(f"High CPU utilization ({cpu_util * 100:.0f}%)")
                severity = max(severity, "MEDIUM", key=_sev_rank)

        if reasons:
            findings.append(
                {
                    "service": service,
                    "event": reasons[0],
                    "reasons": reasons,
                    "severity": severity,
                    "detection_status": "DETECTED",
                    "method": "rule_based_and_zscore",
                }
            )

    return findings


def _sev_rank(sev: str) -> int:
    return {"LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}.get(sev, 0)
