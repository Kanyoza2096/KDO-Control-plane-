"""
Health Monitor Service v3.0 — Async-Native Autonomous System Health Watchdog.

v3.0 CHANGES:
  - Fully async-native (no threading.Thread, no time.sleep)
  - asyncio.Task replaces threading.Thread
  - await asyncio.sleep() replaces time.sleep()
  - UnifiedEventBus integration
  - All v2.0 features preserved
"""

import asyncio
import logging
from datetime import datetime, timezone
from typing import Any, Dict, Optional

logger = logging.getLogger("kanyoza.services.health_monitor")


class HealthMonitorService:
    """Monitors system health — FULLY ASYNC-NATIVE.

    v3.0: asyncio.Task, await asyncio.sleep, UnifiedEventBus.
    """

    def __init__(self, container=None, event_bus=None):
        self.container = container
        self._event_bus = event_bus
        self._running = False
        self._monitor_task: Optional[asyncio.Task] = None
        self._last_health_state: Dict[str, str] = {}
        self._last_summary_sent_date: Optional[str] = None
        self._last_health_check_time = 0.0
        self._last_health_snapshot: Dict[str, Dict[str, Any]] = {}
        self._last_health_evaluated_at: Optional[datetime] = None

        # Statistics
        self._checks_completed = 0
        self._alerts_sent = 0
        self._recovery_alerts_sent = 0

    # ═══════════════════════════════════════════════════════════════
    # LIFECYCLE (ASYNC)
    # ═══════════════════════════════════════════════════════════════

    @property
    def service_name(self) -> str:
        return "health_monitor"

    async def start(self):
        if self._running:
            return
        self._running = True
        self._monitor_task = asyncio.create_task(
            self._run_loop(),
            name="health-monitor-service",
        )
        logger.info("HealthMonitorService v3.0 started (async-native).")

    async def stop(self):
        self._running = False
        if self._monitor_task and not self._monitor_task.done():
            self._monitor_task.cancel()
            try:
                await self._monitor_task
            except asyncio.CancelledError:
                pass
        self._monitor_task = None
        logger.info("HealthMonitorService stopped.")

    async def check_health_async(self) -> dict:
        """Async health check for HealthProvider protocol.

        The monitor reports its cached snapshot. It must not recursively invoke
        the lifecycle health registry while the registry is checking this provider.
        """
        return self.health_check()

    # ═══════════════════════════════════════════════════════════════
    # EVENT BUS
    # ═══════════════════════════════════════════════════════════════

    def set_event_bus(self, event_bus) -> None:
        self._event_bus = event_bus

    async def _emit(self, event_name: str, payload: dict) -> None:
        if not self._event_bus:
            return
        try:
            if hasattr(self._event_bus, "publish"):
                result = self._event_bus.publish(event_name, payload)
                if asyncio.iscoroutine(result):
                    await result
        except Exception:
            pass

    # ═══════════════════════════════════════════════════════════════
    # MAIN LOOP (ASYNC)
    # ═══════════════════════════════════════════════════════════════

    async def _run_loop(self):
        await asyncio.sleep(15)  # Warm-up delay
        while self._running:
            try:
                now_ts = asyncio.get_event_loop().time()

                # Health check every 5 minutes
                if now_ts - self._last_health_check_time >= 300:
                    self._last_health_check_time = now_ts
                    await self._check_all_services()

                # Daily summary check
                self._check_daily_summary()

            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error("Health monitor loop error: %s", e)

            # Sleep in chunks for responsive shutdown
            for _ in range(30):
                if not self._running:
                    break
                await asyncio.sleep(1)

    # ═══════════════════════════════════════════════════════════════
    # CHECK ALL SERVICES (ASYNC)
    # ═══════════════════════════════════════════════════════════════

    async def _check_all_services(self):
        """Collect and persist one authoritative health/readiness snapshot."""
        services = await self._collect_service_health()
        self._checks_completed += 1
        evaluated_at = datetime.now(timezone.utc)

        for name, observation in services.items():
            current_status = str(observation.get("status", "unknown"))
            previous_status = self._last_health_state.get(name)
            if previous_status is not None and previous_status != current_status:
                is_operational = current_status in {"healthy", "degraded", "starting"}
                was_operational = previous_status in {"healthy", "degraded", "starting"}
                if is_operational and not was_operational:
                    self._recovery_alerts_sent += 1
                    emoji = "🟢"
                elif not is_operational and was_operational:
                    self._alerts_sent += 1
                    emoji = "🔴"
                else:
                    emoji = "🟡"
                self._send_alert(f"{emoji} <b>{name}</b>: {current_status.upper()}")
                await self._emit(
                    "health.state_changed",
                    {
                        "service": name,
                        "status": current_status,
                        "previous_status": previous_status,
                        "timestamp": evaluated_at.isoformat(),
                    },
                )
            self._last_health_state[name] = current_status

        self._last_health_snapshot = services
        self._last_health_evaluated_at = evaluated_at

    async def _collect_service_health(self) -> Dict[str, Dict[str, Any]]:
        """Collect runtime health and readiness without collapsing them into booleans."""
        services: Dict[str, Dict[str, Any]] = {}

        try:
            from lifecycle import health_registry
            reports = health_registry.check_all()
            if asyncio.iscoroutine(reports):
                reports = await reports
            for name, report in (reports or {}).items():
                status = getattr(getattr(report, "status", None), "value", None) or str(getattr(report, "status", "unknown"))
                metadata = dict(getattr(report, "metadata", {}) or {})
                services[name] = {
                    "status": str(status).lower(),
                    "domain": metadata.get("health_domain", "runtime"),
                    "checked_at": getattr(report, "checked_at", None).isoformat() if getattr(report, "checked_at", None) else None,
                    "last_success": getattr(report, "last_success", None).isoformat() if getattr(report, "last_success", None) else None,
                    "error": getattr(report, "error_message", None),
                    "metadata": metadata,
                }
        except Exception as exc:
            logger.debug("Health registry check failed: %s", exc)

        services["Redis"] = {"status": "healthy" if await self._check_redis() else "unhealthy", "domain": "infrastructure"}
        services["Supabase"] = {"status": "healthy" if await self._check_supabase() else "unhealthy", "domain": "infrastructure"}
        services["Gemini"] = {"status": "healthy" if self._check_gemini() else "unhealthy", "domain": "external_dependency"}

        try:
            from services.meta_engine import meta_engine
            if meta_engine._engines:
                snapshot = meta_engine.take_snapshot()
                for name, health in snapshot.engines.items():
                    services[f"Engine:{name}"] = {
                        "status": "healthy" if health.status.value == "nominal" else "degraded",
                        "domain": "runtime",
                        "metadata": {"source": "meta_engine"},
                    }
        except Exception:
            pass

        try:
            if self.container:
                from plugins.base import PluginRegistry
                registry = self.container.try_resolve(PluginRegistry)
                if registry:
                    health = registry.health_all()
                    for name, h in health.items():
                        raw_ok = bool(h.get("ok", False))
                        plugin_active = h.get("active")
                        if name == "facebook":
                            runtime_status = "healthy" if plugin_active is not False else "unhealthy"
                            readiness = "healthy" if raw_ok else "tenant_config_required"
                            services[f"Plugin:{name}"] = {
                                "status": runtime_status,
                                "domain": "runtime",
                                "readiness_status": readiness,
                                "readiness_domain": "connector_configuration",
                                "metadata": {
                                    "platform": name,
                                    "plugin_active": plugin_active,
                                    "connector_probe_ok": raw_ok,
                                    "error": h.get("error"),
                                },
                            }
                        else:
                            services[f"Plugin:{name}"] = {
                                "status": "healthy" if raw_ok else "degraded",
                                "domain": "runtime",
                                "metadata": h,
                            }
        except Exception:
            pass

        return services

    async def _check_redis(self) -> bool:
        try:
            if self.container:
                from core.redis_client import UpstashRedisClient
                redis = self.container.try_resolve(UpstashRedisClient)
                if redis and redis.is_available:
                    loop = asyncio.get_event_loop()
                    return await loop.run_in_executor(None, redis.ping)
        except Exception:
            pass
        return False

    async def _check_supabase(self) -> bool:
        try:
            if self.container:
                from supabase import Client as SupabaseClient
                supabase = self.container.try_resolve(SupabaseClient)
                if supabase:
                    loop = asyncio.get_event_loop()
                    res = await loop.run_in_executor(
                        None,
                        lambda: supabase.table("workspaces").select("id").limit(1).execute(),
                    )
                    return res is not None
        except Exception:
            pass
        return False

    def _check_gemini(self) -> bool:
        """Check Gemini via AIOrchestrator health."""
        try:
            if self.container:
                from ai.orchestrator import AIOrchestrator
                orch = self.container.try_resolve(AIOrchestrator)
                if orch:
                    health = orch.health()
                    return any(h.get("available", False) for h in health.values())
        except Exception:
            pass

        # Fallback: direct check via shared HttpClient (pooled, no bare requests)
        try:
            from services.gemini import gemini
            from utils.http_client import HttpClient
            if gemini.api_key:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash?key={gemini.api_key}"
                http = HttpClient("gemini_health", default_timeout=10.0)
                resp = http.get(url)
                return resp.status_code == 200
        except Exception:
            pass
        return False

    # ═══════════════════════════════════════════════════════════════
    # ALERTING (unchanged — sync is fine for HTTP)
    # ═══════════════════════════════════════════════════════════════

    def _send_alert(self, message: str) -> None:
        """Send alert via EmailService (Telegram). Fire-and-forget safe for sync callers."""
        try:
            from services.email_service import email_service
            msg = (
                f"⚠️ <b>Kanyoza Health Alert</b>\n"
                f"{message}\n"
                f"<i>{datetime.now(timezone.utc).strftime('%H:%M UTC')}</i>"
            )
            try:
                loop = asyncio.get_running_loop()
                loop.create_task(email_service.send_telegram(msg))
            except RuntimeError:
                # No running loop — best-effort sync bridge
                try:
                    asyncio.run(email_service.send_telegram(msg))
                except Exception as inner:
                    logger.error("Failed to send health alert (no loop): %s", inner)
        except Exception as exc:
            logger.error("Failed to send health alert: %s", exc)

    # ═══════════════════════════════════════════════════════════════
    # DAILY SUMMARY (unchanged)
    # ═══════════════════════════════════════════════════════════════

    def _check_daily_summary(self):
        now_utc = datetime.now(timezone.utc)
        today_str = now_utc.strftime("%Y-%m-%d")

        if self._last_summary_sent_date == today_str:
            return

        from config.settings import settings
        config_time = settings.daily_summary_time_utc or "08:00"
        try:
            target_hour, target_minute = map(int, config_time.split(":"))
        except Exception:
            target_hour, target_minute = 8, 0

        if now_utc.hour == target_hour and now_utc.minute == target_minute:
            self._send_daily_summary()
            self._last_summary_sent_date = today_str

    def _send_daily_summary(self):
        try:
            services = self._collect_service_health_sync()
            runtime = {
                name: obs for name, obs in services.items()
                if obs.get("domain") in {"runtime", "infrastructure", "external_dependency"}
                and obs.get("status") not in {"disabled", "not_configured", "tenant_config_required"}
            }
            operational = sum(1 for obs in runtime.values() if obs.get("status") in {"healthy", "degraded", "starting"})
            total_runtime = len(runtime)
            health_lines = []
            for name, obs in services.items():
                status = str(obs.get("status", "unknown")).upper()
                icon = {"HEALTHY":"🟢","DEGRADED":"🟡","STARTING":"🟡","UNHEALTHY":"🔴","UNKNOWN":"⚪","DISABLED":"⚪","NOT_CONFIGURED":"⚪","TENANT_CONFIG_REQUIRED":"🟡"}.get(status,"⚪")
                readiness = obs.get("readiness_status")
                suffix = f" · readiness={str(readiness).upper()}" if readiness else ""
                health_lines.append(f"• {icon} {name}: {status}{suffix}")
            evaluated = self._last_health_evaluated_at
            age = (datetime.now(timezone.utc) - evaluated).total_seconds() if evaluated else None
            evaluated_text = evaluated.strftime("%Y-%m-%d %H:%M:%S UTC") if evaluated else "UNKNOWN"
            age_text = f"{age:.0f}s" if age is not None else "UNKNOWN"
            summary = (
                f"📊 <b>Daily System Health Report</b>\n"
                f"━━━━━━━━━━━━━━━━━━━\n\n"
                f"💻 <b>Runtime</b>: {operational}/{total_runtime} operational\n\n"
                f"{chr(10).join(health_lines)}\n\n"
                f"<b>Health evaluated</b>: {evaluated_text}\n"
                f"<b>Snapshot age</b>: {age_text}\n"
            )
            try:
                from services.email_service import email_service
                try:
                    loop = asyncio.get_running_loop()
                    loop.create_task(email_service.send_telegram(summary))
                except RuntimeError:
                    asyncio.run(email_service.send_telegram(summary))
                logger.info("Daily health summary sent.")
            except Exception as exc:
                logger.error("Failed to send daily summary: %s", exc)
        except Exception as e:
            logger.error("Failed to generate daily summary: %s", e)

    def _collect_service_health_sync(self) -> Dict[str, Dict[str, Any]]:
        """Return the last asynchronously collected snapshot without blocking the event loop."""
        return {name: dict(observation) for name, observation in self._last_health_snapshot.items()}

    def get_health_snapshot(self) -> dict[str, Any]:
        """Expose truthful health state with freshness and readiness separation."""
        evaluated = self._last_health_evaluated_at
        age = (datetime.now(timezone.utc) - evaluated).total_seconds() if evaluated else None
        return {
            "evaluated_at": evaluated.isoformat() if evaluated else None,
            "snapshot_age_seconds": round(age, 2) if age is not None else None,
            "checks_completed": self._checks_completed,
            "services": self._collect_service_health_sync(),
        }

    # ═══════════════════════════════════════════════════════════════
    # STATISTICS
    # ═══════════════════════════════════════════════════════════════

    def get_stats(self) -> dict:
        services = self._collect_service_health_sync()
        runtime = [obs for obs in services.values() if obs.get("status") not in {"disabled", "not_configured", "tenant_config_required"}]
        operational = sum(1 for obs in runtime if obs.get("status") in {"healthy", "degraded", "starting"})
        return {
            "checks_completed": self._checks_completed,
            "alerts_sent": self._alerts_sent,
            "recovery_alerts_sent": self._recovery_alerts_sent,
            "services_monitored": len(services),
            "services_operational": operational,
            "services_runtime_total": len(runtime),
            "snapshot_age_seconds": self.get_health_snapshot().get("snapshot_age_seconds"),
        }

    def health_check(self) -> dict:
        stats = self.get_stats()
        if stats["services_runtime_total"] == 0:
            status = "unknown"
        elif stats["services_operational"] == stats["services_runtime_total"]:
            status = "healthy"
        elif stats["services_operational"] >= stats["services_runtime_total"] * 0.7:
            status = "degraded"
        else:
            status = "unhealthy"
        return {"status": status, "stats": stats, "snapshot": self.get_health_snapshot()}
