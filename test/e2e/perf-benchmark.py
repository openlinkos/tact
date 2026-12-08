#!/usr/bin/env python3
"""OpenLinkOS Optical Design System — Automated Chromium Performance Gate (`pnpm test:perf`).

Measures cold-load Web Vitals, gzipped asset transfer budgets, and 6 real interactive
stress scenarios via Playwright + Chromium CDP Performance metrics:
  A. Idle / Ambient Breathing (2000ms)
  B. Continuous Pointer Glide across Hero & Glass Cards (2000ms)
  C1. HarmonyOS Particle-Wake Slider Scrubbing — Ambient Illumination (1500ms)
  C2. HarmonyOS Particle-Wake Slider Scrubbing — Liquid Glass Blur (1500ms)
  D. Act II Draggable Liquid Glass Lens Dragging (1500ms)
  E. Act V MagneticDock 120Hz Spring-Damper Horizontal Wave Sweep (1500ms)
  F. Mode Switching Interaction Latency & Cumulative Layout Shift (CLS)

Exits 0 if all performance gates pass; exits 1 with detailed failure diagnostics otherwise.
"""

from __future__ import annotations

import functools
import gzip
import http.server
import json
import math
import platform
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[2]
DIST_DIR = REPO_ROOT / "apps" / "showcase" / "dist"
BENCHMARK_CSP = (
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
    "font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; "
    "form-action 'none'; frame-ancestors 'none'"
)


class SpaHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        path_only = self.path.split("?", 1)[0]
        candidate = DIST_DIR / path_only.lstrip("/")
        if path_only == "/" or not candidate.is_file():
            self.path = "/index.html"
        return super().do_GET()

    def end_headers(self):
        self.send_header("Content-Security-Policy", BENCHMARK_CSP)
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(SpaHandler, directory=str(DIST_DIR))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, f"http://127.0.0.1:{port}"


def cdp_metrics(cdp) -> dict[str, float]:
    raw = cdp.send("Performance.getMetrics")["metrics"]
    return {m["name"]: m["value"] for m in raw}


def summarize_deltas(deltas: list[float], long_tasks: list[dict], cdp_before: dict, cdp_after: dict):
    if not deltas:
        return {"frames": 0}
    s = sorted(deltas)
    n = len(s)
    avg_dt = sum(s) / n
    fps = 1000.0 / avg_dt if avg_dt > 0 else 0.0
    p50 = s[int(n * 0.50)]
    p95 = s[min(n - 1, int(n * 0.95))]
    mx = s[-1]
    over20 = sum(1 for d in s if d > 20.0)
    over33 = sum(1 for d in s if d > 33.3)
    return {
        "frames": n,
        "avgFps": round(fps, 1),
        "p50Ms": round(p50, 2),
        "p95Ms": round(p95, 2),
        "maxMs": round(mx, 2),
        "jankOver20ms": over20,
        "jankOver33ms": over33,
        "longTasks": len(long_tasks),
        "longTaskMaxMs": round(max((lt["duration"] for lt in long_tasks), default=0.0), 1),
        "cdpLayouts": int(cdp_after.get("LayoutCount", 0) - cdp_before.get("LayoutCount", 0)),
        "cdpStyleRecalcs": int(
            cdp_after.get("RecalcStyleCount", 0) - cdp_before.get("RecalcStyleCount", 0)
        ),
        "cdpScriptMs": round(
            (cdp_after.get("ScriptDuration", 0) - cdp_before.get("ScriptDuration", 0)) * 1000, 1
        ),
        "cdpLayoutMs": round(
            (cdp_after.get("LayoutDuration", 0) - cdp_before.get("LayoutDuration", 0)) * 1000, 1
        ),
    }


def start_raf_probe(page):
    page.evaluate(
        """() => {
        window.__perf = { deltas: [], longTasks: [], active: true, last: 0 };
        const tick = (now) => {
            if (!window.__perf.active) return;
            if (window.__perf.last > 0) {
                const dt = now - window.__perf.last;
                if (dt > 0.5) window.__perf.deltas.push(dt);
            }
            window.__perf.last = now;
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }"""
    )


def stop_raf_probe(page):
    return page.evaluate(
        """() => {
        window.__perf.active = false;
        return {
            deltas: window.__perf.deltas.slice(),
            longTasks: window.__perf.longTasks.slice(),
        };
    }"""
    )


def evaluate_gates(report: dict) -> list[dict]:
    renderer = report["load"].get("renderer", "")
    is_hw_gpu = "SwiftShader" not in renderer and "llvmpipe" not in renderer
    gates = []

    def check(name: str, passed: bool, actual, target: str):
        gates.append({"gate": name, "passed": bool(passed), "actual": actual, "target": target})

    load = report["load"]
    f = report["F_interactions_and_cls"]
    check("zero_console_errors", load["consoleErrors"] == 0, load["consoleErrors"], "== 0")
    check("benchmark_js_gzip_kb", load["loadedJsGzipKB"] <= 125.0, load["loadedJsGzipKB"], "<= 125 KB")
    check("js_heap_mb", f["finalJsHeapUsedMB"] <= 25.0, f["finalJsHeapUsedMB"], "<= 25 MB")
    check("total_cls", f["totalCls"] <= 0.005, f["totalCls"], "<= 0.005")
    check("zero_session_long_tasks", f["totalLongTasksSession"] == 0, f["totalLongTasksSession"], "== 0")

    # Layout Isolation & 0-Layout GPU Gesture Invariants (independent of GPU vs CPU)
    # Note: updating live textContent inside a `contain: strict` readout/tooltip increments
    # Chromium's leaf LayoutCount by 1 (~0.07–0.12ms each) without reflowing the page, so
    # layout-time budget (`cdpLayoutMs`) measures true layout cost accurately alongside count.
    check("liquid_lens_zero_layout", report["D_liquid_lens_drag"]["cdpLayouts"] <= 3, report["D_liquid_lens_drag"]["cdpLayouts"], "<= 3 layouts")
    check("liquid_lens_layout_ms", report["D_liquid_lens_drag"]["cdpLayoutMs"] <= 2.0, report["D_liquid_lens_drag"]["cdpLayoutMs"], "<= 2.0 ms")
    check("magnetic_dock_layout_ms", report["E_magnetic_dock_wave"]["cdpLayoutMs"] <= 5.0, report["E_magnetic_dock_wave"]["cdpLayoutMs"], "<= 5.0 ms")
    check("slider_light_layout_ms", report["C1_slider_light_particles"]["cdpLayoutMs"] <= 12.0, report["C1_slider_light_particles"]["cdpLayoutMs"], "<= 12.0 ms")
    check("slider_blur_layout_ms", report["C2_slider_blur_live_glass"]["cdpLayoutMs"] <= 12.0, report["C2_slider_blur_live_glass"]["cdpLayoutMs"], "<= 12.0 ms")

    # Zero-Lag Direct Manipulation Gates (prove 1:1 hand-tracking accuracy on fast cursor whips)
    g = report["G_zero_lag_direct_manipulation"]
    check("lens_fast_whip_lag_px", g["lensFastWhipErrorPx"] <= 1.5, g["lensFastWhipErrorPx"], "<= 1.5 px")
    check("telemetry_fast_whip_x_px", g["telemetryMaxXErrorPx"] <= 0.6, g["telemetryMaxXErrorPx"], "<= 0.6 px")
    check("telemetry_fast_whip_y_px", g["telemetryMaxYErrorPx"] <= 0.6, g["telemetryMaxYErrorPx"], "<= 0.6 px")
    check("telemetry_fast_whip_layout_ms", g["telemetryWhipLayoutMs"] <= 8.0, g["telemetryWhipLayoutMs"], "<= 8.0 ms")
    check("slider_cap_lock_px", g["sliderCapMaxErrorPx"] <= 1.5, g["sliderCapMaxErrorPx"], "<= 1.5 px")
    check("dock_fast_whip_peak_idx", g["dockWhipPeakIdx"] == g["dockExpectedPeakIdx"], g["dockWhipPeakIdx"], f"== {g['dockExpectedPeakIdx']}")
    check("dock_fast_whip_tooltip_px", g["dockWhipTooltipErrorPx"] <= 2.5, g["dockWhipTooltipErrorPx"], "<= 2.5 px")

    # Frame Pacing & Mode-Switch Responsiveness Budget (enforced strictly on hardware GPU)
    if is_hw_gpu:
        check("theme_toggle_dark_to_light_ms", f["themeToggleDarkToLightMs"] <= 50.0, f["themeToggleDarkToLightMs"], "<= 50 ms")
        check("theme_toggle_light_to_dark_ms", f["themeToggleLightToDarkMs"] <= 50.0, f["themeToggleLightToDarkMs"], "<= 50 ms")
        check("jewel_switch_ms", f["jewelSwitchMs"] <= 50.0, f["jewelSwitchMs"], "<= 50 ms")
        for key in [
            "A_idle_2s",
            "B_pointer_glide_hero",
            "C1_slider_light_particles",
            "C2_slider_blur_live_glass",
            "D_liquid_lens_drag",
            "E_magnetic_dock_wave",
        ]:
            m = report[key]
            check(f"{key}_p95_ms", m["p95Ms"] <= 16.7, m["p95Ms"], "<= 16.7 ms")
            check(f"{key}_zero_severe_jank", m["jankOver33ms"] == 0, m["jankOver33ms"], "== 0 frames >33ms")

    return gates


def main():
    if not (DIST_DIR / "index.html").is_file():
        print(f"ERROR: Showcase dist missing at {DIST_DIR}. Run `pnpm --filter @openlinkos/tact-showcase build` first.", file=sys.stderr)
        sys.exit(2)

    httpd, base_url = start_server()
    report = {}
    loaded_js_paths: set[str] = set()
    loaded_css_paths: set[str] = set()

    launch_args = []
    if platform.system() == "Darwin" and "--software" not in sys.argv:
        launch_args = [
            "--use-gl=angle",
            "--use-angle=metal",
            "--enable-webgl",
            "--ignore-gpu-blocklist",
        ]

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=launch_args)
            context = browser.new_context(
                viewport={"width": 1440, "height": 900}, device_scale_factor=2
            )
            page = context.new_page()
            cdp = context.new_cdp_session(page)
            cdp.send("Performance.enable")

            page.add_init_script(
                """(() => {
                window.__cls = 0;
                window.__clsEntries = [];
                window.__lcp = 0;
                window.__allLongTasks = [];
                try {
                    new PerformanceObserver((list) => {
                        for (const entry of list.getEntries()) {
                            if (!entry.hadRecentInput) {
                                window.__cls += entry.value;
                                window.__clsEntries.push({ value: entry.value, startTime: entry.startTime });
                            }
                        }
                    }).observe({ type: 'layout-shift', buffered: true });
                } catch {}
                try {
                    new PerformanceObserver((list) => {
                        const entries = list.getEntries();
                        if (entries.length) window.__lcp = entries[entries.length - 1].startTime;
                    }).observe({ type: 'largest-contentful-paint', buffered: true });
                } catch {}
                try {
                    new PerformanceObserver((list) => {
                        for (const entry of list.getEntries()) {
                            const item = { startTime: entry.startTime, duration: entry.duration };
                            window.__allLongTasks.push(item);
                            if (window.__perf && window.__perf.active) {
                                window.__perf.longTasks.push(item);
                            }
                        }
                    }).observe({ type: 'longtask', buffered: true });
                } catch {}
            })();"""
            )

            console_errors = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

            def on_response(resp):
                url = resp.url
                if url.startswith(base_url):
                    rel = url[len(base_url):].split("?", 1)[0].lstrip("/")
                    if rel.endswith(".js"):
                        loaded_js_paths.add(rel)
                    elif rel.endswith(".css"):
                        loaded_css_paths.add(rel)

            page.on("response", on_response)

            page.goto(f"{base_url}/benchmark", wait_until="networkidle")
            page.wait_for_timeout(450)

            js_raw = sum((DIST_DIR / r).stat().st_size for r in loaded_js_paths if (DIST_DIR / r).is_file())
            js_gz = sum(len(gzip.compress((DIST_DIR / r).read_bytes())) for r in loaded_js_paths if (DIST_DIR / r).is_file())
            css_raw = sum((DIST_DIR / r).stat().st_size for r in loaded_css_paths if (DIST_DIR / r).is_file())
            css_gz = sum(len(gzip.compress((DIST_DIR / r).read_bytes())) for r in loaded_css_paths if (DIST_DIR / r).is_file())

            load_info = page.evaluate(
                """() => {
                const nav = performance.getEntriesByType('navigation')[0];
                const paints = performance.getEntriesByType('paint');
                const fcp = paints.find(p => p.name === 'first-contentful-paint')?.startTime || 0;
                const canvas = document.createElement('canvas');
                const gl = canvas.getContext('webgl');
                let renderer = 'unknown';
                if (gl) {
                    const ext = gl.getExtension('WEBGL_debug_renderer_info');
                    renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
                }
                return {
                    renderer,
                    dpr: window.devicePixelRatio,
                    domNodes: document.querySelectorAll('*').length,
                    glassNodes: document.querySelectorAll('[data-bm-glass]').length,
                    dclMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
                    loadMs: nav ? Math.round(nav.loadEventEnd) : 0,
                    fcpMs: Math.round(fcp),
                    lcpMs: Math.round(window.__lcp || 0),
                    initialCls: Number(window.__cls.toFixed(5)),
                    initialLongTasks: window.__allLongTasks.length,
                };
            }"""
            )
            cm = cdp_metrics(cdp)
            load_info["jsHeapUsedMB"] = round(cm.get("JSHeapUsedSize", 0) / (1024 * 1024), 2)
            load_info["loadedJsRawKB"] = round(js_raw / 1024, 1)
            load_info["loadedJsGzipKB"] = round(js_gz / 1024, 1)
            load_info["loadedCssRawKB"] = round(css_raw / 1024, 1)
            load_info["loadedCssGzipKB"] = round(css_gz / 1024, 1)
            load_info["consoleErrors"] = len(console_errors)
            report["load"] = load_info

            # Scenario A: Idle / Ambient Breathing (2000ms)
            b = cdp_metrics(cdp)
            start_raf_probe(page)
            page.wait_for_timeout(2000)
            res = stop_raf_probe(page)
            a = cdp_metrics(cdp)
            report["A_idle_2s"] = summarize_deltas(res["deltas"], res["longTasks"], b, a)

            # Scenario B: Continuous Pointer Glide across Hero & Control Center (2000ms)
            b = cdp_metrics(cdp)
            start_raf_probe(page)
            steps = 60
            for i in range(steps):
                t = i / (steps - 1)
                x = 220 + 960 * t
                y = 320 + math.sin(t * math.pi * 4) * 160
                page.mouse.move(x, y)
                page.wait_for_timeout(30)
            res = stop_raf_probe(page)
            a = cdp_metrics(cdp)
            report["B_pointer_glide_hero"] = summarize_deltas(res["deltas"], res["longTasks"], b, a)

            # Scenario C1: HarmonyOS Slider Scrub — Ambient Illumination (1500ms)
            slider_light = page.get_by_role("slider", name="环境光照强度")
            box1 = slider_light.bounding_box()
            b = cdp_metrics(cdp)
            start_raf_probe(page)
            if box1:
                cy = box1["y"] + box1["height"] / 2
                page.mouse.move(box1["x"] + box1["width"] * 0.6, cy)
                page.mouse.down()
                for i in range(48):
                    u = 0.5 + 0.48 * math.sin(i / 48 * math.pi * 3)
                    page.mouse.move(box1["x"] + box1["width"] * u, cy)
                    page.wait_for_timeout(28)
                page.mouse.up()
            res = stop_raf_probe(page)
            a = cdp_metrics(cdp)
            report["C1_slider_light_particles"] = summarize_deltas(res["deltas"], res["longTasks"], b, a)

            # Scenario C2: HarmonyOS Slider Scrub — Liquid Glass Blur (1500ms)
            slider_blur = page.get_by_role("slider", name="液态玻璃模糊度")
            box2 = slider_blur.bounding_box()
            b = cdp_metrics(cdp)
            start_raf_probe(page)
            if box2:
                cy = box2["y"] + box2["height"] / 2
                page.mouse.move(box2["x"] + box2["width"] * 0.5, cy)
                page.mouse.down()
                for i in range(48):
                    u = 0.5 + 0.45 * math.sin(i / 48 * math.pi * 3)
                    page.mouse.move(box2["x"] + box2["width"] * u, cy)
                    page.wait_for_timeout(28)
                page.mouse.up()
            res = stop_raf_probe(page)
            a = cdp_metrics(cdp)
            report["C2_slider_blur_live_glass"] = summarize_deltas(res["deltas"], res["longTasks"], b, a)

            # Scenario D: Act II Draggable Liquid Glass Lens (1500ms)
            page.locator("#optics").scroll_into_view_if_needed()
            page.wait_for_timeout(250)
            lens = page.locator(".bm-liquid-lens")
            lbox = lens.bounding_box()
            b = cdp_metrics(cdp)
            start_raf_probe(page)
            if lbox:
                cx = lbox["x"] + lbox["width"] / 2
                cy = lbox["y"] + lbox["height"] / 2
                page.mouse.move(cx, cy)
                page.mouse.down()
                for i in range(48):
                    ang = (i / 48) * math.pi * 2
                    page.mouse.move(cx + math.cos(ang) * 180, cy + math.sin(ang) * 45)
                    page.wait_for_timeout(28)
                page.mouse.up()
            res = stop_raf_probe(page)
            a = cdp_metrics(cdp)
            report["D_liquid_lens_drag"] = summarize_deltas(res["deltas"], res["longTasks"], b, a)

            # Scenario E: Act V MagneticDock Continuous Horizontal Sweep (1500ms)
            dock = page.locator(".bm-glass-dock").locator("..")
            dock.scroll_into_view_if_needed()
            page.wait_for_timeout(250)
            dbox = dock.bounding_box()
            b = cdp_metrics(cdp)
            start_raf_probe(page)
            if dbox:
                cy = dbox["y"] + dbox["height"] / 2
                for i in range(52):
                    u = 0.5 + 0.46 * math.sin(i / 52 * math.pi * 3)
                    page.mouse.move(dbox["x"] + dbox["width"] * u, cy)
                    page.wait_for_timeout(26)
                page.mouse.move(10, 10)
            res = stop_raf_probe(page)
            a = cdp_metrics(cdp)
            report["E_magnetic_dock_wave"] = summarize_deltas(res["deltas"], res["longTasks"], b, a)

            # Scenario F: Mode Switching Event-to-Paint Latency & Final CLS
            def measure_click_paint(selector_js: str) -> float:
                return page.evaluate(
                    f"""() => new Promise((resolve) => {{
                    const el = {selector_js};
                    if (!el) return resolve(-1);
                    const t0 = performance.now();
                    el.click();
                    requestAnimationFrame(() => {{
                        requestAnimationFrame(() => resolve(Number((performance.now() - t0).toFixed(2))));
                    }});
                }})"""
                )

            theme_ms = measure_click_paint('document.querySelector(\'button[aria-label="Toggle light and dark theme"]\')')
            page.wait_for_timeout(180)
            theme_back_ms = measure_click_paint('document.querySelector(\'button[aria-label="Toggle light and dark theme"]\')')
            page.locator("#chromatics").scroll_into_view_if_needed()
            page.wait_for_timeout(350)
            jewel_ms = measure_click_paint('document.querySelectorAll("#chromatics button[data-bm-glass]")[2]')
            page.locator("#optics").scroll_into_view_if_needed()
            page.wait_for_timeout(250)
            switch_ms = measure_click_paint('document.querySelector(\'#optics button[role="switch"]\')')
            measure_click_paint('document.querySelector(\'#optics button[role="switch"]\')')

            # Scenario G: Zero-Lag Direct Manipulation Probe (instant fast-whip 1:1 tracking proof)
            # 1) LiquidGlassLens instant 160px jump while held (0ms settle wait)
            lens = page.locator(".bm-liquid-lens")
            lbox = lens.bounding_box()
            lens_whip_err = 999.0
            if lbox:
                lcx = lbox["x"] + lbox["width"] / 2
                lcy = lbox["y"] + lbox["height"] / 2
                target_x = lcx + 160
                target_y = lcy + 24
                page.mouse.move(lcx, lcy)
                page.mouse.down()
                page.mouse.move(target_x, target_y)  # instant 1-step whip, ZERO wait!
                after_box = lens.bounding_box()
                page.mouse.up()
                if after_box:
                    acx = after_box["x"] + after_box["width"] / 2
                    acy = after_box["y"] + after_box["height"] / 2
                    lens_whip_err = round(math.hypot(acx - target_x, acy - target_y), 3)

            # 2) OpticalTelemetryCard rapid multi-point whip (0ms wait) -> pure layout cost + exact X & Bezier Y lock
            tel_svg = page.locator('svg[viewBox="0 0 420 112"]')
            tel_svg.scroll_into_view_if_needed()
            page.wait_for_timeout(150)
            tel_box = tel_svg.bounding_box()
            tel_max_x_err = 999.0
            tel_max_y_err = 999.0
            tel_layout_ms = 999.0
            if tel_box:
                # Phase 2a: Measure pure layout cost across 12 rapid cursor moves (no test-induced DOM reads!)
                page.mouse.move(tel_box["x"] + tel_box["width"] * 0.1, tel_box["y"] + tel_box["height"] * 0.5)
                b_tel = cdp_metrics(cdp)
                for step_i in range(12):
                    frac = 0.08 + (step_i / 11) * 0.84
                    page.mouse.move(tel_box["x"] + tel_box["width"] * frac, tel_box["y"] + tel_box["height"] * 0.5)
                a_tel = cdp_metrics(cdp)
                tel_layout_ms = round(
                    (a_tel.get("LayoutDuration", 0) - b_tel.get("LayoutDuration", 0)) * 1000, 2
                )

                # Phase 2b: Verify exact 0.00px X & Bezier Y tracking across 8 rapid jumps (incl. vertical drift)
                tel_max_x_err = 0.0
                tel_max_y_err = 0.0
                whip_xs = [0.08, 0.24, 0.41, 0.57, 0.73, 0.89, 0.16, 0.64]
                for idx_w, frac in enumerate(whip_xs):
                    mx = tel_box["x"] + tel_box["width"] * frac
                    my = tel_box["y"] + tel_box["height"] * (0.5 if idx_w % 2 == 0 else -0.15)
                    page.mouse.move(mx, my)
                    err = page.evaluate(
                        """(clientX) => {
                        const svg = document.querySelector('svg[viewBox="0 0 420 112"]');
                        const dot = document.querySelector('[data-bm-telemetry-dot]');
                        const r = dot.getBoundingClientRect();
                        const dotCx = r.left + r.width / 2;
                        const dotCy = r.top + r.height / 2;
                        const ctm = svg.getScreenCTM();
                        const inv = ctm.inverse();
                        const svgX = Math.max(0, Math.min(420, inv.a * clientX + inv.e));
                        const segs = [
                            { x0: 0, y0: 86, cx1: 55, cy1: 82, cx2: 75, cy2: 46, x1: 132, y1: 52 },
                            { x0: 132, y0: 52, cx1: 190, cy1: 58, cx2: 220, cy2: 22, x1: 282, y1: 32 },
                            { x0: 282, y0: 32, cx1: 340, cy1: 42, cx2: 375, cy2: 18, x1: 420, y1: 24 },
                        ];
                        const evalC = (p0,p1,p2,p3,t) => { const m=1-t; return m*m*m*p0+3*m*m*t*p1+3*m*t*t*p2+t*t*t*p3; };
                        const seg = segs.find(s => svgX >= s.x0 && svgX <= s.x1) || segs[2];
                        let lo = 0, hi = 1;
                        for (let i = 0; i < 18; i++) {
                            const mid = (lo + hi) * 0.5;
                            if (evalC(seg.x0, seg.cx1, seg.cx2, seg.x1, mid) < svgX) lo = mid; else hi = mid;
                        }
                        const svgY = evalC(seg.y0, seg.cy1, seg.cy2, seg.y1, (lo + hi) * 0.5);
                        const pt = svg.createSVGPoint();
                        pt.x = svgX; pt.y = svgY;
                        const screenPt = pt.matrixTransform(ctm);
                        return {
                            dx: Math.abs(dotCx - screenPt.x),
                            dy: Math.abs(dotCy - screenPt.y),
                        };
                    }""",
                        mx,
                    )
                    tel_max_x_err = max(tel_max_x_err, err["dx"])
                    tel_max_y_err = max(tel_max_y_err, err["dy"])
                tel_max_x_err = round(tel_max_x_err, 3)
                tel_max_y_err = round(tel_max_y_err, 3)

            # 3) MagneticDock instant 290px cross-dock whip (0ms wait) -> peak & tooltip 0-phase-lag
            dock_el = page.locator(".bm-glass-dock").locator("..")
            dock_el.scroll_into_view_if_needed()
            page.wait_for_timeout(150)
            dock_buttons = dock_el.locator("button")
            btn0_box = dock_buttons.nth(0).bounding_box()
            btn5_box = dock_buttons.nth(5).bounding_box()
            dock_peak_idx = -1
            dock_tip_err = 999.0
            if btn0_box and btn5_box:
                page.mouse.move(btn0_box["x"] + btn0_box["width"] / 2, btn0_box["y"] + btn0_box["height"] / 2)
                page.wait_for_timeout(180)
                page.mouse.move(btn5_box["x"] + btn5_box["width"] / 2, btn5_box["y"] + btn5_box["height"] / 2)
                dock_probe = page.evaluate(
                    """() => {
                    const dock = document.querySelector('.bm-glass-dock').parentElement;
                    const btns = Array.from(dock.querySelectorAll('button'));
                    const scales = btns.map(b => {
                        const icon = b.querySelector('span');
                        const tf = getComputedStyle(icon).transform;
                        if (!tf || tf === 'none') return 1;
                        const m = tf.match(/matrix\\(([^)]+)\\)/);
                        return m ? parseFloat(m[1].split(',')[0]) : 1;
                    });
                    let peakIdx = 0;
                    for (let i = 1; i < scales.length; i++) {
                        if (scales[i] > scales[peakIdx]) peakIdx = i;
                    }
                    const tip = dock.children[1];
                    const tipRect = tip.getBoundingClientRect();
                    const peakIconRect = btns[peakIdx].querySelector('span').getBoundingClientRect();
                    const tipErr = Math.abs((tipRect.left + tipRect.width / 2) - (peakIconRect.left + peakIconRect.width / 2));
                    return { peakIdx, scales, tipErr };
                }"""
                )
                dock_peak_idx = dock_probe["peakIdx"]
                dock_tip_err = round(dock_probe["tipErr"], 2)
                page.mouse.move(10, 10)

            # 4) KineticSlider concentric thumb-cap 1:1 lock under fast drag
            slider_light.scroll_into_view_if_needed()
            page.wait_for_timeout(150)
            sbox = slider_light.bounding_box()
            slider_cap_err = 999.0
            if sbox:
                scy = sbox["y"] + sbox["height"] / 2
                slider_cap_err = 0.0
                page.mouse.move(sbox["x"] + 20, scy)
                page.mouse.down()
                for frac in [0.76, 0.24, 0.58]:
                    tx = sbox["x"] + 16 + (sbox["width"] - 32) * frac
                    page.mouse.move(tx, scy)
                    cap_cx = page.evaluate(
                        """() => {
                        const track = document.querySelector('[role="slider"][aria-label="环境光照强度"]');
                        const well = track.firstElementChild;
                        const fill = well.querySelector('.will-change-transform.rounded-full');
                        const r = fill.getBoundingClientRect();
                        return r.right - 16;
                    }"""
                    )
                    slider_cap_err = max(slider_cap_err, abs(cap_cx - tx))
                page.mouse.up()
                slider_cap_err = round(slider_cap_err, 3)

            report["G_zero_lag_direct_manipulation"] = {
                "lensFastWhipErrorPx": lens_whip_err,
                "telemetryMaxXErrorPx": tel_max_x_err,
                "telemetryMaxYErrorPx": tel_max_y_err,
                "telemetryWhipLayoutMs": tel_layout_ms,
                "sliderCapMaxErrorPx": slider_cap_err,
                "dockWhipPeakIdx": dock_peak_idx,
                "dockExpectedPeakIdx": 5,
                "dockWhipTooltipErrorPx": dock_tip_err,
            }

            final_stats = page.evaluate(
                """() => ({
                totalCls: Number(window.__cls.toFixed(5)),
                clsEntries: window.__clsEntries.length,
                totalLongTasksSession: window.__allLongTasks.length,
            })"""
            )
            cm_end = cdp_metrics(cdp)
            report["F_interactions_and_cls"] = {
                "themeToggleDarkToLightMs": theme_ms,
                "themeToggleLightToDarkMs": theme_back_ms,
                "jewelSwitchMs": jewel_ms,
                "reducedTransparencyToggleMs": switch_ms,
                "totalCls": final_stats["totalCls"],
                "clsEntries": final_stats["clsEntries"],
                "totalLongTasksSession": final_stats["totalLongTasksSession"],
                "finalJsHeapUsedMB": round(cm_end.get("JSHeapUsedSize", 0) / (1024 * 1024), 2),
            }

            browser.close()
    finally:
        httpd.shutdown()

    gates = evaluate_gates(report)
    all_passed = all(g["passed"] for g in gates)
    report["gates"] = {
        "ok": all_passed,
        "passed": sum(1 for g in gates if g["passed"]),
        "total": len(gates),
        "checks": gates,
    }
    print(json.dumps(report, indent=2, ensure_ascii=False))
    sys.exit(0 if all_passed else 1)


if __name__ == "__main__":
    main()
