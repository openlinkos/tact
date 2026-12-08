#!/usr/bin/env python3
"""Opaque-box Chromium Playwright driver for openlinkos/design E2E tests.

Reads JSON configuration on stdin and emits a structured JSON report on stdout.
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from playwright.sync_api import Page, sync_playwright


LOCAL_HOSTS = {"127.0.0.1", "localhost", "::1"}

INIT_MONITOR_SCRIPT = """
(() => {
  window.__cspViolations = [];
  document.addEventListener('securitypolicyviolation', (e) => {
    const entry = {
      directive: e.violatedDirective || '',
      effectiveDirective: e.effectiveDirective || '',
      blockedURI: e.blockedURI || '',
      sample: e.sample || '',
    };
    window.__cspViolations.push(entry);
    if (typeof window.__e2eReportCspViolation === 'function') {
      try {
        window.__e2eReportCspViolation(entry);
      } catch (_) {}
    }
  });
  const root = document.documentElement;
  window.__earlyPaintSnapshot = {
    themeAttr: root ? root.getAttribute('data-theme') : null,
    accentAttr: root ? root.getAttribute('data-accent') : null,
    densityAttr: root ? root.getAttribute('data-density') : null,
    hasDarkClass: root ? root.classList.contains('dark') : false,
    bgAtScript: null,
  };
  document.addEventListener('DOMContentLoaded', () => {
    const docRoot = document.documentElement;
    if (!docRoot) return;
    const cs = getComputedStyle(docRoot);
    window.__earlyPaintSnapshot.domContentLoadedTheme =
      docRoot.getAttribute('data-theme');
    window.__earlyPaintSnapshot.domContentLoadedAccent =
      docRoot.getAttribute('data-accent');
    window.__earlyPaintSnapshot.domContentLoadedBg =
      cs.backgroundColor || cs.getPropertyValue('--ol-color-bg').trim();
  }, { once: true });
})();
"""


def parse_css_color(raw: str) -> tuple[int, int, int, float] | None:
    if not isinstance(raw, str):
        return None
    s = raw.strip()
    if not s or "light-dark(" in s.lower() or s.lower().startswith("var("):
        return None
    m_hex = re.match(
        r"^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$", s, re.I
    )
    if m_hex:
        h = m_hex.group(1)
        if len(h) in (3, 4):
            r = int(h[0] * 2, 16)
            g = int(h[1] * 2, 16)
            b = int(h[2] * 2, 16)
            a = int(h[3] * 2, 16) / 255.0 if len(h) == 4 else 1.0
            return (r, g, b, a)
        r = int(h[0:2], 16)
        g = int(h[2:4], 16)
        b = int(h[4:6], 16)
        a = int(h[6:8], 16) / 255.0 if len(h) == 8 else 1.0
        return (r, g, b, a)

    m_comma = re.match(
        r"^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)"
        r"(?:\s*,\s*([\d.]+%?))?\s*\)$",
        s,
        re.I,
    )
    if m_comma:
        a_raw = m_comma.group(4)
        a = (
            (float(a_raw[:-1]) / 100.0 if a_raw.endswith("%") else float(a_raw))
            if a_raw
            else 1.0
        )
        return (
            round(float(m_comma.group(1))),
            round(float(m_comma.group(2))),
            round(float(m_comma.group(3))),
            a,
        )

    m_space = re.match(
        r"^rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)"
        r"(?:\s*/\s*([\d.]+%?))?\s*\)$",
        s,
        re.I,
    )
    if m_space:
        a_raw = m_space.group(4)
        a = (
            (float(a_raw[:-1]) / 100.0 if a_raw.endswith("%") else float(a_raw))
            if a_raw
            else 1.0
        )
        return (
            round(float(m_space.group(1))),
            round(float(m_space.group(2))),
            round(float(m_space.group(3))),
            a,
        )
    return None


def normalize_hex(raw: str) -> str | None:
    parsed = parse_css_color(raw)
    if parsed is None:
        return None
    r, g, b, a = parsed
    if a < 0.999:
        return f"rgb({r} {g} {b} / {round(a, 3)})"
    return f"#{r:02x}{g:02x}{b:02x}"


def composite_rgb(
    fg: tuple[int, int, int, float], bg: tuple[int, int, int, float]
) -> tuple[int, int, int, float]:
    alpha = max(0.0, min(1.0, fg[3]))
    return (
        round(fg[0] * alpha + bg[0] * (1.0 - alpha)),
        round(fg[1] * alpha + bg[1] * (1.0 - alpha)),
        round(fg[2] * alpha + bg[2] * (1.0 - alpha)),
        1.0,
    )


def relative_luminance(rgb: tuple[int, int, int, float]) -> float:
    vals = []
    for c in rgb[:3]:
        s = c / 255.0
        vals.append(s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4)
    return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2]


def contrast_ratio(
    fg_raw: str, bg_raw: str, base_raw: str = "#ffffff"
) -> float | None:
    fg = parse_css_color(fg_raw)
    bg = parse_css_color(bg_raw)
    base = parse_css_color(base_raw) or (255, 255, 255, 1.0)
    if fg is None or bg is None:
        return None
    solid_bg = composite_rgb(bg, base) if bg[3] < 1.0 else bg
    solid_fg = composite_rgb(fg, solid_bg) if fg[3] < 1.0 else fg
    l1 = relative_luminance(solid_fg)
    l2 = relative_luminance(solid_bg)
    hi, lo = (l1, l2) if l1 >= l2 else (l2, l1)
    return (hi + 0.05) / (lo + 0.05)


def set_reduced_transparency(
    page: Page, enabled: bool | None, cdp_cache: dict[int, Any] | None = None
) -> None:
    key = id(page)
    cdp = cdp_cache.get(key) if cdp_cache is not None else None
    if cdp is None:
        cdp = page.context.new_cdp_session(page)
        if cdp_cache is not None:
            cdp_cache[key] = cdp
    val = "reduce" if enabled is True else ("no-preference" if enabled is False else "")
    cdp.send(
        "Emulation.setEmulatedMedia",
        {"features": [{"name": "prefers-reduced-transparency", "value": val}]},
    )


class PageMonitor:
    def __init__(
        self, page: Page, allow_404_patterns: list[str] | None = None
    ) -> None:
        self.page = page
        self.csp_violations: list[dict[str, Any]] = []
        self.console_errors: list[str] = []
        self.page_errors: list[str] = []
        self.failed_requests: list[dict[str, Any]] = []
        self.http_errors: list[dict[str, Any]] = []
        self.external_requests: list[str] = []
        self.ignore_request_failures = False
        self.allow_404_patterns = allow_404_patterns or []
        self.cdp_cache: dict[int, Any] = {}

        def on_csp_violation(entry: dict[str, Any]) -> None:
            if isinstance(entry, dict):
                self.csp_violations.append(entry)

        page.expose_function("__e2eReportCspViolation", on_csp_violation)
        page.add_init_script(INIT_MONITOR_SCRIPT)

        def on_console(msg: Any) -> None:
            if msg.type == "error":
                self.console_errors.append(msg.text)

        def on_pageerror(err: Any) -> None:
            self.page_errors.append(str(err))

        def on_request(req: Any) -> None:
            parsed = urlparse(req.url)
            if parsed.scheme in ("http", "https"):
                host = (parsed.hostname or "").lower()
                if host not in LOCAL_HOSTS:
                    self.external_requests.append(req.url)

        def on_requestfailed(req: Any) -> None:
            if self.ignore_request_failures:
                return
            self.failed_requests.append(
                {
                    "url": req.url,
                    "method": req.method,
                    "failure": req.failure,
                }
            )

        def on_response(res: Any) -> None:
            if res.status >= 400:
                if res.status == 404 and any(
                    pat in res.url for pat in self.allow_404_patterns
                ):
                    return
                self.http_errors.append({"url": res.url, "status": res.status})

        page.on("console", on_console)
        page.on("pageerror", on_pageerror)
        page.on("request", on_request)
        page.on("requestfailed", on_requestfailed)
        page.on("response", on_response)

    def reset_events(self) -> None:
        self.csp_violations.clear()
        self.console_errors.clear()
        self.page_errors.clear()
        self.failed_requests.clear()
        self.http_errors.clear()
        self.external_requests.clear()

    def read_csp(self) -> dict[str, Any]:
        try:
            data = self.page.evaluate(
                """() => ({
                  violations: window.__cspViolations || [],
                  styleTags: document.querySelectorAll('style').length,
                  inlineStyleAttrs: document.querySelectorAll('[style]').length,
                })"""
            )
            page_viols = data.get("violations", [])
            if len(self.csp_violations) > len(page_viols):
                data["violations"] = list(self.csp_violations)
            elif len(page_viols) > len(self.csp_violations):
                self.csp_violations = list(page_viols)
            return data
        except Exception:
            return {
                "violations": list(self.csp_violations),
                "styleTags": -1,
                "inlineStyleAttrs": -1,
            }

    def all_csp_violations(self) -> list[dict[str, Any]]:
        self.read_csp()
        return list(self.csp_violations)

    def is_runtime_clean(self) -> bool:
        return (
            len(self.all_csp_violations()) == 0
            and len(self.console_errors) == 0
            and len(self.page_errors) == 0
            and len(self.failed_requests) == 0
            and len(self.http_errors) == 0
            and len(self.external_requests) == 0
        )

    def runtime_summary(self) -> str:
        base = (
            f"csp={len(self.all_csp_violations())} "
            f"consoleErr={len(self.console_errors)} "
            f"pageErr={len(self.page_errors)} "
            f"failedReq={len(self.failed_requests)} "
            f"httpErr={len(self.http_errors)} "
            f"extReq={len(self.external_requests)}"
        )
        if self.failed_requests:
            base += f" failedDetails={self.failed_requests[:3]}"
        return base


def audit_dom(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
          const root = document.documentElement;
          const scrollWidth = root.scrollWidth;
          const innerWidth = window.innerWidth;
          const h1s = [...document.querySelectorAll('h1')].filter((el) => {
            const st = getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            return st.display !== 'none' && st.visibility !== 'hidden' &&
              rect.width > 0 && rect.height > 0;
          });
          let minFontSize = Infinity;
          let minFontSample = null;
          const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null
          );
          let node;
          while ((node = walker.nextNode())) {
            const txt = (node.textContent || '').trim();
            if (!txt) continue;
            const parent = node.parentElement;
            if (!parent) continue;
            const st = getComputedStyle(parent);
            if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') {
              continue;
            }
            const rect = parent.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            const fs = parseFloat(st.fontSize);
            if (!Number.isNaN(fs) && fs < minFontSize) {
              minFontSize = fs;
              minFontSample = { tag: parent.tagName, text: txt.slice(0, 40), fontSize: fs };
            }
          }
          if (minFontSize === Infinity) minFontSize = 0;
          const bodyText = document.body ? document.body.innerText : '';
          const leakPatterns = [];
          for (const pat of [/\\bundefined\\b/, /\\bNaN\\b/, /\\bmissing\\.[a-z0-9_.-]+/i, /\\bt\\(['"][^'"]+['"]\\)/]) {
            const m = pat.exec(bodyText);
            if (m) leakPatterns.push(m[0]);
          }
          return {
            lang: root.getAttribute('lang') || '',
            theme: root.getAttribute('data-theme'),
            accent: root.getAttribute('data-accent'),
            density: root.getAttribute('data-density'),
            scrollWidth,
            innerWidth,
            overflow: scrollWidth > innerWidth,
            h1Count: h1s.length,
            minFontSize,
            minFontSample,
            leakPatterns,
          };
        }"""
    )


def read_vars(page: Page, names: list[str], selector: str = ":root") -> dict[str, str]:
    return page.evaluate(
        """({ names, selector }) => {
          const el = selector === ':root'
            ? document.documentElement
            : document.querySelector(selector);
          if (!el) return {};
          const cs = getComputedStyle(el);
          const out = {};
          for (const n of names) {
            out[n] = cs.getPropertyValue(n).trim();
          }
          return out;
        }""",
        {"names": names, "selector": selector},
    )


def has_light_dark(values: dict[str, str]) -> list[str]:
    bad = []
    for k, v in values.items():
        if "light-dark(" in (v or "").lower():
            bad.append(f"{k}={v}")
    return bad


def sweep_showcase_light_dark(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
          const hits = [];
          const cs = getComputedStyle(document.documentElement);
          for (let i = 0; i < cs.length; i += 1) {
            const prop = cs[i];
            if (prop && prop.startsWith('--')) {
              const val = cs.getPropertyValue(prop);
              if (/light-dark\\s*\\(/i.test(val)) {
                hits.push(`root:${prop}=${val.trim()}`);
              }
            }
          }
          const scanRules = (rules, sheetHref) => {
            if (!rules) return;
            for (const rule of rules) {
              try {
                if (rule.cssText && /light-dark\\s*\\(/i.test(rule.cssText)) {
                  hits.push(`${sheetHref || 'sheet'}:${rule.cssText.slice(0, 120)}`);
                }
                if (rule.cssRules) {
                  scanRules(rule.cssRules, sheetHref);
                }
              } catch (_) {}
            }
          };
          for (const sheet of document.styleSheets) {
            try {
              scanRules(sheet.cssRules, sheet.href || 'inline');
            } catch (_) {}
          }
          return { ok: hits.length === 0, hits: hits.slice(0, 10) };
        }"""
    )


def wait_for_finite_transitions(page: Page, timeout_ms: int = 300) -> None:
    try:
        page.evaluate(
            """async (maxWaitMs) => {
              if (typeof document.getAnimations !== 'function') return;
              const isFiniteTransition = (anim) => {
                const isTransition =
                  (typeof CSSTransition !== 'undefined' && anim instanceof CSSTransition) ||
                  typeof anim.transitionProperty === 'string';
                if (!isTransition || anim.playState !== 'running') return false;
                const timing = anim.effect?.getComputedTiming?.() ?? anim.effect?.getTiming?.();
                const endTime = timing?.endTime ?? timing?.duration;
                return typeof endTime === 'number' && Number.isFinite(endTime);
              };
              const active = document.getAnimations().filter(isFiniteTransition);
              if (active.length === 0) return;
              await Promise.race([
                Promise.allSettled(active.map((a) => a.finished.catch(() => {}))),
                new Promise((resolve) => setTimeout(resolve, maxWaitMs)),
              ]);
              await new Promise((resolve) => requestAnimationFrame(() => resolve()));
            }""",
            timeout_ms,
        )
    except Exception:
        pass


def check_solid_button_contrast(
    page: Page, container_selector: str | None = None
) -> dict[str, Any]:
    wait_for_finite_transitions(page, timeout_ms=300)
    raw_buttons = page.evaluate(
        """(containerSel) => {
          const scope = containerSel ? document.querySelector(containerSel) : document;
          if (!scope) return { pageBg: '', buttons: [] };
          const rootCs = getComputedStyle(document.documentElement);
          const scopeCs = containerSel ? getComputedStyle(scope) : rootCs;
          const pageBg = scopeCs.backgroundColor && scopeCs.backgroundColor !== 'rgba(0, 0, 0, 0)'
            ? scopeCs.backgroundColor
            : (rootCs.getPropertyValue('--ol-color-bg').trim() || '#ffffff');
          const els = [...scope.querySelectorAll('button, [role="button"]')];
          const buttons = [];
          for (const el of els) {
            if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) continue;
            const txt = (el.innerText || '').trim();
            if (!txt) continue;
            buttons.push({
              text: txt.slice(0, 40),
              fg: st.color,
              bg: st.backgroundColor,
              pageBg,
            });
          }
          return { pageBg, buttons };
        }""",
        container_selector,
    )
    failures = []
    checked = 0
    for btn in raw_buttons.get("buttons", []):
        bg_parsed = parse_css_color(btn["bg"])
        if bg_parsed is None or bg_parsed[3] < 0.8:
            continue
        checked += 1
        ratio = contrast_ratio(btn["fg"], btn["bg"], btn["pageBg"])
        if ratio is None or ratio < 4.5:
            failures.append(
                {
                    "text": btn["text"],
                    "fg": btn["fg"],
                    "bg": btn["bg"],
                    "ratio": round(ratio, 2) if ratio is not None else None,
                }
            )
    return {"ok": len(failures) == 0, "checked": checked, "failures": failures[:8]}


def check_visible_toast(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
          const nodes = [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')];
          for (const n of nodes) {
            const st = getComputedStyle(n);
            const rect = n.getBoundingClientRect();
            const txt = (n.innerText || n.textContent || '').trim();
            if (
              txt.length > 0 &&
              st.display !== 'none' &&
              st.visibility !== 'hidden' &&
              parseFloat(st.opacity) > 0 &&
              rect.width > 0 &&
              rect.height > 0
            ) {
              return { ok: true, text: txt.slice(0, 80) };
            }
          }
          return { ok: false, text: '' };
        }"""
    )


def wait_for_visible_toast(
    page: Page, timeout_ms: int = 1500, poll_ms: int = 100
) -> dict[str, Any]:
    elapsed = 0
    last: dict[str, Any] = {"ok": False, "text": ""}
    while elapsed <= timeout_ms:
        try:
            last = check_visible_toast(page)
            if last.get("ok"):
                return last
        except Exception:
            pass
        if elapsed >= timeout_ms:
            break
        step = min(poll_ms, timeout_ms - elapsed)
        page.wait_for_timeout(step)
        elapsed += step
    return last


def _get_visible_dialogs(page: Page, role: str) -> list[Any]:
    out: list[Any] = []
    try:
        loc = page.get_by_role(role)
        cnt = loc.count()
        for idx in range(cnt):
            cand = loc.nth(idx)
            try:
                if cand.is_visible():
                    out.append(cand)
            except Exception:
                continue
    except Exception:
        pass
    return out


def _wait_dialogs_closed(page: Page, timeout_ms: int = 1500) -> bool:
    try:
        page.wait_for_function(
            "() => document.querySelectorAll('[role=\"dialog\"]').length === 0",
            timeout=timeout_ms,
        )
        return True
    except Exception:
        return page.get_by_role("dialog").count() == 0


def _close_all_dialogs(page: Page, max_attempts: int = 4) -> bool:
    for _ in range(max_attempts):
        if (
            len(_get_visible_dialogs(page, "dialog")) == 0
            and len(_get_visible_dialogs(page, "alertdialog")) == 0
        ):
            return True
        try:
            page.keyboard.press("Escape")
            _wait_dialogs_closed(page, timeout_ms=350)
            page.wait_for_timeout(80)
        except Exception:
            break
    return (
        len(_get_visible_dialogs(page, "dialog")) == 0
        and len(_get_visible_dialogs(page, "alertdialog")) == 0
    )


def _is_same_element(a: Any, b: Any) -> bool:
    if a is None or b is None:
        return False
    try:
        if hasattr(b, "count"):
            if b.count() == 0:
                return False
            handle = b.first.element_handle(timeout=200)
        else:
            handle = b
        if handle is None:
            return False
        return bool(a.evaluate("(el, other) => el === other", handle))
    except Exception:
        return False


def _find_visible_role_control(
    page: Page, roles: list[str], pattern: str, root: Any = None
) -> Any:
    rx = re.compile(pattern, re.I)
    scope = root if root is not None else page
    for role in roles:
        try:
            loc = scope.get_by_role(role, name=rx)
            cnt = loc.count()
            for idx in range(cnt):
                cand = loc.nth(idx)
                if cand.is_visible():
                    return cand
        except Exception:
            continue
    return None


def _find_visible_role_control_excluding(
    page: Page,
    roles: list[str],
    pattern: str,
    root: Any = None,
    exclude: Any = None,
) -> Any:
    rx = re.compile(pattern, re.I)
    scope = root if root is not None else page
    for role in roles:
        try:
            loc = scope.get_by_role(role, name=rx)
            cnt = loc.count()
            for idx in range(cnt):
                cand = loc.nth(idx)
                if cand.is_visible() and not _is_same_element(cand, exclude):
                    return cand
        except Exception:
            continue
    return None


def _find_confirm_dialog_and_buttons(
    page: Page,
    action_btn: Any = None,
    action_handle: Any = None,
    drawer_handle: Any = None,
) -> dict[str, Any]:
    explicit_confirm_pat = r"(Confirm|Continue|Proceed|Yes|确认|继续|确定)"
    fallback_confirm_pat = r"(Delete|Revoke|删除|撤销)"
    explicit_cancel_pat = r"(Cancel|取消)"
    fallback_cancel_pat = r"(Cancel|Dismiss|Close|取消|关闭)"

    exclude_target = action_handle if action_handle is not None else action_btn
    vis_alerts = _get_visible_dialogs(page, "alertdialog")
    vis_dialogs = _get_visible_dialogs(page, "dialog")

    scope: Any = None
    is_separate_dialog = False
    if len(vis_alerts) > 0:
        scope = vis_alerts[-1]
        is_separate_dialog = True
    elif len(vis_dialogs) > 1:
        scope = vis_dialogs[-1]
        is_separate_dialog = True
    elif len(vis_dialogs) == 1:
        scope = vis_dialogs[0]
        if drawer_handle is not None and not _is_same_element(
            vis_dialogs[0], drawer_handle
        ):
            is_separate_dialog = True
        else:
            is_separate_dialog = False

    def _search_in(
        target_scope: Any, allow_fallback_confirm: bool
    ) -> tuple[Any, Any]:
        cancel_btn = _find_visible_role_control_excluding(
            page,
            ["button"],
            explicit_cancel_pat,
            root=target_scope,
            exclude=exclude_target,
        )
        if cancel_btn is None:
            cancel_btn = _find_visible_role_control_excluding(
                page,
                ["button"],
                fallback_cancel_pat,
                root=target_scope,
                exclude=exclude_target,
            )

        confirm_btn = _find_visible_role_control_excluding(
            page,
            ["button"],
            explicit_confirm_pat,
            root=target_scope,
            exclude=exclude_target,
        )
        if confirm_btn is None and allow_fallback_confirm:
            confirm_btn = _find_visible_role_control_excluding(
                page,
                ["button"],
                fallback_confirm_pat,
                root=target_scope,
                exclude=exclude_target,
            )
        return cancel_btn, confirm_btn

    cancel_btn, confirm_btn = _search_in(scope, is_separate_dialog)

    if (
        scope is not None
        and not is_separate_dialog
        and cancel_btn is None
        and confirm_btn is None
    ):
        cancel_btn, confirm_btn = _search_in(None, False)

    return {
        "scope": scope,
        "isSeparateDialog": is_separate_dialog,
        "cancelBtn": cancel_btn,
        "confirmBtn": confirm_btn,
    }


def _select_combobox_option(
    page: Page, combo: Any, value: str, label_pattern: str
) -> bool:
    try:
        tag = combo.evaluate("el => el.tagName.toLowerCase()")
    except Exception:
        tag = ""
    if tag == "select":
        try:
            combo.select_option(value)
            page.wait_for_timeout(100)
            return True
        except Exception:
            try:
                rx = re.compile(label_pattern, re.I)
                opts = combo.locator("option")
                for i in range(opts.count()):
                    txt = (opts.nth(i).inner_text() or "").strip()
                    if rx.search(txt):
                        val = opts.nth(i).get_attribute("value") or txt
                        combo.select_option(val)
                        page.wait_for_timeout(100)
                        return True
            except Exception:
                return False
        return False

    try:
        combo.click(timeout=5000)
        page.wait_for_timeout(140)
        opt = _find_visible_role_control(page, ["option", "menuitem"], label_pattern)
        if opt is not None:
            opt.click(timeout=5000)
            page.wait_for_timeout(100)
            return True
        page.keyboard.press("Escape")
        page.wait_for_timeout(80)
    except Exception:
        try:
            page.keyboard.press("Escape")
            page.wait_for_timeout(80)
        except Exception:
            pass
    return False


def _find_scoped_container_control(
    page: Page,
    container_pattern: str,
    control_roles: list[str],
    item_pattern: str,
    item_value: str,
) -> bool:
    c_rx = re.compile(container_pattern, re.I)
    safe_roles = [r for r in control_roles if r != "option"]
    for c_role in ("group", "region", "radiogroup", "form"):
        try:
            containers = page.get_by_role(c_role, name=c_rx)
            c_count = containers.count()
        except Exception:
            continue
        for i in range(c_count):
            box = containers.nth(i)
            try:
                if not box.is_visible():
                    continue
            except Exception:
                continue
            combo = _find_visible_role_control(page, ["combobox"], r".*", root=box)
            if combo is not None:
                if _select_combobox_option(page, combo, item_value, item_pattern):
                    return True
            ctrl = _find_visible_role_control(
                page,
                safe_roles or ["button", "radio", "tab", "menuitem"],
                item_pattern,
                root=box,
            )
            if ctrl is not None:
                try:
                    ctrl.click(timeout=5000)
                    page.wait_for_timeout(100)
                    return True
                except Exception:
                    continue
    return False


def _open_appearance_popover(page: Page) -> bool:
    """Open the unified Showcase Appearance Popover if present and not already open."""
    try:
        trigger = page.locator('button[data-ol-appearance-trigger="true"]').first
        if trigger.count() == 0 or not trigger.is_visible():
            return False
        # Already open if the theme radiogroup inside the popover is visible
        theme_rg = page.locator(
            '[role="radiogroup"][aria-label="Theme"], [role="radiogroup"][aria-label="主题"]'
        )
        if theme_rg.count() > 0 and theme_rg.first.is_visible():
            return False
        trigger.click(timeout=5000)
        page.wait_for_timeout(120)
        return True
    except Exception:
        return False


def _close_appearance_popover(page: Page) -> None:
    try:
        theme_rg = page.locator(
            '[role="radiogroup"][aria-label="Theme"], [role="radiogroup"][aria-label="主题"]'
        )
        if theme_rg.count() > 0 and theme_rg.first.is_visible():
            page.keyboard.press("Escape")
            page.wait_for_timeout(120)
    except Exception:
        pass


def set_language(page: Page, target_lang: str) -> bool:
    cur = (page.evaluate("() => document.documentElement.lang") or "").lower()
    if target_lang == "zh-CN" and cur.startswith("zh"):
        return True
    if target_lang == "en" and cur.startswith("en"):
        return True
    pat = r"(简体中文|中文|\bZH\b)" if target_lang == "zh-CN" else r"(English|\bEN\b)"

    opened_popover = _open_appearance_popover(page)
    try:
        exact_lang_rg = page.locator(
            '[role="radiogroup"][aria-label="Language"], [role="radiogroup"][aria-label="语言"]'
        )
        if exact_lang_rg.count() > 0 and exact_lang_rg.first.is_visible():
            radio = _find_visible_role_control(page, ["radio", "button"], pat, root=exact_lang_rg.first)
            if radio is not None:
                radio.click(timeout=5000)
                page.wait_for_timeout(100)
                after = (page.evaluate("() => document.documentElement.lang") or "").lower()
                if after.startswith("zh") if target_lang == "zh-CN" else after.startswith("en"):
                    return True

        if _find_scoped_container_control(
            page,
            r"^(Language|语言|Locale)$",
            ["radio", "button", "tab", "menuitem", "option"],
            pat,
            target_lang,
        ):
            after = (page.evaluate("() => document.documentElement.lang") or "").lower()
            if after.startswith("zh") if target_lang == "zh-CN" else after.startswith("en"):
                return True

        ctrl = _find_visible_role_control(
            page, ["button", "radio", "tab", "switch", "menuitem", "option"], pat
        )
        if ctrl:
            ctrl.click()
            page.wait_for_timeout(100)
        else:
            combo = _find_visible_role_control(
                page, ["combobox"], r"(Language|语言|Locale)"
            )
            if combo:
                _select_combobox_option(page, combo, target_lang, pat)
            else:
                toggle = _find_visible_role_control(
                    page, ["button", "switch"], r"(Language|语言|EN\s*/\s*中|中\s*/\s*EN)"
                )
                if not toggle:
                    return False
                toggle.click()
                page.wait_for_timeout(100)
        after = (page.evaluate("() => document.documentElement.lang") or "").lower()
        return after.startswith("zh") if target_lang == "zh-CN" else after.startswith("en")
    finally:
        if opened_popover:
            _close_appearance_popover(page)


def set_theme(page: Page, target_theme: str) -> bool:
    pat_map = {
        "light": r"(Light|亮色|浅色|白天)",
        "dark": r"(Dark|暗色|深色|黑夜)",
        "system": r"(System|跟随系统|系统|自动)",
    }

    opened_popover = _open_appearance_popover(page)
    try:
        exact_theme_rg = page.locator(
            '[role="radiogroup"][aria-label="Theme"], [role="radiogroup"][aria-label="主题"]'
        )
        if exact_theme_rg.count() > 0 and exact_theme_rg.first.is_visible():
            radio = _find_visible_role_control(
                page, ["radio", "button"], pat_map[target_theme], root=exact_theme_rg.first
            )
            if radio is not None:
                radio.click(timeout=5000)
                page.wait_for_timeout(100)
                dt = page.evaluate("() => document.documentElement.getAttribute('data-theme')")
                if target_theme == "system":
                    if dt in (None, "", "system"):
                        return True
                elif dt == target_theme:
                    return True

        combo = _find_visible_role_control(page, ["combobox"], r"(Theme|主题|Mode|模式)")
        if combo and _select_combobox_option(page, combo, target_theme, pat_map[target_theme]):
            dt = page.evaluate("() => document.documentElement.getAttribute('data-theme')")
            if target_theme == "system":
                return dt in (None, "", "system")
            if dt == target_theme:
                return True

        if _find_scoped_container_control(
            page,
            r"(Theme|主题|Mode|模式|Appearance|外观)",
            ["radio", "button", "tab", "menuitem", "option"],
            pat_map[target_theme],
            target_theme,
        ):
            dt = page.evaluate("() => document.documentElement.getAttribute('data-theme')")
            if target_theme == "system":
                return dt in (None, "", "system")
            return dt == target_theme

        ctrl = _find_visible_role_control(
            page, ["radio", "button", "tab", "menuitem", "option"], pat_map[target_theme]
        )
        if ctrl:
            ctrl.click()
            page.wait_for_timeout(100)
        else:
            return False
        dt = page.evaluate("() => document.documentElement.getAttribute('data-theme')")
        if target_theme == "system":
            return dt in (None, "", "system")
        return dt == target_theme
    finally:
        if opened_popover:
            _close_appearance_popover(page)


def set_accent(page: Page, accent_id: str) -> bool:
    label_map = {
        "cobalt": r"(Cobalt|cobalt|钴蓝)",
        "iris": r"(Iris|iris|鸢尾)",
        "amethyst": r"(Amethyst|amethyst|紫晶)",
        "cerulean": r"(Cerulean|cerulean|天青)",
        "solar": r"(Solar|solar|琥珀|日珥)",
        "crimson": r"(Crimson|crimson|绯红)",
    }
    item_pat = label_map.get(accent_id, rf"\b{re.escape(accent_id)}\b")

    opened_popover = _open_appearance_popover(page)
    try:
        opt_btn = page.locator(f'button[data-accent-option="{accent_id}"]').first
        if opt_btn.count() > 0 and opt_btn.is_visible():
            opt_btn.click(timeout=5000)
            page.wait_for_timeout(100)
            if page.evaluate("() => document.documentElement.getAttribute('data-accent')") == accent_id:
                return True

        combo = _find_visible_role_control(page, ["combobox"], r"(Accent|主色|强调|色调)")
        if combo and _select_combobox_option(page, combo, accent_id, item_pat):
            if page.evaluate("() => document.documentElement.getAttribute('data-accent')") == accent_id:
                return True

        if _find_scoped_container_control(
            page,
            r"(Accent|主色|强调|色调|Palette|配色)",
            ["button", "radio", "tab", "option", "menuitem"],
            item_pat,
            accent_id,
        ):
            if page.evaluate("() => document.documentElement.getAttribute('data-accent')") == accent_id:
                return True

        ctrl = _find_visible_role_control(
            page, ["button", "radio", "tab", "option", "menuitem"], item_pat
        )
        if ctrl:
            ctrl.click()
            page.wait_for_timeout(100)

        return (
            page.evaluate("() => document.documentElement.getAttribute('data-accent')")
            == accent_id
        )
    finally:
        if opened_popover:
            _close_appearance_popover(page)


def set_density(page: Page, target_density: str) -> bool:
    pat_map = {
        "compact": r"(Compact|紧凑)",
        "comfortable": r"(Comfortable|舒适)",
    }
    cur = page.evaluate("() => document.documentElement.getAttribute('data-density')")
    if cur == target_density:
        return True

    opened_popover = _open_appearance_popover(page)
    try:
        exact_density_rg = page.locator(
            '[role="radiogroup"][aria-label="Density"], [role="radiogroup"][aria-label="密度"]'
        )
        if exact_density_rg.count() > 0 and exact_density_rg.first.is_visible():
            radio = _find_visible_role_control(
                page, ["radio", "button"], pat_map[target_density], root=exact_density_rg.first
            )
            if radio is not None:
                radio.click(timeout=5000)
                page.wait_for_timeout(100)
                if page.evaluate("() => document.documentElement.getAttribute('data-density')") == target_density:
                    return True

        combo = _find_visible_role_control(page, ["combobox"], r"(Density|密度)")
        if combo and _select_combobox_option(page, combo, target_density, pat_map[target_density]):
            if page.evaluate("() => document.documentElement.getAttribute('data-density')") == target_density:
                return True

        if _find_scoped_container_control(
            page,
            r"(Density|密度)",
            ["radio", "button", "tab", "switch", "menuitem", "option"],
            pat_map[target_density],
            target_density,
        ):
            if page.evaluate("() => document.documentElement.getAttribute('data-density')") == target_density:
                return True

        ctrl = _find_visible_role_control(
            page, ["radio", "button", "tab", "switch", "menuitem", "option"], pat_map[target_density]
        )
        if ctrl:
            ctrl.click()
            page.wait_for_timeout(100)
        else:
            toggle = _find_visible_role_control(page, ["button", "switch"], r"(Density|密度)")
            if toggle:
                toggle.click()
                page.wait_for_timeout(100)
        return page.evaluate("() => document.documentElement.getAttribute('data-density')") == target_density
    finally:
        if opened_popover:
            _close_appearance_popover(page)


def make_check(
    cid: str, feature: str, tier: str, passed: bool, detail: str, data: Any = None
) -> dict[str, Any]:
    return {
        "id": cid,
        "feature": feature,
        "tier": tier,
        "passed": bool(passed),
        "detail": str(detail),
        "data": data if data is not None else {},
    }


def _probe_glass_elements(page: Page) -> dict[str, Any]:
    raw = page.evaluate(
        """() => {
          const els = [...document.querySelectorAll('.ol-glass-clear, .ol-glass-regular, .ol-glass-thick, .ol-dock-floating, #optical-probe, #glass-good, #glass-bad')];
          const out = [];
          for (const el of els.slice(0, 12)) {
            const st = getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            out.push({
              id: el.id || el.className.toString().slice(0, 40),
              backdropFilter: st.backdropFilter || st.webkitBackdropFilter || 'none',
              backgroundColor: st.backgroundColor,
            });
          }
          return out;
        }"""
    )
    parsed_list = []
    for item in raw:
        c = parse_css_color(item["backgroundColor"])
        alpha = c[3] if c else 0.0
        parsed_list.append(
            {
                "id": item["id"],
                "backdropFilter": item["backdropFilter"] or "none",
                "backgroundColor": item["backgroundColor"],
                "alpha": alpha,
            }
        )
    all_opaque = len(parsed_list) > 0 and all(
        p["backdropFilter"] == "none" and p["alpha"] >= 0.999 for p in parsed_list
    )
    return {"count": len(parsed_list), "samples": parsed_list[:4], "allOpaque": all_opaque}


def run_self_test(
    page: Page, monitor: PageMonitor, payload: dict[str, Any]
) -> dict[str, Any]:
    base_url = payload["baseUrl"].rstrip("/")
    cases = payload.get("cases", [])
    results = []
    all_csp: list[dict[str, Any]] = []

    for case in cases:
        cid = case["id"]
        path = case["path"]
        vp = case.get("viewport", {"width": 1440, "height": 900})
        monitor.reset_events()
        page.set_viewport_size({"width": vp["width"], "height": vp["height"]})
        page.goto(f"{base_url}{path}", wait_until="networkidle")
        page.wait_for_timeout(100)

        csp = monitor.read_csp()
        dom = audit_dom(page)
        vars_map = read_vars(
            page,
            case.get(
                "vars",
                ["--ol-color-bg", "--ol-color-accent-solid", "--ol-color-bad"],
            ),
        )
        btn_colors = page.evaluate(
            """() => {
              const btn = document.querySelector('button');
              if (!btn) return null;
              const cs = getComputedStyle(btn);
              return { bg: cs.backgroundColor, fg: cs.color };
            }"""
        )
        contrast = (
            contrast_ratio(btn_colors["fg"], btn_colors["bg"])
            if btn_colors
            else None
        )

        concentric_out = []
        for probe in case.get("concentricProbes", []):
            measured = page.evaluate(
                """({ outer, inner }) => {
                  const o = document.querySelector(outer);
                  const i = document.querySelector(inner);
                  if (!o || !i) return null;
                  const oCs = getComputedStyle(o);
                  const iCs = getComputedStyle(i);
                  return {
                    outerRadius: parseFloat(oCs.borderTopLeftRadius) || 0,
                    inset: parseFloat(oCs.paddingTop) || 0,
                    innerRadius: parseFloat(iCs.borderTopLeftRadius) || 0,
                  };
                }""",
                probe,
            )
            if measured:
                concentric_out.append(measured)

        rt_out = []
        rt_matched = None
        if case.get("reducedTransparencyProbes"):
            set_reduced_transparency(page, True, monitor.cdp_cache)
            page.wait_for_timeout(60)
            rt_matched = page.evaluate(
                "() => matchMedia('(prefers-reduced-transparency: reduce)').matches"
            )
            for sel in case["reducedTransparencyProbes"]:
                raw_rt = page.evaluate(
                    """(sel) => {
                      const el = document.querySelector(sel);
                      if (!el) return null;
                      const cs = getComputedStyle(el);
                      return {
                        backdropFilter: cs.backdropFilter || cs.webkitBackdropFilter || 'none',
                        bg: cs.backgroundColor,
                      };
                    }""",
                    sel,
                )
                if raw_rt:
                    c = parse_css_color(raw_rt["bg"])
                    rt_out.append(
                        {
                            "selector": sel,
                            "backdropFilter": raw_rt["backdropFilter"] or "none",
                            "alpha": c[3] if c else 0.0,
                        }
                    )
            set_reduced_transparency(page, None, monitor.cdp_cache)

        all_csp.extend(csp.get("violations", []))
        results.append(
            {
                "id": cid,
                "cspViolations": csp.get("violations", []),
                "styleTags": csp.get("styleTags", 0),
                "inlineStyleAttrs": csp.get("inlineStyleAttrs", 0),
                "consoleErrors": list(monitor.console_errors),
                "pageErrors": list(monitor.page_errors),
                "computedVars": vars_map,
                "lightDarkVars": has_light_dark(vars_map),
                "buttonColors": btn_colors,
                "buttonContrast": contrast,
                "dom": dom,
                "concentricProbes": concentric_out,
                "reducedTransparencyMatched": rt_matched,
                "reducedTransparencyProbes": rt_out,
            }
        )

    return {
        "ok": True,
        "suite": "self_test",
        "cases": results,
        "cspViolations": all_csp,
        "consoleErrors": [],
        "pageErrors": [],
        "failedRequests": [],
        "externalRequests": [],
    }


def run_tier1_tokens(
    page: Page, monitor: PageMonitor, payload: dict[str, Any]
) -> dict[str, Any]:
    base_url = payload["baseUrl"].rstrip("/")
    accents = payload["accents"]
    default_accent = payload.get("defaultAccent", "cobalt")
    expected_combos = payload["expectedByCombo"]
    status_keys = payload["statusKeys"]
    required_optical_vars = payload.get("requiredOpticalVars", [])
    checks: list[dict[str, Any]] = []

    def exp(combo: str, var_name: str) -> str | None:
        raw = expected_combos.get(combo, {}).get(var_name)
        return normalize_hex(raw) if raw else None

    page.set_viewport_size({"width": 1280, "height": 800})
    page.goto(f"{base_url}/index.html", wait_until="networkidle")

    exp_light_bg = exp(f"light:{default_accent}", "--ol-color-bg")
    exp_light_surface = exp(f"light:{default_accent}", "--ol-color-surface")
    exp_dark_bg = exp(f"dark:{default_accent}", "--ol-color-bg")
    exp_dark_surface = exp(f"dark:{default_accent}", "--ol-color-surface")
    exp_dark_fg = exp(f"dark:{default_accent}", "--ol-color-fg")

    # T1-F5-01 & T1-F5-02: Light, Dark, .dark, colorScheme
    page.evaluate(
        "() => { const r = document.documentElement; r.classList.remove('dark'); r.setAttribute('data-theme', 'light'); }"
    )
    light_vars = read_vars(
        page, ["--ol-color-bg", "--ol-color-surface", "--ol-color-fg"]
    )
    light_cs = page.evaluate(
        "() => getComputedStyle(document.documentElement).colorScheme"
    )

    page.evaluate(
        "() => { const r = document.documentElement; r.setAttribute('data-theme', 'dark'); }"
    )
    dark_vars = read_vars(
        page, ["--ol-color-bg", "--ol-color-surface", "--ol-color-fg"]
    )
    dark_cs = page.evaluate(
        "() => getComputedStyle(document.documentElement).colorScheme"
    )
    page.evaluate(
        "() => { const r = document.documentElement; r.removeAttribute('data-theme'); r.classList.add('dark'); }"
    )
    dark_class_vars = read_vars(
        page, ["--ol-color-bg", "--ol-color-surface", "--ol-color-fg"]
    )
    checks.append(
        make_check(
            "T1-F5-01",
            "F5",
            "tier1",
            exp_light_bg is not None
            and exp_dark_bg is not None
            and normalize_hex(light_vars["--ol-color-bg"]) == exp_light_bg
            and normalize_hex(light_vars["--ol-color-surface"]) == exp_light_surface
            and normalize_hex(dark_vars["--ol-color-bg"]) == exp_dark_bg
            and normalize_hex(dark_vars["--ol-color-surface"]) == exp_dark_surface
            and normalize_hex(dark_vars["--ol-color-fg"]) == exp_dark_fg
            and normalize_hex(dark_class_vars["--ol-color-bg"]) == exp_dark_bg
            and len(has_light_dark(light_vars)) == 0
            and len(has_light_dark(dark_vars)) == 0,
            f"lightBg={light_vars['--ol-color-bg']} darkBg={dark_vars['--ol-color-bg']} classDark={dark_class_vars['--ol-color-bg']}",
        )
    )
    checks.append(
        make_check(
            "T1-F5-02",
            "F5",
            "tier1",
            light_cs == "light" and dark_cs == "dark",
            f"colorScheme light={light_cs} dark={dark_cs}",
        )
    )

    # T1-F5-03: System prefers-color-scheme emulation
    page.evaluate(
        "() => { const r = document.documentElement; r.removeAttribute('data-theme'); r.classList.remove('dark', 'light'); }"
    )
    page.emulate_media(color_scheme="dark")
    sys_dark = read_vars(page, ["--ol-color-bg"])
    page.emulate_media(color_scheme="light")
    sys_light = read_vars(page, ["--ol-color-bg"])
    checks.append(
        make_check(
            "T1-F5-03",
            "F5",
            "tier1",
            exp_dark_bg is not None
            and exp_light_bg is not None
            and normalize_hex(sys_dark["--ol-color-bg"]) == exp_dark_bg
            and normalize_hex(sys_light["--ol-color-bg"]) == exp_light_bg,
            f"media dark={sys_dark['--ol-color-bg']} light={sys_light['--ol-color-bg']}",
        )
    )

    # T1-F3-04: Cycle all 6 optical accents in Light & Dark
    accent_cycle_ok = True
    accent_cycle_msgs = []
    for mode in ("light", "dark"):
        prev_solids = set()
        for acc in accents:
            page.evaluate(
                """({ mode, acc }) => {
                  const r = document.documentElement;
                  r.setAttribute('data-theme', mode);
                  r.setAttribute('data-accent', acc);
                }""",
                {"mode": mode, "acc": acc},
            )
            vals = read_vars(
                page,
                [
                    "--ol-color-accent-solid",
                    "--ol-color-accent-text",
                    "--ol-color-focus-ring",
                ],
            )
            expected_solid = exp(f"{mode}:{acc}", "--ol-color-accent-solid")
            if expected_solid is None or normalize_hex(vals["--ol-color-accent-solid"]) != expected_solid:
                accent_cycle_ok = False
                accent_cycle_msgs.append(
                    f"{mode}/{acc} got={vals['--ol-color-accent-solid']} exp={expected_solid}"
                )
            prev_solids.add(normalize_hex(vals["--ol-color-accent-solid"]))
        if len(prev_solids) != len(accents):
            accent_cycle_ok = False
            accent_cycle_msgs.append(f"{mode} distinct solids={len(prev_solids)}")
    checks.append(
        make_check(
            "T1-F3-04",
            "F3",
            "tier1",
            accent_cycle_ok,
            f"All {len(accents)} optical accents produce distinct concrete tokens in Light & Dark"
            if accent_cycle_ok
            else "; ".join(accent_cycle_msgs[:6]),
        )
    )

    # T1-F3-05 & T1-F3-06: 12 combos parity + dark contrast + status invariance
    mismatches = []
    dark_contrast_failures = []
    status_failures = []
    baseline_status = {}
    for mode in ("light", "dark"):
        page.evaluate(
            """({ mode, acc }) => {
              const r = document.documentElement;
              r.setAttribute('data-theme', mode);
              r.setAttribute('data-accent', acc);
            }""",
            {"mode": mode, "acc": default_accent},
        )
        baseline_status[mode] = read_vars(page, status_keys)

    for acc in accents:
        for mode in ("light", "dark"):
            combo_key = f"{mode}:{acc}"
            expected = expected_combos.get(combo_key)
            if not expected:
                mismatches.append(f"missing expected combo {combo_key}")
                continue
            page.evaluate(
                """({ mode, acc }) => {
                  const r = document.documentElement;
                  r.setAttribute('data-theme', mode);
                  r.setAttribute('data-accent', acc);
                }""",
                {"mode": mode, "acc": acc},
            )
            keys = [
                "--ol-color-bg",
                "--ol-color-surface",
                "--ol-color-accent-solid",
                "--ol-color-accent-solid-hover",
                "--ol-color-accent-on-solid",
            ]
            got = read_vars(page, keys + status_keys)
            if has_light_dark(got):
                mismatches.append(f"{combo_key}: light-dark found")
            for k in keys:
                if normalize_hex(got[k]) != normalize_hex(expected[k]):
                    mismatches.append(
                        f"{combo_key} {k}: got {got[k]} expected {expected[k]}"
                    )
            if mode == "dark":
                c1 = contrast_ratio(
                    got["--ol-color-accent-on-solid"],
                    got["--ol-color-accent-solid"],
                    got["--ol-color-bg"],
                )
                c2 = contrast_ratio(
                    got["--ol-color-accent-on-solid"],
                    got["--ol-color-accent-solid-hover"],
                    got["--ol-color-bg"],
                )
                if c1 is None or c1 < 4.5 or c2 is None or c2 < 4.5:
                    dark_contrast_failures.append(
                        f"{combo_key}: solid={c1} hover={c2}"
                    )
            for sk in status_keys:
                if got[sk] != baseline_status[mode][sk]:
                    status_failures.append(
                        f"{combo_key} {sk}: {got[sk]} != {baseline_status[mode][sk]}"
                    )

    checks.append(
        make_check(
            "T1-F3-05",
            "F3",
            "tier1",
            len(dark_contrast_failures) == 0 and len(mismatches) == 0,
            f"All {len(accents) * 2} Chromium (mode × accent) combos match & dark solid contrast >= 4.5"
            if not (dark_contrast_failures or mismatches)
            else "; ".join((dark_contrast_failures + mismatches)[:8]),
        )
    )
    checks.append(
        make_check(
            "T1-F3-06",
            "F3",
            "tier1",
            len(status_failures) == 0,
            f"All {len(status_keys)} status tokens invariant across {len(accents) * 2} combos"
            if not status_failures
            else "; ".join(status_failures[:8]),
        )
    )

    # T1-F4-04: Optical vars & probe computed style in Chromium
    if required_optical_vars:
        opt_vals = read_vars(page, required_optical_vars)
        missing_opt = [k for k, v in opt_vals.items() if not v or "var(" in v]
        probe = page.evaluate(
            """() => {
              const el = document.getElementById('optical-probe');
              if (!el) return null;
              const cs = getComputedStyle(el);
              return {
                backdropFilter: cs.backdropFilter || cs.webkitBackdropFilter || 'none',
                borderRadius: cs.borderRadius,
                boxShadow: cs.boxShadow,
              };
            }"""
        )
        checks.append(
            make_check(
                "T1-F4-04",
                "F4",
                "tier1",
                len(missing_opt) == 0
                and probe is not None
                and probe["backdropFilter"] != "none"
                and probe["borderRadius"] != "0px"
                and probe["boxShadow"] != "none",
                f"missingOptical={missing_opt[:5]}, probe={probe}",
            )
        )

    # T1-F4-05: Fonts loading and Geist ZH unicode-range
    font_info = page.evaluate(
        """async () => {
          await document.fonts.ready;
          const loaded = [];
          for (const f of document.fonts) {
            loaded.push({ family: f.family, status: f.status, unicodeRange: f.unicodeRange });
          }
          const zhProbe = document.getElementById('zh-probe');
          const zhRect = zhProbe ? zhProbe.getBoundingClientRect() : null;
          return {
            loaded,
            zhFont: zhProbe ? getComputedStyle(zhProbe).fontFamily : '',
            zhWidth: zhRect ? zhRect.width : 0,
          };
        }"""
    )
    loaded_families = {
        f["family"].strip('"') for f in font_info["loaded"] if f["status"] == "loaded"
    }
    zh_faces = [
        f for f in font_info["loaded"] if f["family"].strip('"') == "Geist ZH"
    ]
    zh_range_ok = any(
        "U+0-B6" in (f.get("unicodeRange") or "").upper()
        or "U+0000-00B6" in (f.get("unicodeRange") or "").upper()
        for f in zh_faces
    )
    checks.append(
        make_check(
            "T1-F4-05",
            "F4",
            "tier1",
            "Geist" in loaded_families
            and "Geist Mono" in loaded_families
            and zh_range_ok
            and font_info["zhWidth"] > 0
            and len(monitor.http_errors) == 0,
            f"Loaded fonts={sorted(loaded_families)}, geistZhFaces={len(zh_faces)}",
        )
    )

    # T1-F5-05: Reduced transparency collapses #optical-probe to opaque
    set_reduced_transparency(page, True, monitor.cdp_cache)
    page.wait_for_timeout(60)
    rt_probe = _probe_glass_elements(page)
    set_reduced_transparency(page, None, monitor.cdp_cache)
    checks.append(
        make_check(
            "T1-F5-05",
            "F5",
            "tier1",
            rt_probe["count"] > 0 and rt_probe["allOpaque"],
            f"prefers-reduced-transparency probe={rt_probe}",
        )
    )

    # Tier 2 Chromium token boundary checks:
    # T2-F5-01: 4-level alternating cascade + system override + invalid data-theme fallback
    cascade_vals = page.evaluate(
        """() => {
          const ids = ['lvl1', 'lvl2', 'lvl3', 'lvl4'];
          return ids.map((id) => {
            const el = document.getElementById(id);
            return el ? getComputedStyle(el).getPropertyValue('--ol-color-bg').trim() : '';
          });
        }"""
    )
    cascade_hex = [normalize_hex(v) for v in cascade_vals]
    page.evaluate(
        "() => { const r = document.documentElement; r.removeAttribute('data-theme'); r.classList.remove('dark', 'light'); }"
    )
    page.emulate_media(color_scheme="dark")
    sys_override = page.evaluate(
        """() => {
          const outer = getComputedStyle(document.documentElement).getPropertyValue('--ol-color-bg').trim();
          const innerEl = document.getElementById('sys-light-child');
          const inner = innerEl ? getComputedStyle(innerEl).getPropertyValue('--ol-color-bg').trim() : '';
          const invalidSys = getComputedStyle(document.getElementById('invalid-theme-el')).getPropertyValue('--ol-color-bg').trim();
          return { outer, inner, invalidSys };
        }"""
    )
    page.emulate_media(color_scheme="light")
    page.evaluate(
        "() => { const r = document.documentElement; r.setAttribute('data-theme', 'light'); r.classList.remove('dark', 'light'); }"
    )
    dark_nested_light = page.evaluate(
        """() => {
          const el = document.getElementById('dark-nested-light');
          const inv = document.getElementById('invalid-theme-el');
          const cs = el ? getComputedStyle(el) : null;
          return {
            bg: cs ? cs.getPropertyValue('--ol-color-bg').trim() : '',
            cs: cs ? cs.colorScheme : '',
            invalidLight: inv ? getComputedStyle(inv).getPropertyValue('--ol-color-bg').trim() : '',
          };
        }"""
    )
    t2_f5_01_ok = (
        exp_dark_bg is not None
        and exp_light_bg is not None
        and cascade_hex == [exp_dark_bg, exp_light_bg, exp_dark_bg, exp_light_bg]
        and normalize_hex(sys_override["outer"]) == exp_dark_bg
        and normalize_hex(sys_override["inner"]) == exp_light_bg
        and normalize_hex(sys_override["invalidSys"]) == exp_dark_bg
        and normalize_hex(dark_nested_light["bg"]) == exp_light_bg
        and dark_nested_light["cs"] == "light"
        and normalize_hex(dark_nested_light["invalidLight"]) == exp_light_bg
    )
    checks.append(
        make_check(
            "T2-F5-01",
            "F5",
            "tier2",
            t2_f5_01_ok,
            f"4-level cascade={cascade_hex} sysOverride={sys_override} darkNested={dark_nested_light}",
        )
    )

    # T2-F3-04: Nested optical accent cascade + invalid legacy accent="linkos" fallback to cobalt
    page.evaluate(
        f"() => {{ const r = document.documentElement; r.setAttribute('data-theme', 'light'); r.setAttribute('data-accent', '{default_accent}'); }}"
    )
    nested_acc = page.evaluate(
        """() => {
          const r = (id) => {
            const el = document.getElementById(id);
            return el ? getComputedStyle(el).getPropertyValue('--ol-color-accent-solid').trim() : '';
          };
          return {
            outer: r('acc-outer'),
            mid: r('acc-mid'),
            inner: r('acc-inner'),
            invalidLegacy: r('invalid-accent-el'),
          };
        }"""
    )
    checks.append(
        make_check(
            "T2-F3-04",
            "F3",
            "tier2",
            normalize_hex(nested_acc["outer"]) == exp("light:iris", "--ol-color-accent-solid")
            and normalize_hex(nested_acc["mid"]) == exp("light:solar", "--ol-color-accent-solid")
            and normalize_hex(nested_acc["inner"]) == exp("light:crimson", "--ol-color-accent-solid")
            and normalize_hex(nested_acc["invalidLegacy"]) == exp(f"light:{default_accent}", "--ol-color-accent-solid"),
            f"nested accents & invalid linkos fallback={nested_acc}",
        )
    )

    # T2-F3-05: Status tone isolation under solar & crimson Light & Dark
    st_iso_ok = True
    for acc in ("solar", "crimson"):
        for mode in ("light", "dark"):
            page.evaluate(
                """({ mode, acc }) => {
                  const r = document.documentElement;
                  r.setAttribute('data-theme', mode);
                  r.setAttribute('data-accent', acc);
                }""",
                {"mode": mode, "acc": acc},
            )
            cur_st = read_vars(
                page,
                [
                    "--ol-color-success-solid",
                    "--ol-color-warning-solid",
                    "--ol-color-danger-solid",
                    "--ol-color-info-solid",
                ],
            )
            for k, v in cur_st.items():
                if v != baseline_status[mode].get(k):
                    st_iso_ok = False
    checks.append(
        make_check(
            "T2-F3-05",
            "F3",
            "tier2",
            st_iso_ok,
            "Status solid tones remain isolated under solar & crimson in Light & Dark",
        )
    )

    # T2-F4-04: Density compact vs comfortable
    page.evaluate(
        "() => document.documentElement.setAttribute('data-density', 'compact')"
    )
    compact_md = read_vars(page, ["--ol-size-control-md"])["--ol-size-control-md"]
    page.evaluate(
        "() => document.documentElement.setAttribute('data-density', 'comfortable')"
    )
    comfy_md = read_vars(page, ["--ol-size-control-md"])["--ol-size-control-md"]
    checks.append(
        make_check(
            "T2-F4-04",
            "F4",
            "tier2",
            compact_md == "2rem" and comfy_md == "2.25rem",
            f"density compact={compact_md} comfortable={comfy_md}",
        )
    )

    # T2-F5-02: Geist ZH CJK punctuation exclusion + blocked .woff2 graceful degradation
    cjk_punct_check = page.evaluate(
        """() => {
          const faces = [...document.fonts].filter((f) => f.family.replace(/"/g, '') === 'Geist ZH');
          const ranges = faces.map((f) => f.unicodeRange).join(' ');
          const excluded = !ranges.includes('2014') && !ranges.includes('201C') && !ranges.includes('2026');
          const el = document.getElementById('zh-punct');
          const rect = el ? el.getBoundingClientRect() : null;
          return { ranges, excluded, visible: rect ? rect.width > 0 && rect.height > 0 : false };
        }"""
    )
    monitor.ignore_request_failures = True
    page.route("**/*.woff2", lambda route: route.abort())
    page.reload(wait_until="networkidle")
    dom_no_font = audit_dom(page)
    page.unroute("**/*.woff2")
    monitor.ignore_request_failures = False
    checks.append(
        make_check(
            "T2-F5-02",
            "F5",
            "tier2",
            cjk_punct_check["excluded"]
            and cjk_punct_check["visible"]
            and not dom_no_font["overflow"]
            and len(monitor.page_errors) == 0,
            f"Geist ZH punct excluded={cjk_punct_check['excluded']} blockedWoff2Overflow={dom_no_font['overflow']}",
        )
    )

    csp_viols = monitor.all_csp_violations()
    return {
        "ok": all(c["passed"] for c in checks) and len(csp_viols) == 0,
        "suite": "tier1_tokens",
        "checks": checks,
        "cspViolations": csp_viols,
        "consoleErrors": monitor.console_errors,
        "pageErrors": monitor.page_errors,
        "failedRequests": monitor.failed_requests,
        "externalRequests": monitor.external_requests,
    }


def run_tier1_ui_vp(
    page: Page, monitor: PageMonitor, payload: dict[str, Any]
) -> dict[str, Any]:
    ui_url = (payload.get("uiDemoUrl") or "").rstrip("/")
    vp_url = (payload.get("vpUrl") or "").rstrip("/")
    exp_light = payload.get("expectedCobaltLight") or {}
    exp_dark = payload.get("expectedCobaltDark") or {}
    exp_solar_light = payload.get("expectedSolarLight") or {}
    exp_dark_bg = normalize_hex(exp_dark.get("--ol-color-bg", ""))
    exp_light_bg = normalize_hex(exp_light.get("--ol-color-bg", ""))
    exp_cobalt_solid = normalize_hex(exp_light.get("--ol-color-accent-solid", ""))
    exp_solar_solid = normalize_hex(exp_solar_light.get("--ol-color-accent-solid", ""))
    checks: list[dict[str, Any]] = []

    if ui_url:
        demo_files = [
            "index.html",
            "workbench.html",
            "site.html",
            "auth.html",
            "components.html",
        ]
        all_demos_ok = True
        demo_details = []
        for f in demo_files:
            monitor.reset_events()
            page.set_viewport_size({"width": 1440, "height": 900})
            resp = page.goto(f"{ui_url}/{f}", wait_until="networkidle")
            status = resp.status if resp else 0
            csp = monitor.read_csp()
            inline_attrs = csp.get("inlineStyleAttrs", -1)
            if (
                status != 200
                or csp.get("violations")
                or inline_attrs != 0
                or monitor.page_errors
                or monitor.failed_requests
                or monitor.http_errors
            ):
                all_demos_ok = False
                demo_details.append(
                    f"{f}: status={status} csp={len(csp.get('violations', []))} "
                    f"inlineStyleAttrs={inline_attrs} pageErr={len(monitor.page_errors)} "
                    f"httpErr={len(monitor.http_errors)}"
                )

        # SVG icons check
        monitor.reset_events()
        page.goto(f"{ui_url}/components.html", wait_until="networkidle")
        svg_boxes = page.evaluate(
            """() => {
              const uses = [...document.querySelectorAll('svg use')];
              return uses.slice(0, 20).map((u) => {
                const svg = u.closest('svg');
                const r = svg ? svg.getBoundingClientRect() : { width: 0, height: 0 };
                return { href: u.getAttribute('href') || '', w: r.width, h: r.height };
              });
            }"""
        )
        icons_ok = len(svg_boxes) > 0 and all(
            b["w"] > 0 and b["h"] > 0 for b in svg_boxes
        )

        # workbench.html accent resolution
        page.goto(f"{ui_url}/workbench.html", wait_until="networkidle")
        page.evaluate(
            """() => {
              const r = document.documentElement;
              r.setAttribute('data-theme', 'light');
              r.setAttribute('data-accent', 'cobalt');
            }"""
        )
        ui_vars = read_vars(page, ["--ol-color-accent-solid", "--ol-color-bg"])
        accent_ok = (
            exp_cobalt_solid is not None
            and normalize_hex(ui_vars["--ol-color-accent-solid"]) == exp_cobalt_solid
        )
        checks.append(
            make_check(
                "T1-F8-05",
                "F8",
                "tier1",
                all_demos_ok and icons_ok and accent_ok,
                f"demos={all_demos_ok}, icons={icons_ok} ({len(svg_boxes)}), cobaltAccent={ui_vars['--ol-color-accent-solid']}",
            )
        )

        # T2-F8-02: workbench responsive 375/768/1024/1440 + dark mode + skip link / popover Esc
        vp_ok = True
        vp_msgs = []
        for w, h in [(375, 812), (768, 1024), (1024, 768), (1440, 900)]:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(50)
            dom = audit_dom(page)
            if dom["overflow"]:
                vp_ok = False
                vp_msgs.append(
                    f"{w}: scrollWidth={dom['scrollWidth']} > {dom['innerWidth']}"
                )
        dark_ui_ok = True
        for f in ("index.html", "site.html"):
            page.goto(f"{ui_url}/{f}", wait_until="networkidle")
            page.evaluate(
                "() => { document.documentElement.classList.add('dark'); document.documentElement.setAttribute('data-theme', 'dark'); }"
            )
            bg = read_vars(page, ["--ol-color-bg"])["--ol-color-bg"]
            if exp_dark_bg is not None and normalize_hex(bg) != exp_dark_bg:
                dark_ui_ok = False
            elif normalize_hex(bg) == exp_light_bg:
                dark_ui_ok = False
        page.goto(f"{ui_url}/index.html", wait_until="networkidle")
        skip_ok = page.evaluate(
            """() => {
              const skip = document.querySelector('.ol-skip-link');
              const main = document.querySelector('#main, main');
              return Boolean(skip && main);
            }"""
        )
        page.goto(f"{ui_url}/components.html", wait_until="networkidle")
        has_pop = page.locator("[popovertarget]").count() > 0
        pop_ok = True
        if has_pop:
            page.locator("[popovertarget]").first.click()
            page.keyboard.press("Escape")
            pop_ok = page.locator(":popover-open").count() == 0
        checks.append(
            make_check(
                "T2-F8-02",
                "F8",
                "tier2",
                vp_ok and dark_ui_ok and skip_ok and pop_ok,
                f"uiResponsive={vp_ok}, darkUi={dark_ui_ok}, skip={skip_ok}, popoverEsc={pop_ok}",
            )
        )

    if vp_url:
        vp_routes = ["/", "/guide.html", "/components.html", "/zh/guide.html"]
        vp_ok = True
        vp_msgs = []
        for rt in vp_routes:
            monitor.reset_events()
            page.set_viewport_size({"width": 1440, "height": 900})
            resp = page.goto(f"{vp_url}{rt}", wait_until="networkidle")
            st = resp.status if resp else 0
            dom = audit_dom(page)
            vals = read_vars(page, ["--ol-color-bg", "--vp-c-brand-1"])
            bg_concrete = parse_css_color(vals.get("--ol-color-bg", "")) is not None
            if (
                st != 200
                or monitor.page_errors
                or monitor.failed_requests
                or monitor.http_errors
                or dom["overflow"]
                or has_light_dark(vals)
                or not bg_concrete
            ):
                vp_ok = False
                vp_msgs.append(
                    f"{rt}: st={st} pageErr={len(monitor.page_errors)} "
                    f"httpErr={len(monitor.http_errors)} overflow={dom['overflow']} bg={vals.get('--ol-color-bg')}"
                )
        monitor.reset_events()
        page.goto(f"{vp_url}/", wait_until="networkidle")
        page.evaluate("() => document.documentElement.classList.add('dark')")
        dark_vp = read_vars(page, ["--ol-color-bg", "--vp-c-brand-1"])
        dark_vp_ok = (
            (exp_dark_bg is None or normalize_hex(dark_vp["--ol-color-bg"]) == exp_dark_bg)
            and not has_light_dark(dark_vp)
            and parse_css_color(dark_vp["--vp-c-brand-1"]) is not None
        )
        checks.append(
            make_check(
                "T1-F8-06",
                "F8",
                "tier1",
                vp_ok and dark_vp_ok,
                f"VP routesOk={vp_ok}, darkOk={dark_vp_ok} ({dark_vp})",
            )
        )

        # T2-F8-04: Accent switching + Multi-viewport EN & ZH on VitePress playground
        page.evaluate(
            "() => { document.documentElement.classList.remove('dark'); document.documentElement.setAttribute('data-accent', 'solar'); }"
        )
        vp_solar = read_vars(page, ["--ol-color-accent-solid"])["--ol-color-accent-solid"]
        accent_vp_ok = (
            exp_solar_solid is None or normalize_hex(vp_solar) == exp_solar_solid
        )
        vp_resp_ok = True
        vp_resp_msgs = []
        for rt in ("/", "/zh/"):
            for w, h in [(375, 812), (768, 1024), (1440, 900)]:
                page.set_viewport_size({"width": w, "height": h})
                page.goto(f"{vp_url}{rt}", wait_until="networkidle")
                for dark in (False, True):
                    if dark:
                        page.evaluate(
                            "() => document.documentElement.classList.add('dark')"
                        )
                    else:
                        page.evaluate(
                            "() => document.documentElement.classList.remove('dark')"
                        )
                    dom = audit_dom(page)
                    if (
                        dom["overflow"]
                        or dom["h1Count"] != 1
                        or dom["minFontSize"] < 11
                    ):
                        vp_resp_ok = False
                        vp_resp_msgs.append(
                            f"{rt}@{w} dark={dark}: overflow={dom['overflow']} h1={dom['h1Count']} minFs={dom['minFontSize']}"
                        )
        checks.append(
            make_check(
                "T2-F8-04",
                "F8",
                "tier2",
                accent_vp_ok and vp_resp_ok,
                f"VP solar={vp_solar}, EN/ZH 375/768/1440 clean={vp_resp_ok} ({'; '.join(vp_resp_msgs[:4])})",
            )
        )

    return {
        "ok": all(c["passed"] for c in checks) and len(monitor.page_errors) == 0,
        "suite": "tier1_ui_vp",
        "checks": checks,
        "cspViolations": monitor.all_csp_violations(),
        "consoleErrors": monitor.console_errors,
        "pageErrors": monitor.page_errors,
        "failedRequests": monitor.failed_requests,
        "externalRequests": monitor.external_requests,
    }


def _resolve_methodology_sliders(page: Page) -> Any:
    """Resolve methodology/concentricity sliders across input[type=range], [role=slider], or mixed."""
    concentric_sliders = page.locator(
        '#concentric input[type="range"], #concentric [role="slider"]'
    )
    if concentric_sliders.count() > 0:
        return concentric_sliders
    aria_sliders = page.locator('[role="slider"]')
    if aria_sliders.count() >= 2:
        return aria_sliders
    return page.locator('input[type="range"], [role="slider"]')


def _drive_slider(
    page: Page,
    idx: int,
    target_mode: str | float | int,
    sliders: Any = None,
) -> dict[str, Any]:
    """Drive either <input type='range'> or [role='slider'] (KineticSlider)."""
    resolved = sliders if sliders is not None else _resolve_methodology_sliders(page)
    if resolved.count() <= idx:
        return {"kind": "none", "ok": False, "error": f"slider idx {idx} not found"}

    sl = resolved.nth(idx)
    try:
        meta = sl.evaluate(
            """el => ({
              tag: el.tagName.toLowerCase(),
              type: (el.getAttribute('type') || '').toLowerCase(),
              min: el.getAttribute('min'),
              max: el.getAttribute('max'),
              step: el.getAttribute('step')
            })"""
        )
    except Exception as exc:
        return {"kind": "unknown", "ok": False, "error": str(exc)}

    if meta["tag"] == "input" and meta["type"] == "range":
        try:
            rmin = float(meta["min"]) if meta["min"] not in (None, "") else 0.0
            rmax = float(meta["max"]) if meta["max"] not in (None, "") else 100.0
            rstep = float(meta["step"]) if meta["step"] not in (None, "", "any") else 1.0
            if target_mode == "min":
                target_num = rmin
            elif target_mode == "max":
                target_num = rmax
            elif target_mode == "mid":
                raw_mid = rmin + (rmax - rmin) * 0.5
                if rstep > 0:
                    raw_mid = rmin + round((raw_mid - rmin) / rstep) * rstep
                target_num = max(rmin, min(rmax, raw_mid))
            else:
                target_num = max(rmin, min(rmax, float(target_mode)))
            val_str = (
                str(int(target_num))
                if target_num == int(target_num)
                else f"{target_num:g}"
            )
            sl.fill(val_str)
            page.wait_for_timeout(60)
            return {
                "kind": "range",
                "ok": True,
                "value": sl.input_value(),
                "min": rmin,
                "max": rmax,
            }
        except Exception as exc:
            return {"kind": "range", "ok": False, "error": str(exc)}

    try:
        vmin = float(sl.get_attribute("aria-valuemin") or 0)
        vmax = float(sl.get_attribute("aria-valuemax") or 100)
        sl.focus()
        if target_mode == "min":
            page.keyboard.press("Home")
        elif target_mode == "max":
            page.keyboard.press("End")
        else:
            target_num = (
                vmin + (vmax - vmin) * 0.5
                if target_mode == "mid"
                else max(vmin, min(vmax, float(target_mode)))
            )
            if target_num <= vmin:
                page.keyboard.press("Home")
            elif target_num >= vmax:
                page.keyboard.press("End")
            else:
                before_aria = sl.get_attribute("aria-valuenow")
                box = sl.bounding_box()
                if box and box["width"] > 0 and vmax > vmin:
                    ratio = max(0.02, min(0.98, (target_num - vmin) / (vmax - vmin)))
                    cx = box["x"] + box["width"] * 0.5
                    cy = box["y"] + box["height"] * 0.5
                    tx = box["x"] + box["width"] * ratio
                    page.mouse.move(cx, cy)
                    page.mouse.down()
                    page.mouse.move(tx, cy, steps=4)
                    page.mouse.up()
                after_drag = sl.get_attribute("aria-valuenow")
                if after_drag == before_aria:
                    steps = max(
                        1,
                        min(
                            10,
                            round((target_num - vmin) / max(1.0, (vmax - vmin) / 10.0)),
                        ),
                    )
                    for _ in range(steps):
                        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(80)
        return {
            "kind": "aria",
            "ok": True,
            "value": sl.get_attribute("aria-valuenow"),
            "min": vmin,
            "max": vmax,
        }
    except Exception as exc:
        return {"kind": "aria", "ok": False, "error": str(exc)}


def _interact_methodology_playgrounds(page: Page) -> dict[str, Any]:
    """Interact opaque-box with controls on /methodology (sliders, inputs, buttons, tabs)."""
    info = page.evaluate(
        """() => {
          const text = document.body ? document.body.innerText : '';
          const hasKeywords = /(concentric|radius|glass|material|specular|elevation|axiom|refraction|fresnel|kinetic|同心|材质|光照|光学|公理|折射|菲涅尔|阻尼)/i.test(text);
          const sliders = document.querySelectorAll('input[type="range"], [role="slider"], input[type="number"]').length;
          return { hasKeywords, sliders };
        }"""
    )
    interacted = 0
    sliders = _resolve_methodology_sliders(page)
    slider_cnt = sliders.count()
    if slider_cnt >= 2:
        r0 = _drive_slider(page, 0, "mid", sliders)
        r1 = _drive_slider(page, 1, "min", sliders)
        if r0.get("ok") or r1.get("ok"):
            interacted += 1
    elif slider_cnt == 1:
        r0 = _drive_slider(page, 0, "mid", sliders)
        if r0.get("ok"):
            interacted += 1

    tabs = page.get_by_role("tab")
    if tabs.count() >= 2:
        for idx in range(min(tabs.count(), 4)):
            if tabs.nth(idx).is_visible():
                try:
                    tabs.nth(idx).click()
                    page.wait_for_timeout(60)
                    interacted += 1
                except Exception:
                    pass
    return {
        "hasKeywords": info["hasKeywords"],
        "sliders": info["sliders"],
        "interacted": interacted,
    }


def run_tier1_showcase(
    page: Page, monitor: PageMonitor, payload: dict[str, Any]
) -> dict[str, Any]:
    base_url = payload["baseUrl"].rstrip("/")
    accents = payload.get("accents", ["cobalt", "iris", "amethyst", "cerulean", "solar", "crimson"])
    routes = payload.get("routes", ["/", "/methodology", "/workbench", "/patterns", "/registry"])
    expected_combos = payload.get("expectedByCombo") or {}
    checks: list[dict[str, Any]] = []

    def exp(combo: str, var_name: str) -> str | None:
        raw = expected_combos.get(combo, {}).get(var_name)
        return normalize_hex(raw) if raw else None

    # T1-F7-01: All 5 Showcase routes return 200, 1 h1, nav landmark, 0 CSP/console/page/ext errors
    page.set_viewport_size({"width": 1440, "height": 900})
    route_ok = True
    route_msgs = []
    for rt in routes:
        monitor.reset_events()
        resp = page.goto(f"{base_url}{rt}", wait_until="networkidle")
        dom = audit_dom(page)
        nav_count = page.get_by_role("navigation").count()
        if (
            resp is None
            or resp.status != 200
            or dom["h1Count"] != 1
            or nav_count < 1
            or not monitor.is_runtime_clean()
        ):
            route_ok = False
            route_msgs.append(
                f"{rt}: status={resp.status if resp else 0} h1={dom['h1Count']} nav={nav_count} {monitor.runtime_summary()}"
            )
    checks.append(
        make_check(
            "T1-F7-01",
            "F7",
            "tier1",
            route_ok,
            f"All {len(routes)} routes clean (200, 1 h1, nav, 0 CSP/runtime errors)"
            if route_ok
            else "; ".join(route_msgs),
        )
    )

    # T1-F2-05: /methodology Concentricity, Material & Lighting playgrounds
    monitor.reset_events()
    page.goto(f"{base_url}/methodology", wait_until="networkidle")
    meth_info = _interact_methodology_playgrounds(page)
    checks.append(
        make_check(
            "T1-F2-05",
            "F2",
            "tier1",
            meth_info["hasKeywords"]
            and (meth_info["sliders"] > 0 or meth_info["interacted"] > 0)
            and monitor.is_runtime_clean(),
            f"/methodology playgrounds={meth_info} {monitor.runtime_summary()}",
        )
    )

    # T1-F5-06: Reduced-transparency emulation on Showcase
    set_reduced_transparency(page, True, monitor.cdp_cache)
    page.wait_for_timeout(80)
    rt_info = _probe_glass_elements(page)
    set_reduced_transparency(page, None, monitor.cdp_cache)
    checks.append(
        make_check(
            "T1-F5-06",
            "F5",
            "tier1",
            rt_info["count"] > 0 and rt_info["allOpaque"],
            f"Showcase reduced-transparency glass probe={rt_info}",
        )
    )

    # T1-F7-02: Language switch EN <-> zh-CN + T5-07 zh-CN localization & live blur parity
    page.goto(f"{base_url}/", wait_until="networkidle")
    set_theme(page, "dark")
    zh_ok = set_language(page, "zh-CN")
    zh_text = page.evaluate("() => document.body.innerText.slice(0, 400)")
    zh_home_full = page.evaluate("() => document.body.innerText")
    blur_var = read_vars(page, ["--ol-glass-regular-blur"]).get("--ol-glass-regular-blur", "")
    zh_home_blur_ok = (
        bool(blur_var)
        and bool(re.search(r"[\u4e00-\u9fff]", zh_home_full))
        and not re.search(r"\b\d+px\s+blur\b", zh_home_full, re.I)
    )

    # Open CommandPalette in zh-CN and verify localized footer labels
    zh_cmd_ok = False
    zh_cmd_btn = _find_visible_role_control(
        page, ["button"], r"(Command|Search|搜索|命令|⌘K|Ctrl\+K)"
    )
    if zh_cmd_btn:
        zh_cmd_btn.click()
        page.wait_for_timeout(150)
    zh_dlg = page.get_by_role("dialog")
    if zh_dlg.count() > 0 and zh_dlg.first.is_visible():
        dlg_text = zh_dlg.first.inner_text()
        zh_cmd_ok = (
            ("导航" in dlg_text or "命令" in dlg_text or "搜索" in dlg_text)
            and ("选择" in dlg_text or "关闭" in dlg_text)
            and ("Navigate" not in dlg_text)
            and ("Select" not in dlg_text)
        )
        page.keyboard.press("Escape")
        _wait_dialogs_closed(page)

    # Check /methodology localization & 9-Axiom / typography zh-CN copy without English leaks
    page.goto(f"{base_url}/methodology", wait_until="networkidle")
    zh_meth_text = page.evaluate("() => document.body.innerText")
    zh_meth_ok = (
        ("Size / Leading" not in zh_meth_text)
        and ("Optical 4px Grid" not in zh_meth_text)
        and bool(re.search(r"(字号|行高|公理|同心|光学)", zh_meth_text))
    )

    # T5-11: Verify zero English aria-label / SVG diagram leaks across all classic routes in zh-CN
    forbidden_zh_strings = [
        "Notifications",
        "Trend sparkline",
        "Close dialog",
        "Select edge-api-east",
        "70° Key Light",
        "inset 0 1px rim",
    ]
    zh_a11y_leaks = []
    for rt in routes:
        page.goto(f"{base_url}{rt}", wait_until="networkidle")
        page.wait_for_timeout(80)
        if rt == "/workbench":
            # Toggle Bulk Select ON to render row selection checkboxes
            bulk_sw = page.get_by_role("switch", name=re.compile(r"批量选择"))
            if bulk_sw.count() > 0 and bulk_sw.first.is_visible():
                bulk_sw.first.click()
                page.wait_for_timeout(60)
        probe = page.evaluate(
            """(forbidden) => {
              const ariaLabels = [...document.querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label') || '');
              const svgTexts = [...document.querySelectorAll('svg text')].map((el) => (el.textContent || '').trim()).filter(Boolean);
              const imgLabels = [...document.querySelectorAll('[role="img"][aria-label]')].map((el) => el.getAttribute('aria-label') || '');
              const bodyText = document.body ? document.body.innerText : '';
              const hits = [];
              for (const term of forbidden) {
                if (ariaLabels.some((a) => a.includes(term))) hits.push('aria:' + term);
                if (svgTexts.some((s) => s.includes(term))) hits.push('svg:' + term);
                if (bodyText.includes(term)) hits.push('text:' + term);
              }
              const zhRx = /[\\u4e00-\\u9fff]/;
              const diagramLabels = [...svgTexts, ...imgLabels];
              const hasZhDiagram = diagramLabels.length === 0 || diagramLabels.some((s) => zhRx.test(s));
              return { hits, hasZhDiagram };
            }""",
            forbidden_zh_strings,
        )
        for h in probe.get("hits", []):
            zh_a11y_leaks.append(f"{rt}:{h}")
        if rt == "/methodology" and not probe.get("hasZhDiagram"):
            zh_a11y_leaks.append("/methodology:missing_zh_diagram_text")
        if rt == "/workbench":
            # Also verify useConfirm modal in zh-CN does not leak aria-label="Close dialog"
            wb_rows = page.get_by_role("row")
            if wb_rows.count() > 1:
                wb_rows.nth(1).click()
                page.wait_for_timeout(120)
                dlgs = _get_visible_dialogs(page, "dialog")
                if len(dlgs) > 0:
                    restart_btn = _find_visible_role_control(page, ["button"], r"(重启探测|重启|删除|撤销)", root=dlgs[0])
                    if restart_btn is not None:
                        restart_btn.click()
                        page.wait_for_timeout(120)
                        modal_probe = page.evaluate(
                            """() => {
                              const labels = [...document.querySelectorAll('[role="dialog"] [aria-label], [role="alertdialog"] [aria-label]')].map((el) => el.getAttribute('aria-label') || '');
                              return {
                                hasEnglishClose: labels.some((l) => l.includes('Close dialog')),
                                hasZhClose: labels.some((l) => l.includes('关闭')),
                              };
                            }"""
                        )
                        if modal_probe.get("hasEnglishClose") or not modal_probe.get("hasZhClose"):
                            zh_a11y_leaks.append(f"/workbench:confirm_modal={modal_probe}")
                _close_all_dialogs(page)

    page.goto(f"{base_url}/", wait_until="networkidle")
    set_theme(page, "light")
    en_ok = set_language(page, "en")
    en_text = page.evaluate("() => document.body.innerText.slice(0, 400)")
    checks.append(
        make_check(
            "T1-F7-02",
            "F7",
            "tier1",
            zh_ok and en_ok and zh_text != en_text and zh_home_blur_ok and zh_cmd_ok and zh_meth_ok,
            f"zh_ok={zh_ok} en_ok={en_ok} text_changed={zh_text != en_text} blur20Zh={zh_home_blur_ok} cmdZh={zh_cmd_ok} methZh={zh_meth_ok}",
        )
    )
    checks.append(
        make_check(
            "T5-11",
            "F7",
            "tier1",
            len(zh_a11y_leaks) == 0,
            "Zero zh-CN aria-label / SVG diagram English leaks across all 5 showcase routes"
            if len(zh_a11y_leaks) == 0
            else f"zh-CN leaks: {zh_a11y_leaks}",
        )
    )

    # T5-13: Mobile navigation & Registry drawers emit drawer.close labels (never toast.close)
    t5_13_errors: list[str] = []
    try:
        page.set_viewport_size({"width": 375, "height": 812})
        page.goto(f"{base_url}/", wait_until="networkidle")
        set_language(page, "en")
        page.get_by_role("button", name="Open navigation menu").click()
        page.wait_for_timeout(120)
        en_drawer_labels = page.evaluate(
            """() => [...document.querySelectorAll('[role="dialog"] button[aria-label]')].map((el) => el.getAttribute('aria-label') || '')"""
        )
        if "Close drawer" not in en_drawer_labels or any("Dismiss notification" in l for l in en_drawer_labels):
            t5_13_errors.append(f"en mobile nav drawer labels={en_drawer_labels}")
        page.keyboard.press("Escape")
        _wait_dialogs_closed(page)

        set_language(page, "zh-CN")
        page.get_by_role("button", name="打开导航菜单").click()
        page.wait_for_timeout(120)
        zh_drawer_labels = page.evaluate(
            """() => [...document.querySelectorAll('[role="dialog"] button[aria-label]')].map((el) => el.getAttribute('aria-label') || '')"""
        )
        if "关闭抽屉" not in zh_drawer_labels or any("关闭通知" in l for l in zh_drawer_labels):
            t5_13_errors.append(f"zh-CN mobile nav drawer labels={zh_drawer_labels}")
        page.keyboard.press("Escape")
        _wait_dialogs_closed(page)
    finally:
        set_language(page, "en")
        page.set_viewport_size({"width": 1440, "height": 900})
    checks.append(
        make_check(
            "T5-13",
            "F7",
            "tier1",
            len(t5_13_errors) == 0,
            "Mobile navigation drawer emits Close drawer / 关闭抽屉 (never Dismiss notification / 关闭通知)"
            if len(t5_13_errors) == 0
            else f"Drawer close label errors: {t5_13_errors}",
        )
    )

    # T1-F7-03: 3-way Theme switcher, 6-accent selector, Density toggle
    sys_ok = set_theme(page, "system")
    light_ok = set_theme(page, "light")
    bg_l = read_vars(page, ["--ol-color-bg"])["--ol-color-bg"]
    dark_ok = set_theme(page, "dark")
    bg_d = read_vars(page, ["--ol-color-bg"])["--ol-color-bg"]

    accent_ok = True
    for acc in ("cobalt", "iris", "crimson"):
        if not set_accent(page, acc):
            accent_ok = False
        got_acc = normalize_hex(read_vars(page, ["--ol-color-accent-solid"])["--ol-color-accent-solid"])
        exp_acc = exp(f"dark:{acc}", "--ol-color-accent-solid")
        if exp_acc is not None and got_acc != exp_acc:
            accent_ok = False

    d_comp = set_density(page, "compact")
    md_comp = read_vars(page, ["--ol-size-control-md"])["--ol-size-control-md"]
    d_comf = set_density(page, "comfortable")
    md_comf = read_vars(page, ["--ol-size-control-md"])["--ol-size-control-md"]

    checks.append(
        make_check(
            "T1-F7-03",
            "F7",
            "tier1",
            sys_ok
            and light_ok
            and dark_ok
            and normalize_hex(bg_l) != normalize_hex(bg_d)
            and accent_ok
            and d_comp
            and d_comf
            and md_comp == "2rem"
            and md_comf == "2.25rem",
            f"theme={sys_ok}/{light_ok}/{dark_ok}, accent={accent_ok}, density={d_comp}({md_comp})/{d_comf}({md_comf})",
        )
    )

    # T1-F10-03: Showcase light-dark() sweep & dark-mode solid button contrast >= 4.5
    ld_sweep = sweep_showcase_light_dark(page)
    dark_btn_contrast = check_solid_button_contrast(page)
    checks.append(
        make_check(
            "T1-F10-03",
            "F10",
            "tier1",
            ld_sweep["ok"] and dark_btn_contrast["ok"],
            f"lightDarkHits={len(ld_sweep['hits'])} darkSolidBtnChecked={dark_btn_contrast['checked']} failures={dark_btn_contrast['failures']}",
        )
    )

    # T1-F7-04: CommandPalette via button or Control+k / Meta+k -> /workbench
    cmd_btn = _find_visible_role_control(
        page, ["button"], r"(Command|Search|搜索|命令|⌘K|Ctrl\+K)"
    )
    if cmd_btn:
        cmd_btn.click()
        page.wait_for_timeout(150)
    dlg = page.get_by_role("dialog")
    if not (dlg.count() > 0 and dlg.first.is_visible()):
        page.keyboard.press("Control+k")
        page.wait_for_timeout(150)
    if not (dlg.count() > 0 and dlg.first.is_visible()):
        page.keyboard.press("Meta+k")
        page.wait_for_timeout(150)
    dlg_open = dlg.count() > 0 and dlg.first.is_visible()
    if dlg_open:
        inp = dlg.first.locator("input").first
        if inp.count() > 0:
            inp.fill("Workbench")
            page.wait_for_timeout(100)
            page.keyboard.press("Enter")
            page.wait_for_timeout(200)
    nav_ok = "/workbench" in page.url
    checks.append(
        make_check(
            "T1-F7-04",
            "F7",
            "tier1",
            dlg_open and nav_ok and len(monitor.all_csp_violations()) == 0,
            f"dialog={dlg_open} url={page.url}",
        )
    )

    # T1-F7-05: /workbench Canvas redraw + DataTable -> Drawer + /patterns Tree + Copy -> Toast
    page.goto(f"{base_url}/workbench", wait_until="networkidle")
    set_theme(page, "light")
    set_accent(page, "cobalt")
    canvas_before = page.evaluate(
        "() => { const c = document.querySelector('canvas'); return c ? c.toDataURL() : null; }"
    )
    set_theme(page, "dark")
    set_accent(page, "solar")
    page.wait_for_timeout(150)
    canvas_after = page.evaluate(
        "() => { const c = document.querySelector('canvas'); return c ? c.toDataURL() : null; }"
    )
    table_count = page.get_by_role("table").count()
    row_clicked = False
    rows = page.get_by_role("row")
    if rows.count() > 1:
        rows.nth(1).click()
        page.wait_for_timeout(150)
        row_clicked = page.get_by_role("dialog").count() > 0
        if row_clicked:
            page.keyboard.press("Escape")
            page.wait_for_timeout(100)

    # T1-F6-06: Base UI interactive primitives (Switch / Tabs)
    prim_interactions = 0
    switches = page.get_by_role("switch")
    if switches.count() > 0 and switches.first.is_visible():
        switches.first.click()
        page.wait_for_timeout(80)
        prim_interactions += 1
    tabs = page.get_by_role("tab")
    if tabs.count() > 1:
        for i in range(tabs.count()):
            if tabs.nth(i).is_visible():
                tabs.nth(i).click()
                page.wait_for_timeout(60)
                prim_interactions += 1
                break

    page.goto(f"{base_url}/patterns", wait_until="networkidle")
    pat_tabs = page.get_by_role("tab")
    if pat_tabs.count() > 1:
        for i in range(1, pat_tabs.count()):
            if pat_tabs.nth(i).is_visible():
                pat_tabs.nth(i).click()
                page.wait_for_timeout(60)
                prim_interactions += 1
                break
    tree_count = page.get_by_role("tree").count()
    tree_items = page.get_by_role("treeitem")
    if tree_items.count() > 0:
        tree_items.first.click()
        page.wait_for_timeout(100)
    copy_btn = _find_visible_role_control(page, ["button"], r"(Copy|复制)")
    toast_info = {"ok": False, "text": ""}
    if copy_btn:
        copy_btn.click()
        toast_info = wait_for_visible_toast(page)

    checks.append(
        make_check(
            "T1-F6-06",
            "F6",
            "tier1",
            prim_interactions >= 1 and monitor.is_runtime_clean(),
            f"Base UI interactive primitives exercised={prim_interactions}, {monitor.runtime_summary()}",
        )
    )
    checks.append(
        make_check(
            "T1-F7-05",
            "F7",
            "tier1",
            canvas_before is not None
            and canvas_after is not None
            and canvas_before != canvas_after
            and table_count >= 1
            and row_clicked
            and tree_count >= 1
            and toast_info["ok"]
            and len(monitor.all_csp_violations()) == 0,
            f"canvasDiff={canvas_before != canvas_after} tables={table_count} drawer={row_clicked} trees={tree_count} toast={toast_info}",
        )
    )

    # T1-F7-06: /registry live /r/registry.json fetch + light-dark sweep
    expected_registry_count = payload.get("registryCount", 62)
    page.goto(f"{base_url}/registry", wait_until="networkidle")
    reg_info = page.evaluate(
        "async () => { const r = await fetch('/r/registry.json'); if (!r.ok) return { status: r.status, count: 0 }; const j = await r.json(); return { status: r.status, count: (j.items || []).length }; }"
    )
    reg_ld = sweep_showcase_light_dark(page)
    checks.append(
        make_check(
            "T1-F7-06",
            "F7",
            "tier1",
            reg_info["status"] == 200
            and reg_info["count"] == expected_registry_count
            and reg_ld["ok"]
            and monitor.is_runtime_clean(),
            f"/r/registry.json status={reg_info['status']} count={reg_info['count']}/{expected_registry_count} {monitor.runtime_summary()}",
        )
    )

    # T1-F7-07: Patterns Popover Placement & Containment Gate (zh-CN Light + EN Dark)
    page.set_viewport_size({"width": 1440, "height": 900})
    popover_gate_results: list[dict[str, Any]] = []
    popover_gate_ok = True
    for pop_lang, pop_theme in (("zh-CN", "light"), ("en", "dark")):
        page.goto(f"{base_url}/patterns", wait_until="networkidle")
        set_language(page, pop_lang)
        set_theme(page, pop_theme)
        page.wait_for_timeout(100)
        pop_trigger = page.locator('[data-ol-patterns-popover-trigger="true"]').first
        if pop_trigger.count() == 0:
            pop_trigger = page.get_by_role(
                "button", name=re.compile(r"^(Open Popover|打开气泡卡片)$", re.I)
            ).first
        if pop_trigger.count() == 0:
            popover_gate_ok = False
            popover_gate_results.append({"locale": pop_lang, "theme": pop_theme, "error": "missing trigger"})
            continue
        pop_trigger.scroll_into_view_if_needed()
        page.wait_for_timeout(80)
        pop_trigger.click()
        page.wait_for_timeout(160)
        probe = page.evaluate(
            """() => {
              const trig = document.querySelector('[data-ol-patterns-popover-trigger="true"]');
              const pop = document.querySelector('[data-ol-patterns-popover-content="true"]')
                || document.querySelector('.ol-popover-popup');
              const card = document.querySelector('[data-ol-overlay-card="true"]')
                || (trig ? trig.closest('.ol-bezel-card, .ol-surface-card') : null);
              const footer = document.querySelector('footer');
              const dock = document.querySelector('[data-ol-floating-dock="true"]');
              const arrow = pop ? pop.querySelector('.ol-popover-arrow') : null;
              const tr = trig ? trig.getBoundingClientRect() : null;
              const pr = pop ? pop.getBoundingClientRect() : null;
              const cr = card ? card.getBoundingClientRect() : null;
              const fr = footer ? footer.getBoundingClientRect() : null;
              const dr = dock ? dock.getBoundingClientRect() : null;
              const ar = arrow ? arrow.getBoundingClientRect() : null;
              const arrowCs = arrow ? getComputedStyle(arrow) : null;
              const primaryBtns = pop ? [...pop.querySelectorAll('.ol-btn-primary')] : [];
              const fullWidthPrimary = primaryBtns.filter((b) => {
                const br = b.getBoundingClientRect();
                return pr && pr.width > 0 && br.width >= pr.width * 0.7;
              }).length;
              const sy = window.scrollY;
              return {
                found: Boolean(pop && pr && pr.width > 0 && pr.height > 0),
                side: pop ? pop.getAttribute('data-side') : '',
                align: pop ? pop.getAttribute('data-align') : '',
                triggerOpen: Boolean(trig && trig.hasAttribute('data-popup-open')),
                insideCardLeft: Boolean(pr && cr && pr.left >= cr.left - 2),
                overhangLeftPx: pr && cr ? Number((pr.left - cr.left).toFixed(1)) : -999,
                aboveFooter: Boolean(pr && fr && (pr.bottom + sy) <= (fr.top + sy) + 0.5),
                footerGapPx: pr && fr ? Number(((fr.top + sy) - (pr.bottom + sy)).toFixed(1)) : -999,
                aboveDock: Boolean(!dr || dr.width === 0 || (pr && pr.bottom <= dr.top + 0.5)),
                dockGapPx: pr && dr && dr.width > 0 ? Number((dr.top - pr.bottom).toFixed(1)) : 999,
                arrowVisible: Boolean(
                  arrow && ar && ar.width > 0 && ar.height > 0
                  && arrowCs && arrowCs.display !== 'none' && arrowCs.visibility !== 'hidden'
                ),
                primaryCtaCount: primaryBtns.length,
                fullWidthPrimaryCount: fullWidthPrimary,
                inViewportBounds: Boolean(
                  pr && pr.left >= 12 && pr.top >= 12
                  && pr.right <= window.innerWidth - 12
                  && pr.bottom <= window.innerHeight - 12
                ),
              };
            }"""
        )
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        case_ok = bool(
            probe.get("found")
            and probe.get("side") == "top"
            and probe.get("insideCardLeft")
            and probe.get("aboveFooter")
            and probe.get("aboveDock")
            and probe.get("arrowVisible")
            and probe.get("primaryCtaCount") == 0
            and probe.get("fullWidthPrimaryCount") == 0
            and probe.get("inViewportBounds")
        )
        if not case_ok:
            popover_gate_ok = False
        popover_gate_results.append({"locale": pop_lang, "theme": pop_theme, **probe})
    set_language(page, "en")
    set_theme(page, "dark")
    checks.append(
        make_check(
            "T1-F7-07",
            "F7",
            "tier1",
            popover_gate_ok and monitor.is_runtime_clean(),
            f"/patterns Popover placement & containment={popover_gate_results} {monitor.runtime_summary()}",
        )
    )

    # T1-F7-08: Showcase Vertical Spatial Stability Gate (|ΔH| <= 1px, |ΔY| <= 1px)
    # Part A: /patterns Auth card (Password <-> Passkey & 2FA)
    page.set_viewport_size({"width": 1440, "height": 900})
    page.goto(f"{base_url}/patterns", wait_until="networkidle")
    set_language(page, "en")
    set_theme(page, "dark")
    page.wait_for_timeout(100)

    def _measure_patterns_auth() -> dict[str, float]:
        return page.evaluate(
            """() => {
              const card = document.querySelector('[data-ol-auth-card="true"]');
              const submit = document.querySelector('[data-ol-auth-submit="true"]');
              const footer = document.querySelector('footer');
              const sy = window.scrollY;
              return {
                cardH: card ? card.getBoundingClientRect().height : -1,
                submitY: submit ? submit.getBoundingClientRect().top + sy : -1,
                footerY: footer ? footer.getBoundingClientRect().top + sy : -1,
              };
            }"""
        )

    auth_m1 = _measure_patterns_auth()
    passkey_radio = page.get_by_role("radio", name=re.compile(r"Passkey", re.I)).first
    password_radio = page.get_by_role("radio", name=re.compile(r"^Password$", re.I)).first
    auth_toggled = False
    auth_m2 = dict(auth_m1)
    auth_m3 = dict(auth_m1)
    if passkey_radio.count() > 0 and password_radio.count() > 0:
        passkey_radio.click()
        page.wait_for_timeout(120)
        auth_m2 = _measure_patterns_auth()
        password_radio.click()
        page.wait_for_timeout(120)
        auth_m3 = _measure_patterns_auth()
        auth_toggled = True
    auth_dh = max(abs(auth_m2["cardH"] - auth_m1["cardH"]), abs(auth_m3["cardH"] - auth_m1["cardH"]))
    auth_dy = max(abs(auth_m2["submitY"] - auth_m1["submitY"]), abs(auth_m3["submitY"] - auth_m1["submitY"]))
    auth_footer_dy = max(abs(auth_m2["footerY"] - auth_m1["footerY"]), abs(auth_m3["footerY"] - auth_m1["footerY"]))
    auth_stable_ok = (
        auth_toggled
        and auth_m1["cardH"] > 0
        and auth_m1["submitY"] > 0
        and auth_dh <= 1.0
        and auth_dy <= 1.0
        and auth_footer_dy <= 1.0
    )

    # Part B: /registry Split Studio (Preview <-> Install <-> Source <-> Spec AND 5-item switches)
    page.goto(f"{base_url}/registry", wait_until="networkidle")
    set_language(page, "en")
    set_theme(page, "dark")
    page.wait_for_timeout(180)

    def _measure_registry_anchor() -> dict[str, float]:
        return page.evaluate(
            """() => {
              const footer = document.querySelector('footer');
              const chamber = document.querySelector('[data-ol-studio-chamber="true"]');
              const sy = window.scrollY;
              return {
                footerY: footer ? footer.getBoundingClientRect().top + sy : -1,
                chamberH: chamber ? chamber.getBoundingClientRect().height : -1,
              };
            }"""
        )

    reg_base = _measure_registry_anchor()
    reg_tab_ys: list[float] = [reg_base["footerY"]]
    studio_scope = page.locator('[data-ol-studio-main="true"]')
    tab_scope = studio_scope if studio_scope.count() > 0 else page
    reg_tabs_clicked = 0
    for tab_pat in (r"^Install$", r"^Source$", r"^Spec$", r"^Preview$"):
        t_el = tab_scope.get_by_role("tab", name=re.compile(tab_pat, re.I)).first
        if t_el.count() > 0:
            t_el.click()
            page.wait_for_timeout(120)
            reg_tab_ys.append(_measure_registry_anchor()["footerY"])
            reg_tabs_clicked += 1
    reg_tab_dy = max((abs(y - reg_tab_ys[0]) for y in reg_tab_ys), default=999.0)

    reg_item_ys: list[float] = []
    reg_item_hs: list[float] = []
    reg_items_clicked = 0
    v5_studio_slugs = (
        "thinking-orb",
        "slider",
        "spring-curve",
        "border-beam",
        "liquid-gooey",
        "metal-ring",
        "button",
    )
    for slug in v5_studio_slugs:
        item_btn = (
            page.locator("aside button")
            .filter(has=page.get_by_text(slug, exact=True))
            .first
        )
        if item_btn.count() == 0:
            item_btn = (
                page.locator("button")
                .filter(has=page.get_by_text(slug, exact=True))
                .first
            )
        if item_btn.count() > 0:
            item_btn.scroll_into_view_if_needed()
            item_btn.click()
            page.wait_for_timeout(160)
            m = _measure_registry_anchor()
            reg_item_ys.append(m["footerY"])
            if m["chamberH"] > 0:
                reg_item_hs.append(m["chamberH"])
            reg_items_clicked += 1
    reg_item_dy = (
        max((abs(y - reg_item_ys[0]) for y in reg_item_ys), default=999.0)
        if len(reg_item_ys) >= len(v5_studio_slugs)
        else 999.0
    )
    reg_chamber_dh = (
        max((abs(h - reg_item_hs[0]) for h in reg_item_hs), default=0.0)
        if len(reg_item_hs) >= 2
        else 999.0
    )
    reg_stable_ok = (
        reg_base["footerY"] > 0
        and reg_tabs_clicked == 4
        and reg_tab_dy <= 1.0
        and reg_items_clicked == len(v5_studio_slugs)
        and reg_item_dy <= 1.0
        and reg_chamber_dh <= 1.0
    )
    checks.append(
        make_check(
            "T1-F7-08",
            "F7",
            "tier1",
            auth_stable_ok and reg_stable_ok and monitor.is_runtime_clean(),
            f"Vertical stability: /patterns Auth(toggled={auth_toggled} dH={auth_dh:.2f} dSubmitY={auth_dy:.2f} dFooterY={auth_footer_dy:.2f}) /registry(tabs={reg_tabs_clicked}/4 dTabFooterY={reg_tab_dy:.2f} items={reg_items_clicked}/{len(v5_studio_slugs)} dItemFooterY={reg_item_dy:.2f} dChamberH={reg_chamber_dh:.2f}) {monitor.runtime_summary()}",
        )
    )

    # T1-F7-09: v5 Pure-Carbon Canvas (Dark #121212 / Light #f6f6f6), Borderless Header,
    # Pure-Object Hero Tiles, Floating Dock Non-Overlap, & Live ScrubSlider / SpringCurve Playgrounds
    page.set_viewport_size({"width": 1440, "height": 900})
    page.goto(f"{base_url}/", wait_until="networkidle")
    set_language(page, "en")
    set_theme(page, "dark")
    page.wait_for_timeout(120)
    page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(80)
    v5_dark_probe = page.evaluate(
        """() => {
          const bodyBg = getComputedStyle(document.body).backgroundColor;
          const header = document.querySelector('header');
          const headerBorderBottom = header ? getComputedStyle(header).borderBottomWidth : 'missing';
          const tiles = [...document.querySelectorAll('[data-ol-hero-tile]')];
          const hiddenPills = tiles.every((t) => {
            const pill = t.querySelector('.ol-hero-tile-pill');
            return pill ? parseFloat(getComputedStyle(pill).opacity || '1') === 0 : true;
          });
          const dock = document.querySelector('section[data-ol-floating-dock="true"]');
          const soundBtn = document.querySelector('[data-ol-dock-sound="true"]');
          const dockRect = dock ? dock.getBoundingClientRect() : null;
          const footerContent = document.querySelector('footer > div');
          const footerRect = footerContent ? footerContent.getBoundingClientRect() : null;
          const footerLinks = [...document.querySelectorAll('footer a, footer button')];
          const overlapsFooter = Boolean(
            dockRect && dockRect.width > 0 && (
              (footerRect && footerRect.bottom > dockRect.top + 0.5) ||
              footerLinks.some((el) => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.bottom > dockRect.top + 0.5;
              })
            )
          );
          return {
            bodyBg,
            headerBorderBottom,
            tileCount: tiles.length,
            hiddenPills,
            dockVisible: Boolean(dockRect && dockRect.width > 0 && dockRect.height > 0),
            soundPressedDefault: soundBtn ? soundBtn.getAttribute('aria-pressed') : null,
            overlapsFooter,
            footerClearancePx: dockRect && footerRect ? Number((dockRect.top - footerRect.bottom).toFixed(1)) : -999,
          };
        }"""
    )
    set_theme(page, "light")
    page.wait_for_timeout(120)
    v5_light_bg = page.evaluate("() => getComputedStyle(document.body).backgroundColor")
    set_theme(page, "dark")

    # Verify live v5 slider & spring-curve playgrounds on /registry under Strict CSP
    page.goto(f"{base_url}/registry", wait_until="networkidle")
    page.wait_for_timeout(140)
    v5_slider_btn = (
        page.locator("aside button").filter(has=page.get_by_text("slider", exact=True)).first
    )
    v5_slider_ok = False
    if v5_slider_btn.count() > 0:
        v5_slider_btn.scroll_into_view_if_needed()
        v5_slider_btn.click()
        page.wait_for_timeout(140)
        v5_slider_ok = page.evaluate(
            """() => {
              const bar = document.querySelector('[data-ol-studio-main="true"] .ol-scrub-slider-bar[role="slider"]');
              const fill = bar ? bar.querySelector('.ol-scrub-slider-fill') : null;
              return Boolean(bar && fill);
            }"""
        )
    v5_spring_btn = (
        page.locator("aside button").filter(has=page.get_by_text("spring-curve", exact=True)).first
    )
    v5_spring_ok = False
    if v5_spring_btn.count() > 0:
        v5_spring_btn.scroll_into_view_if_needed()
        v5_spring_btn.click()
        page.wait_for_timeout(140)
        v5_spring_ok = page.evaluate(
            """() => {
              const p = document.querySelector('[data-ol-studio-main="true"] .ol-spring-curve-path');
              const d = p ? (p.getAttribute('d') || '') : '';
              return d.startsWith('M ') && !d.includes('NaN');
            }"""
        )

    v5_gate_ok = (
        v5_dark_probe.get("bodyBg") == "rgb(18, 18, 18)"
        and v5_light_bg == "rgb(246, 246, 246)"
        and v5_dark_probe.get("headerBorderBottom") == "0px"
        and v5_dark_probe.get("tileCount") == 5
        and v5_dark_probe.get("hiddenPills") is True
        and v5_dark_probe.get("dockVisible") is True
        and v5_dark_probe.get("soundPressedDefault") == "false"
        and v5_dark_probe.get("overlapsFooter") is False
        and v5_slider_ok
        and v5_spring_ok
        and monitor.is_runtime_clean()
    )
    checks.append(
        make_check(
            "T1-F7-09",
            "F7",
            "tier1",
            v5_gate_ok,
            f"v5 pure-carbon & dock gate: dark={v5_dark_probe} lightBg={v5_light_bg} slider={v5_slider_ok} springCurve={v5_spring_ok} {monitor.runtime_summary()}",
        )
    )

    return {
        "ok": all(c["passed"] for c in checks) and monitor.is_runtime_clean(),
        "suite": "tier1_showcase",
        "checks": checks,
        "cspViolations": monitor.all_csp_violations(),
        "consoleErrors": monitor.console_errors,
        "pageErrors": monitor.page_errors,
        "failedRequests": monitor.failed_requests,
        "httpErrors": monitor.http_errors,
        "externalRequests": monitor.external_requests,
    }


def run_tier2_boundaries(
    page: Page, monitor: PageMonitor, payload: dict[str, Any]
) -> dict[str, Any]:
    base_url = payload["baseUrl"].rstrip("/")
    accents = payload.get("accents", ["cobalt", "iris", "amethyst", "cerulean", "solar", "crimson"])
    default_accent = payload.get("defaultAccent", "cobalt")
    routes = payload.get("routes", ["/", "/methodology", "/workbench", "/patterns", "/registry"])
    ls_keys = payload.get(
        "localStorageKeys",
        {
            "theme": "ol.showcase.theme",
            "accent": "ol.showcase.accent",
            "density": "ol.showcase.density",
            "lang": "ol.showcase.lang",
        },
    )
    expected_combos = payload.get("expectedByCombo") or {}
    checks: list[dict[str, Any]] = []
    monitor.reset_events()
    page.set_viewport_size({"width": 1440, "height": 900})

    # T2-F2-05: Concentric clamp d >= R_outer -> 0px (CSS .ol-concentric-parent/child & /methodology playground)
    page.goto(f"{base_url}/methodology", wait_until="networkidle")
    css_concentric = page.evaluate(
        """() => {
          const parent = document.createElement('div');
          parent.className = 'ol-concentric-parent';
          parent.setAttribute('data-ol-radius', 'lg');
          parent.setAttribute('data-ol-inset', '4');
          const child = document.createElement('div');
          child.className = 'ol-concentric-child';
          parent.appendChild(child);
          document.body.appendChild(parent);
          const pCs = getComputedStyle(parent);
          const cCs = getComputedStyle(child);
          const out = {
            parentRadius: pCs.borderTopLeftRadius,
            childRadius: cCs.borderTopLeftRadius,
          };
          parent.remove();
          return out;
        }"""
    )
    # Drive sliders on /methodology: verify non-zero concentricity AND clamping to 0px when inset >= outer
    playground_clamp_ok = False
    slider_detail = ""
    sliders = _resolve_methodology_sliders(page)
    slider_cnt = sliders.count()
    if slider_cnt >= 2:

        def _probe_concentric_dom() -> dict[str, Any]:
            return page.evaluate(
                """() => {
                  const text = document.body ? document.body.innerText : '';
                  const negFound = /-\\d+(\\.\\d+)?px/.test(text);
                  const rawScoped = [
                    ...document.querySelectorAll('#concentric .ol-concentric-parent[data-ol-radius-px]'),
                    ...document.querySelectorAll('#concentric .ol-concentric-parent'),
                    ...document.querySelectorAll('main .ol-concentric-parent[data-ol-radius-px]'),
                    ...document.querySelectorAll('main .ol-concentric-parent'),
                  ];
                  const seen = new Set();
                  const scoped = [];
                  for (const el of rawScoped) {
                    if (!seen.has(el)) {
                      seen.add(el);
                      scoped.push(el);
                    }
                  }
                  const parents = scoped.length > 0
                    ? scoped
                    : [...document.querySelectorAll('.ol-concentric-parent')].filter(
                        (el) => !el.closest('header, nav') && !el.classList.contains('ol-well-segmented')
                      );
                  const pair = parents
                    .map((p) => ({ p, c: p.querySelector('.ol-concentric-child') }))
                    .find((x) => x.c !== null);
                  const insetAttr = pair ? pair.p.getAttribute('data-ol-inset-px') : null;
                  const padTop = pair ? parseFloat(getComputedStyle(pair.p).paddingTop || '0') : 0;
                  return {
                    negFound,
                    domOuter: pair ? getComputedStyle(pair.p).borderTopLeftRadius : null,
                    domInner: pair ? getComputedStyle(pair.c).borderTopLeftRadius : null,
                    insetAttr: insetAttr !== null ? parseFloat(insetAttr) : null,
                    padTop: Number.isFinite(padTop) ? padTop : 0,
                  };
                }"""
            )

        def _parse_px(val: str | None) -> float:
            if val and val.endswith("px"):
                try:
                    return float(val[:-2])
                except ValueError:
                    return 0.0
            return 0.0

        try:
            # Phase 1: non-zero concentricity (outer -> max, inset -> min)
            _drive_slider(page, 0, "max", sliders)
            r1_min = _drive_slider(page, 1, "min", sliders)
            page.wait_for_timeout(80)
            nz_probe = _probe_concentric_dom()
            nz_outer = _parse_px(nz_probe["domOuter"])
            nz_inner = _parse_px(nz_probe["domInner"])
            if nz_probe["insetAttr"] is not None:
                nz_inset = float(nz_probe["insetAttr"])
            elif nz_probe["padTop"] > 0:
                nz_inset = float(nz_probe["padTop"])
            elif r1_min.get("value") is not None:
                nz_inset = float(r1_min["value"])
            else:
                nz_inset = 0.0
            expected_nz_inner = max(0.0, nz_outer - nz_inset)
            nonzero_ok = (
                not nz_probe["negFound"]
                and nz_outer > 0
                and abs(nz_inner - expected_nz_inner) <= 0.5
            )

            # Phase 2: boundary clamp to 0px when outer <= inset (outer -> min, inset -> max)
            _drive_slider(page, 0, "min", sliders)
            r1_max = _drive_slider(page, 1, "max", sliders)
            page.wait_for_timeout(80)
            cl_probe = _probe_concentric_dom()
            cl_outer = _parse_px(cl_probe["domOuter"])
            cl_inner = _parse_px(cl_probe["domInner"])
            if cl_probe["insetAttr"] is not None:
                cl_inset = float(cl_probe["insetAttr"])
            elif cl_probe["padTop"] > 0:
                cl_inset = float(cl_probe["padTop"])
            elif r1_max.get("value") is not None:
                cl_inset = float(r1_max["value"])
            else:
                cl_inset = cl_outer
            clamp_ok = (
                not cl_probe["negFound"]
                and cl_outer >= 0
                and cl_outer <= cl_inset
                and cl_inner == 0.0
                and cl_probe["domInner"] == "0px"
            )
            playground_clamp_ok = nonzero_ok and clamp_ok
            slider_detail = (
                f"nonzero=({nz_probe}, inset={nz_inset}, ok={nonzero_ok}) "
                f"clamp=({cl_probe}, inset={cl_inset}, ok={clamp_ok})"
            )
        except Exception as exc:
            playground_clamp_ok = False
            slider_detail = f"{type(exc).__name__}: {exc}"
    else:
        slider_detail = f"expected >=2 sliders, found {slider_cnt}"
    checks.append(
        make_check(
            "T2-F2-05",
            "F2",
            "tier2",
            css_concentric["parentRadius"] == "12px"
            and css_concentric["childRadius"] == "0px"
            and playground_clamp_ok,
            f"CSS concentric clamp d>=R_outer: {css_concentric}, playground={slider_detail}",
        )
    )

    # T2-F6-06: Zero corner-shape: squircle crescent mismatch on surface/glass containers
    page.goto(f"{base_url}/", wait_until="networkidle")
    squircle_audit = page.evaluate(
        """() => {
          const els = [...document.querySelectorAll('.ol-bezel-card, .ol-surface-card, .ol-surface-elevated, .ol-glass-regular, .ol-glass-thick')]
            .filter((el) => {
              const rect = el.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0;
            });
          const bad = [];
          let checkedCount = 0;
          for (const el of els.slice(0, 20)) {
            const st = getComputedStyle(el);
            checkedCount += 1;
            const cs = st.getPropertyValue('corner-shape').trim() || st.cornerShape || 'round';
            if (cs && cs !== 'round' && cs !== 'none') {
              bad.push({ cls: el.className.toString().slice(0, 40), cornerShape: cs });
            }
            const beforeCs = getComputedStyle(el, '::before');
            if (beforeCs && beforeCs.content && beforeCs.content !== 'none' && beforeCs.content !== 'normal') {
              if (beforeCs.borderTopLeftRadius && beforeCs.borderTopLeftRadius !== st.borderTopLeftRadius) {
                bad.push({
                  cls: el.className.toString().slice(0, 40),
                  hostR: st.borderTopLeftRadius,
                  beforeR: beforeCs.borderTopLeftRadius,
                });
              }
            }
          }
          return { checked: checkedCount, bad: bad.slice(0, 5) };
        }"""
    )
    checks.append(
        make_check(
            "T2-F6-06",
            "F6",
            "tier2",
            squircle_audit["checked"] > 0 and len(squircle_audit["bad"]) == 0,
            f"Zero corner-shape: squircle crescent mismatch checked={squircle_audit['checked']} bad={squircle_audit['bad']}",
        )
    )

    # T2-F4-05: Zero unresolved var(--ol-elevation-*) or broken shadow tokens
    shadow_audit = page.evaluate(
        """() => {
          const cs = getComputedStyle(document.documentElement);
          const elevSm = cs.getPropertyValue('--ol-elevation-sm').trim();
          const shadowGlass = cs.getPropertyValue('--ol-shadow-glass').trim();
          const cards = [...document.querySelectorAll('.ol-bezel-card, .ol-inspector-panel, .ol-floating-surface, .ol-dock-floating, .ol-surface-card, .ol-surface-elevated, .ol-glass-regular, .ol-glass-thick, main section, main article')];
          const activeShadows = cards.filter((el) => getComputedStyle(el).boxShadow !== 'none').length;
          return { elevSm, shadowGlass, cardCount: cards.length, activeShadows };
        }"""
    )
    checks.append(
        make_check(
            "T2-F4-05",
            "F4",
            "tier2",
            bool(shadow_audit["shadowGlass"])
            and "var(" not in shadow_audit["shadowGlass"]
            and shadow_audit["activeShadows"] > 0,
            f"Shadow/elevation audit={shadow_audit}",
        )
    )

    # T2-F3-06: Automated WCAG AA contrast sweep across all 6 accents in Light and Dark
    page.goto(f"{base_url}/", wait_until="networkidle")
    contrast_failures = []
    for mode in ("light", "dark"):
        set_theme(page, mode)
        for acc in accents:
            set_accent(page, acc)
            page.wait_for_timeout(40)
            wait_for_finite_transitions(page, timeout_ms=300)
            v = read_vars(
                page,
                [
                    "--ol-color-bg",
                    "--ol-color-fg",
                    "--ol-color-accent-solid",
                    "--ol-color-accent-on-solid",
                ],
            )
            c_btn_tok = contrast_ratio(
                v["--ol-color-accent-on-solid"],
                v["--ol-color-accent-solid"],
                v["--ol-color-bg"],
            )
            c_body = contrast_ratio(v["--ol-color-fg"], v["--ol-color-bg"])
            btn_check = check_solid_button_contrast(page)
            if c_btn_tok is None or c_btn_tok < 4.5:
                contrast_failures.append(f"{mode}/{acc} tokenBtn={c_btn_tok}")
            if c_body is None or c_body < 4.5:
                contrast_failures.append(f"{mode}/{acc} body={c_body}")
            if not btn_check["ok"]:
                contrast_failures.append(f"{mode}/{acc} domBtns={btn_check['failures']}")
    checks.append(
        make_check(
            "T2-F3-06",
            "F3",
            "tier2",
            len(contrast_failures) == 0,
            f"Automated WCAG AA sweep across all {len(accents)} accents × Light/Dark passed"
            if len(contrast_failures) == 0
            else f"Contrast failures: {contrast_failures[:6]}",
        )
    )

    # T2-F5-03: prefers-reduced-transparency: reduce in Light & Dark
    page.goto(f"{base_url}/methodology", wait_until="networkidle")
    rt_results = {}
    set_reduced_transparency(page, True, monitor.cdp_cache)
    for mode in ("light", "dark"):
        set_theme(page, mode)
        page.wait_for_timeout(60)
        rt_results[mode] = _probe_glass_elements(page)
    set_reduced_transparency(page, None, monitor.cdp_cache)
    rt_ok = all(
        res["count"] > 0 and res["allOpaque"] for res in rt_results.values()
    )
    checks.append(
        make_check(
            "T2-F5-03",
            "F5",
            "tier2",
            rt_ok,
            f"prefers-reduced-transparency Light/Dark opaque collapse={rt_results}",
        )
    )

    # T2-F5-04: prefers-reduced-motion: reduce collapses transitionDuration / animationDuration
    # + Lead 3 (SlidingGlassTabs data-stretching) + T5-NEW-02 (KineticSlider track/grip/readout transforms)
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_timeout(60)
    motion_probe = page.evaluate(
        """() => {
          const matched = matchMedia('(prefers-reduced-motion: reduce)').matches;
          const els = [...document.querySelectorAll('button, a, .ol-glass-regular, [class*="transition"]')].slice(0, 20);
          const bad = [];
          const parseMs = (val) => {
            if (!val) return 0;
            return Math.max(...val.split(',').map((part) => {
              const s = part.trim();
              if (s.endsWith('ms')) return parseFloat(s) || 0;
              if (s.endsWith('s')) return (parseFloat(s) || 0) * 1000;
              return 0;
            }));
          };
          for (const el of els) {
            const cs = getComputedStyle(el);
            const td = parseMs(cs.transitionDuration);
            const ad = parseMs(cs.animationDuration);
            if (td > 0.05 || ad > 0.05) {
              bad.push({ tag: el.tagName, td, ad });
            }
          }
          return { matched, checked: els.length, bad: bad.slice(0, 5) };
        }"""
    )
    rm_tab_loc = page.locator('[role="radiogroup"] [role="radio"][aria-checked="false"]').first
    if rm_tab_loc.count() == 0:
        rm_tab_loc = page.locator('[role="tablist"] [role="tab"][aria-selected="false"]').first
    rm_tab_ok = False
    rm_tab_detail: dict[str, Any] = {}
    if rm_tab_loc.count() > 0:
        rm_tab_loc.scroll_into_view_if_needed()
        rm_tab_loc.click()
        rm_tab_detail = rm_tab_loc.evaluate(
            """(el) => {
              const group = el.closest('[role="radiogroup"], [role="tablist"]');
              const pill = group?.querySelector('.ol-segmented-thumb, .ol-sliding-tabs-pill, .ol-tab-indicator');
              if (!pill) return null;
              const cs = getComputedStyle(pill);
              const td = Math.max(...(cs.transitionDuration || '0ms').split(',').map((s) => {
                const t = s.trim();
                if (t.endsWith('ms')) return parseFloat(t) || 0;
                if (t.endsWith('s')) return (parseFloat(t) || 0) * 1000;
                return 0;
              }));
              return {
                stretching: pill.getAttribute('data-stretching'),
                transitionDurationMs: td,
                transform: cs.transform,
              };
            }"""
        ) or {}
        rm_tab_ok = (
            rm_tab_detail.get("transitionDurationMs", 999) <= 0.05
            and rm_tab_detail.get("stretching") != "true"
        )

    rm_slider_loc = page.locator('[role="slider"].ol-kinetic-track').first
    rm_slider_ok = False
    rm_slider_detail: dict[str, Any] = {}
    if rm_slider_loc.count() > 0:
        rm_slider_loc.scroll_into_view_if_needed()
        page.wait_for_timeout(40)
        sbox = rm_slider_loc.bounding_box()
        if sbox:
            page.mouse.move(sbox["x"] + sbox["width"] * 0.5, sbox["y"] + sbox["height"] / 2)
            page.mouse.down()
            page.mouse.move(sbox["x"] + sbox["width"] + 40, sbox["y"] + sbox["height"] / 2, steps=3)
            page.wait_for_timeout(30)
            rm_slider_detail = rm_slider_loc.evaluate(
                """(track) => {
                  const grip = track.querySelector('.ol-kinetic-grip');
                  const readout = track.parentElement?.querySelector('.ol-kinetic-readout');
                  return {
                    trackTransform: getComputedStyle(track).transform,
                    gripTransform: grip ? getComputedStyle(grip).transform : 'missing',
                    readoutTransform: readout ? getComputedStyle(readout).transform : 'missing',
                    readoutDragging: readout ? readout.getAttribute('data-dragging') : null,
                  };
                }"""
            )
            page.mouse.up()
            rm_slider_ok = (
                rm_slider_detail.get("trackTransform") == "none"
                and rm_slider_detail.get("gripTransform") == "none"
                and rm_slider_detail.get("readoutTransform") == "none"
            )

    # T5-R2-01: Under reduced_motion="reduce" on scoped /registry optical-dust-canvas preview, accent switch redraws .ol-dust-canvas
    page.goto(f"{base_url}/registry", wait_until="networkidle")
    page.wait_for_timeout(120)
    rm_dust_btn = (
        page.locator("button")
        .filter(has=page.get_by_text("optical-dust-canvas", exact=True))
        .first
    )
    if rm_dust_btn.count() > 0:
        rm_dust_btn.click()
        page.wait_for_timeout(180)
    set_theme(page, "dark")
    set_accent(page, "cobalt")
    page.wait_for_timeout(120)
    page.evaluate(
        """() => {
          window.__e2eDustDraws = 0;
          if (!window.__e2eDustHooked) {
            window.__e2eDustHooked = true;
            const origDrawImage = CanvasRenderingContext2D.prototype.drawImage;
            CanvasRenderingContext2D.prototype.drawImage = function (...args) {
              const dustCanvas = document.querySelector('.ol-dust-canvas canvas');
              if (dustCanvas && this.canvas === dustCanvas) {
                window.__e2eDustDraws += 1;
              }
              return origDrawImage.apply(this, args);
            };
          }
        }"""
    )
    rm_dust_dark1 = page.evaluate(
        """() => {
          const c = document.querySelector('.ol-dust-canvas canvas');
          window.__e2eDustDraws = 0;
          return c ? c.toDataURL() : '';
        }"""
    )
    set_accent(page, "crimson")
    page.wait_for_timeout(140)
    rm_dust_light = page.evaluate(
        """() => {
          const c = document.querySelector('.ol-dust-canvas canvas');
          const draws = window.__e2eDustDraws || 0;
          window.__e2eDustDraws = 0;
          return { draws, dataUrl: c ? c.toDataURL() : '' };
        }"""
    )
    set_accent(page, "cobalt")
    page.wait_for_timeout(140)
    rm_dust_dark2 = page.evaluate(
        """() => {
          const c = document.querySelector('.ol-dust-canvas canvas');
          const draws = window.__e2eDustDraws || 0;
          window.__e2eDustDraws = 0;
          return { draws, dataUrl: c ? c.toDataURL() : '' };
        }"""
    )
    rm_dust_ok = (
        len(rm_dust_dark1) > 100
        and rm_dust_light["draws"] > 0
        and len(rm_dust_light["dataUrl"]) > 100
        and rm_dust_light["dataUrl"] != rm_dust_dark1
        and rm_dust_dark2["draws"] > 0
        and len(rm_dust_dark2["dataUrl"]) > 100
        and rm_dust_dark2["dataUrl"] != rm_dust_light["dataUrl"]
    )

    page.emulate_media(reduced_motion="no-preference")
    checks.append(
        make_check(
            "T2-F5-04",
            "F5",
            "tier2",
            motion_probe["matched"]
            and motion_probe["checked"] > 0
            and len(motion_probe["bad"]) == 0
            and rm_tab_ok
            and rm_slider_ok
            and rm_dust_ok,
            f"prefers-reduced-motion probe={motion_probe} tabs={rm_tab_detail} slider={rm_slider_detail} dustDraws=({rm_dust_light['draws']},{rm_dust_dark2['draws']}) dustChanged={rm_dust_ok}",
        )
    )

    # T2-F5-05: prefers-contrast: more + system color-scheme emulation + 2px border coverage (Lead 2)
    hc_border_probe: dict[str, Any] = {}
    try:
        set_theme(page, "system")
        page.emulate_media(contrast="more", color_scheme="dark")
        page.wait_for_timeout(60)
        hc_dark_bg = normalize_hex(read_vars(page, ["--ol-color-bg"])["--ol-color-bg"])
        page.emulate_media(contrast="more", color_scheme="light")
        page.wait_for_timeout(60)
        hc_light_bg = normalize_hex(read_vars(page, ["--ol-color-bg"])["--ol-color-bg"])
        page.goto(f"{base_url}/", wait_until="networkidle")
        page.wait_for_timeout(60)
        hc_border_probe = page.evaluate(
            """() => {
              const selectors = [
                '.ol-well-segmented',
                '.ol-gallery-card',
                '.ol-chamber',
                '.ol-eyebrow-pill',
                '.ol-header-pill',
              ];
              const results = {};
              const bad = [];
              for (const sel of selectors) {
                const vis = [...document.querySelectorAll(sel)].filter((el) => {
                  const r = el.getBoundingClientRect();
                  const cs = getComputedStyle(el);
                  return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
                });
                const widths = vis.map((el) => getComputedStyle(el).borderTopWidth);
                results[sel] = { count: vis.length, widths: [...new Set(widths)] };
                if (vis.length === 0 || widths.some((w) => w !== '2px')) {
                  bad.push({ sel, count: vis.length, widths: [...new Set(widths)] });
                }
              }
              return { results, bad };
            }"""
        )
        page.goto(f"{base_url}/workbench", wait_until="networkidle")
        page.wait_for_timeout(60)
        wb_hc_probe = page.evaluate(
            """() => {
              const vis = [...document.querySelectorAll('.ol-surface-card')].filter((el) => {
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
              });
              const widths = vis.map((el) => getComputedStyle(el).borderTopWidth);
              return { count: vis.length, widths: [...new Set(widths)] };
            }"""
        )
        hc_border_probe["results"][".ol-surface-card"] = wb_hc_probe
        if wb_hc_probe["count"] == 0 or any(w != "2px" for w in wb_hc_probe["widths"]):
            hc_border_probe["bad"].append({"sel": ".ol-surface-card", **wb_hc_probe})
    finally:
        page.emulate_media(contrast="no-preference", color_scheme="light")
    exp_dark_bg = normalize_hex(
        expected_combos.get(f"dark:{default_accent}", {}).get("--ol-color-bg", "")
    )
    exp_light_bg = normalize_hex(
        expected_combos.get(f"light:{default_accent}", {}).get("--ol-color-bg", "")
    )
    checks.append(
        make_check(
            "T2-F5-05",
            "F5",
            "tier2",
            hc_dark_bg != hc_light_bg
            and (exp_dark_bg is None or hc_dark_bg == exp_dark_bg)
            and (exp_light_bg is None or hc_light_bg == exp_light_bg)
            and len(hc_border_probe.get("bad", ["missing"])) == 0
            and len(monitor.page_errors) == 0,
            f"prefers-contrast:more system darkBg={hc_dark_bg} lightBg={hc_light_bg} borders={hc_border_probe}",
        )
    )

    # T5-09: Showcase segmented controls (.ol-seg-active) AND SlidingGlassTabs ([role="tablist"] [role="tab"][aria-selected="true"])
    # AND /methodology MagneticDock .ol-dock-icon forced-colors contrast (Lead 1 + T5-NEW-01)
    fc_failures: list[str] = []
    fc_samples: list[dict[str, Any]] = []
    dock_fc_samples: list[dict[str, Any]] = []
    try:
        for rt in ("/", "/workbench"):
            page.goto(f"{base_url}{rt}", wait_until="networkidle")
            for theme_mode, scheme in (("light", "light"), ("dark", "dark"), ("system", "dark")):
                theme_ok = set_theme(page, theme_mode)
                page.wait_for_timeout(200)
                page.emulate_media(forced_colors="active", color_scheme=scheme)
                wait_for_finite_transitions(page, timeout_ms=300)
                page.wait_for_timeout(120)
                page.evaluate("() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }")
                probe = page.evaluate(
                    """() => {
                      const matched = matchMedia('(forced-colors: active)').matches;
                      const vis = (el) => {
                        const r = el.getBoundingClientRect();
                        return r.width > 0 && r.height > 0;
                      };
                      const parseRgb = (val) => {
                        const m = /^rgba?\\(\\s*([\\d.]+)\\s*,\\s*([\\d.]+)\\s*,\\s*([\\d.]+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)$/i.exec(val || '');
                        if (!m) return null;
                        return {
                          r: Number(m[1]),
                          g: Number(m[2]),
                          b: Number(m[3]),
                          a: m[4] === undefined ? 1 : Number(m[4]),
                        };
                      };
                      const checkGroup = (kind, pressed, unpressed) => {
                        const unpressedBgs = new Set(unpressed.map((el) => getComputedStyle(el).backgroundColor));
                        const unpressedColors = new Set(unpressed.map((el) => getComputedStyle(el).color));
                        const bad = [];
                        const samples = [];
                        for (const el of pressed) {
                          const cs = getComputedStyle(el);
                          const bg = cs.backgroundColor;
                          const color = cs.color;
                          const outline = cs.outlineStyle;
                          const outlineOffset = cs.outlineOffset;
                          const rgb = parseRgb(bg);
                          const nonGrayscaleHighlight =
                            rgb !== null &&
                            rgb.a > 0 &&
                            !(rgb.r === rgb.g && rgb.g === rgb.b);
                          const invertedHighlightText =
                            unpressedColors.size > 0 && !unpressedColors.has(color);
                          samples.push({ kind, bg, color, outline, outlineOffset });
                          if (
                            !nonGrayscaleHighlight ||
                            unpressedBgs.has(bg) ||
                            !invertedHighlightText ||
                            outline !== 'solid' ||
                            outlineOffset !== '-2px'
                          ) {
                            bad.push({
                              kind,
                              text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 24),
                              bg,
                              color,
                              outline,
                              outlineOffset,
                              nonGrayscaleHighlight,
                              invertedHighlightText,
                              unpressedBgs: [...unpressedBgs],
                              unpressedColors: [...unpressedColors],
                            });
                          }
                        }
                        return {
                          pressedCount: pressed.length,
                          unpressedCount: unpressed.length,
                          bad,
                          sample: samples[0] || null,
                        };
                      };

                      const segPressed = [...document.querySelectorAll('[role="radiogroup"] [role="radio"][aria-checked="true"]')].filter(vis);
                      const segUnpressed = [...document.querySelectorAll('[role="radiogroup"] [role="radio"][aria-checked="false"]')].filter(vis);
                      const tabPressed = [...document.querySelectorAll('[role="tablist"] [role="tab"][aria-selected="true"]')].filter(vis);
                      const tabUnpressed = [...document.querySelectorAll('[role="tablist"] [role="tab"][aria-selected="false"]')].filter(vis);

                      const segRes = checkGroup('seg', segPressed, segUnpressed);
                      const tabRes = checkGroup('tab', tabPressed, tabUnpressed);
                      return {
                        matched,
                        seg: segRes,
                        tab: tabRes,
                      };
                    }"""
                )
                seg_res = probe["seg"]
                tab_res = probe["tab"]
                require_tabs = rt == "/"
                if (
                    not theme_ok
                    or not probe["matched"]
                    or seg_res["pressedCount"] == 0
                    or seg_res["unpressedCount"] == 0
                    or seg_res["bad"]
                    or (require_tabs and (tab_res["pressedCount"] == 0 or tab_res["unpressedCount"] == 0))
                    or tab_res["bad"]
                ):
                    fc_failures.append(f"{rt}({theme_mode}/{scheme}): theme_ok={theme_ok} {probe}")
                else:
                    fc_samples.append({
                        "route": rt,
                        "mode": f"{theme_mode}/{scheme}",
                        "seg": seg_res.get("sample"),
                        "tab": tab_res.get("sample"),
                    })

        # T5-NEW-01: /methodology MagneticDock .ol-dock-icon + svg contrast in Light & Dark forced-colors
        page.goto(f"{base_url}/methodology", wait_until="networkidle")
        for theme_mode, scheme in (("light", "light"), ("dark", "dark")):
            theme_ok = set_theme(page, theme_mode)
            page.wait_for_timeout(120)
            page.emulate_media(forced_colors="active", color_scheme=scheme)
            wait_for_finite_transitions(page, timeout_ms=200)
            page.wait_for_timeout(120)
            dock_probe = page.evaluate(
                """() => {
                  const icons = [...document.querySelectorAll('[role="toolbar"] .ol-dock-icon')].filter((el) => {
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0;
                  });
                  const items = icons.map((icon) => {
                    const btn = icon.closest('button');
                    const svg = icon.querySelector('svg');
                    const ics = getComputedStyle(icon);
                    const scs = svg ? getComputedStyle(svg) : null;
                    return {
                      active: btn?.getAttribute('aria-current') === 'true',
                      iconBg: ics.backgroundColor,
                      iconColor: ics.color,
                      svgColor: scs ? scs.color : '',
                    };
                  });
                  const active = items.filter((i) => i.active);
                  const inactive = items.filter((i) => !i.active);
                  const bad = items.filter((i) => !i.svgColor || i.svgColor === i.iconBg);
                  return {
                    count: items.length,
                    activeCount: active.length,
                    inactiveCount: inactive.length,
                    activeSample: active[0] || null,
                    inactiveSample: inactive[0] || null,
                    distinctStates: Boolean(
                      active[0] &&
                      inactive[0] &&
                      active[0].iconBg !== inactive[0].iconBg &&
                      active[0].svgColor !== inactive[0].svgColor
                    ),
                    bad,
                  };
                }"""
            )
            if (
                not theme_ok
                or dock_probe["count"] < 2
                or dock_probe["activeCount"] == 0
                or dock_probe["inactiveCount"] == 0
                or not dock_probe["distinctStates"]
                or dock_probe["bad"]
            ):
                fc_failures.append(f"/methodology-dock({theme_mode}/{scheme}): {dock_probe}")
            else:
                dock_fc_samples.append({"mode": f"{theme_mode}/{scheme}", **dock_probe})
    finally:
        page.emulate_media(forced_colors="none", color_scheme="light")
        set_theme(page, "light")
    checks.append(
        make_check(
            "T5-09",
            "F5",
            "tier2",
            len(fc_failures) == 0 and len(fc_samples) == 6 and len(dock_fc_samples) == 2,
            f"forced-colors:active seg+SlidingGlassTabs+MagneticDock verified across /, /workbench, /methodology: samples={fc_samples[:2]} dock={dock_fc_samples}"
            if len(fc_failures) == 0 and len(fc_samples) == 6 and len(dock_fc_samples) == 2
            else f"forced-colors:active failures={fc_failures}",
        )
    )

    # T5-12: Keyboard :focus-visible on active nav[aria-current="page"] and active Theme segmented/tab control under forced-colors: active
    t5_12_failures: list[str] = []
    t5_12_samples: list[dict[str, Any]] = []
    try:
        page.set_viewport_size({"width": 1440, "height": 900})
        page.goto(f"{base_url}/", wait_until="networkidle")
        set_language(page, "en")
        for theme_mode, scheme in (("light", "light"), ("dark", "dark")):
            set_theme(page, theme_mode)
            page.wait_for_timeout(120)
            page.emulate_media(forced_colors="active", color_scheme=scheme)
            page.wait_for_timeout(120)

            page.locator("header nav a").nth(1).focus()
            page.keyboard.press("Shift+Tab")
            page.wait_for_timeout(220)
            nav_probe = page.evaluate(
                """() => {
                  const el = document.querySelector('header nav a[aria-current="page"]');
                  if (!el) return null;
                  const cs = getComputedStyle(el);
                  return {
                    isActive: document.activeElement === el,
                    focusVisible: el.matches(':focus-visible'),
                    outlineStyle: cs.outlineStyle,
                    outlineOffset: cs.outlineOffset,
                  };
                }"""
            )
            if (
                not nav_probe
                or not nav_probe["isActive"]
                or not nav_probe["focusVisible"]
                or nav_probe["outlineStyle"] != "solid"
                or nav_probe["outlineOffset"] != "2px"
            ):
                t5_12_failures.append(f"nav({theme_mode}/{scheme}): {nav_probe}")
            else:
                t5_12_samples.append({"target": f"nav:{theme_mode}", **nav_probe})

            opened_t512 = _open_appearance_popover(page)
            try:
                key_dir = page.evaluate(
                    """() => {
                      const segBtns = [...document.querySelectorAll('fieldset[aria-label="Theme"] button')];
                      const tabBtns = [...document.querySelectorAll('[role="tablist"][aria-label*="Theme" i] [role="tab"], [role="radiogroup"][aria-label*="Theme" i] [role="radio"]')];
                      const btns = segBtns.length >= 2 ? segBtns : tabBtns;
                      const isActiveBtn = (b) =>
                        b.getAttribute('aria-pressed') === 'true' ||
                        b.getAttribute('aria-selected') === 'true' ||
                        b.getAttribute('aria-checked') === 'true';
                      const idx = btns.findIndex(isActiveBtn);
                      if (idx < 0 || btns.length < 2) return null;
                      const adjIdx = idx === 0 ? 1 : idx - 1;
                      btns[adjIdx].focus();
                      const isRoving = btns[adjIdx].tabIndex < 0;
                      if (isRoving) {
                        return idx === 0 ? 'ArrowLeft' : 'ArrowRight';
                      }
                      return idx === 0 ? 'Shift+Tab' : 'Tab';
                    }"""
                )
                if key_dir:
                    page.keyboard.press(key_dir)
                    page.wait_for_timeout(220)
                seg_probe = page.evaluate(
                    """() => {
                      const el =
                        document.querySelector('fieldset[aria-label="Theme"] button[aria-pressed="true"].ol-seg-active') ||
                        document.querySelector('[role="tablist"][aria-label*="Theme" i] [role="tab"][aria-selected="true"]') ||
                        document.querySelector('[role="radiogroup"][aria-label*="Theme" i] [role="radio"][aria-checked="true"]');
                      if (!el) return null;
                      const cs = getComputedStyle(el);
                      return {
                        isActive: document.activeElement === el,
                        focusVisible: el.matches(':focus-visible'),
                        outlineStyle: cs.outlineStyle,
                        outlineOffset: cs.outlineOffset,
                      };
                    }"""
                )
            finally:
                if opened_t512:
                    _close_appearance_popover(page)
            if (
                not seg_probe
                or not seg_probe["isActive"]
                or not seg_probe["focusVisible"]
                or seg_probe["outlineStyle"] != "solid"
                or seg_probe["outlineOffset"] != "2px"
            ):
                t5_12_failures.append(f"seg({theme_mode}/{scheme}): {seg_probe}")
            else:
                t5_12_samples.append({"target": f"seg:{theme_mode}", **seg_probe})
    finally:
        page.emulate_media(forced_colors="none", color_scheme="light")
        set_theme(page, "light")
    checks.append(
        make_check(
            "T5-12",
            "F5",
            "tier2",
            len(t5_12_failures) == 0 and len(t5_12_samples) == 4,
            f"forced-colors:active outward :focus-visible verified on active nav & segmented/tab buttons: {t5_12_samples}"
            if len(t5_12_failures) == 0 and len(t5_12_samples) == 4
            else f"T5-12 forced-colors :focus-visible failures={t5_12_failures}",
        )
    )

    # T5-NEW-04: OpticalDustCanvas scoped container sizing on /registry preview
    page.set_viewport_size({"width": 1440, "height": 900})
    page.goto(f"{base_url}/registry", wait_until="networkidle")
    page.wait_for_timeout(120)
    dust_btn = (
        page.locator("button")
        .filter(has=page.get_by_text("optical-dust-canvas", exact=True))
        .first
    )
    dust_scope_probe: dict[str, Any] = {}
    dust_scope_ok = False
    if dust_btn.count() > 0:
        dust_btn.click()
        page.wait_for_timeout(180)
        dust_scope_probe = page.evaluate(
            """() => {
              const canvas = document.querySelector('.ol-obsidian-panel .ol-dust-canvas canvas');
              if (!canvas) return { found: false };
              const r = canvas.getBoundingClientRect();
              return {
                found: true,
                attrW: canvas.width,
                attrH: canvas.height,
                rectW: Math.round(r.width),
                rectH: Math.round(r.height),
                diffW: Math.abs(canvas.width - Math.round(r.width)),
                diffH: Math.abs(canvas.height - Math.round(r.height)),
              };
            }"""
        )
        dust_scope_ok = bool(
            dust_scope_probe.get("found")
            and dust_scope_probe.get("rectW", 0) > 0
            and dust_scope_probe.get("rectH", 0) > 0
            and dust_scope_probe.get("rectW", 9999) < 1200
            and dust_scope_probe.get("diffW", 99) <= 2
            and dust_scope_probe.get("diffH", 99) <= 2
        )
    checks.append(
        make_check(
            "T5-NEW-04",
            "F7",
            "tier2",
            dust_scope_ok,
            f"OpticalDustCanvas scoped container sizing={dust_scope_probe}",
        )
    )

    # T5-NEW-06: SegmentedControl GPU-transform alignment & zero page overflow at 375x812 English on / and /workbench
    wrap_failures: list[str] = []
    wrap_samples: list[dict[str, Any]] = []
    try:
        page.set_viewport_size({"width": 375, "height": 812})
        for rt, tab_label in (("/", "Tritanopia"), ("/workbench", "Maintenance")):
            page.goto(f"{base_url}{rt}", wait_until="networkidle")
            set_language(page, "en")
            page.wait_for_timeout(80)
            tab_btn = page.get_by_role("radio", name=tab_label)
            if tab_btn.count() == 0:
                wrap_failures.append(f"{rt}: missing radio {tab_label}")
                continue
            tab_btn.first.scroll_into_view_if_needed()
            tab_btn.first.click()
            page.wait_for_timeout(320)
            wrap_probe = tab_btn.first.evaluate(
                """(btn) => {
                  const group = btn.closest('[role="radiogroup"]');
                  const pill = group?.querySelector('.ol-segmented-thumb');
                  if (!group || !pill) return null;
                  const br = btn.getBoundingClientRect();
                  const pr = pill.getBoundingClientRect();
                  const pcs = getComputedStyle(pill);
                  return {
                    docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
                    transitionProp: pcs.transitionProperty,
                    transform: pcs.transform,
                    dx: Math.abs(pr.left - br.left),
                    dy: Math.abs(pr.top - br.top),
                    dw: Math.abs(pr.width - br.width),
                    dh: Math.abs(pr.height - br.height),
                  };
                }"""
            )
            if (
                not wrap_probe
                or wrap_probe["docOverflow"]
                or "transform" not in wrap_probe["transitionProp"]
                or "top" in wrap_probe["transitionProp"]
                or "left" in wrap_probe["transitionProp"]
                or "matrix" not in wrap_probe["transform"]
                or wrap_probe["dx"] > 1.5
                or wrap_probe["dy"] > 1.5
                or wrap_probe["dw"] > 1.5
                or wrap_probe["dh"] > 1.5
            ):
                wrap_failures.append(f"{rt}({tab_label}): {wrap_probe}")
            else:
                wrap_samples.append({"route": rt, "tab": tab_label, **wrap_probe})
    finally:
        page.set_viewport_size({"width": 1440, "height": 900})
    checks.append(
        make_check(
            "T5-NEW-06",
            "F7,F8",
            "tier2",
            len(wrap_failures) == 0 and len(wrap_samples) == 2,
            f"SegmentedControl 375x812 GPU-transform aligned & overflow-free={wrap_samples}"
            if len(wrap_failures) == 0 and len(wrap_samples) == 2
            else f"SegmentedControl 375x812 failures={wrap_failures}",
        )
    )

    # T2-F6-05: Keyboard-only overlay lifecycle + 0 <style> tags + useConfirm cancel/confirm
    page.goto(f"{base_url}/workbench", wait_until="networkidle")
    set_language(page, "en")
    rows = page.get_by_role("row")
    kb_ok = False
    style_tags = -1
    confirm_flow_ok = False
    if rows.count() > 1:
        row = rows.nth(1)
        row.evaluate(
            """(el) => {
              el.focus();
              if (document.activeElement === el) return;
              const target = el.querySelector('button, a, [tabindex]:not([tabindex="-1"]), [role="button"]');
              if (target && typeof target.focus === 'function') target.focus();
            }"""
        )
        page.keyboard.press("Enter")
        page.wait_for_timeout(150)
        if page.get_by_role("dialog").count() == 0:
            page.keyboard.press("Space")
            page.wait_for_timeout(150)
        csp = monitor.read_csp()
        style_tags = csp.get("styleTags", -1)
        if page.get_by_role("dialog").count() > 0:
            page.keyboard.press("Escape")
            kb_ok = _wait_dialogs_closed(page)

        # Open again and exercise cancel -> confirm if action trigger exists
        rows.nth(1).click()
        page.wait_for_timeout(150)
        vis_dlgs = _get_visible_dialogs(page, "dialog")
        if len(vis_dlgs) > 0:
            action_pat = r"(Revoke|Delete|Remove|Restart|Terminate|Archive|Confirm|Action|撤销|删除|重启|归档|确认|操作)"
            d_handle = vis_dlgs[0].element_handle(timeout=500)
            action_btn = _find_visible_role_control(page, ["button"], action_pat, root=vis_dlgs[0])
            if action_btn is not None:
                a_handle = action_btn.element_handle(timeout=500)
                action_btn.click(timeout=5000)
                page.wait_for_timeout(150)
                btns1 = _find_confirm_dialog_and_buttons(
                    page, action_handle=a_handle, drawer_handle=d_handle
                )
                if btns1["cancelBtn"] is not None:
                    btns1["cancelBtn"].click(timeout=5000)
                    page.wait_for_timeout(150)
                    cur_dlgs = _get_visible_dialogs(page, "dialog")
                    if len(cur_dlgs) == 0:
                        rows.nth(1).click()
                        page.wait_for_timeout(150)
                        cur_dlgs = _get_visible_dialogs(page, "dialog")
                    if len(cur_dlgs) > 0:
                        d_handle2 = cur_dlgs[0].element_handle(timeout=500)
                        action_btn2 = _find_visible_role_control(
                            page, ["button"], action_pat, root=cur_dlgs[0]
                        )
                        if action_btn2 is not None:
                            a_handle2 = action_btn2.element_handle(timeout=500)
                            action_btn2.click(timeout=5000)
                            page.wait_for_timeout(150)
                            btns2 = _find_confirm_dialog_and_buttons(
                                page, action_handle=a_handle2, drawer_handle=d_handle2
                            )
                            if btns2["confirmBtn"] is not None:
                                btns2["confirmBtn"].click(timeout=5000)
                                confirm_flow_ok = wait_for_visible_toast(page)["ok"]
            _close_all_dialogs(page)
    checks.append(
        make_check(
            "T2-F6-05",
            "F6",
            "tier2",
            kb_ok
            and style_tags == 0
            and confirm_flow_ok
            and len(monitor.all_csp_violations()) == 0,
            f"kbEscape={kb_ok} styleTags={style_tags} confirmToast={confirm_flow_ok}",
        )
    )

    # T2-F7-01: Zero horizontal overflow, single h1, fontSize >= 11px across all 5 routes x 4 viewports x 2 locales
    viewports = [(375, 812), (768, 1024), (1024, 768), (1440, 900)]
    vp_ok = True
    vp_msgs = []
    for lang in ("en", "zh-CN"):
        for rt in routes:
            page.goto(f"{base_url}{rt}", wait_until="networkidle")
            if rt == "/registry":
                page.wait_for_timeout(120)
                page.wait_for_load_state("networkidle")
            l_ok = set_language(page, lang)
            if not l_ok:
                vp_ok = False
                vp_msgs.append(f"{rt}: set_language({lang}) failed")
            for w, h in viewports:
                page.set_viewport_size({"width": w, "height": h})
                page.wait_for_timeout(40)
                dom = audit_dom(page)
                if (
                    dom["overflow"]
                    or dom["h1Count"] != 1
                    or dom["minFontSize"] < 11
                    or dom["leakPatterns"]
                ):
                    vp_ok = False
                    vp_msgs.append(
                        f"{rt}({lang})@{w}: ovf={dom['overflow']} h1={dom['h1Count']} fs={dom['minFontSize']} leaks={dom['leakPatterns']}"
                    )
                if lang == "zh-CN" and not dom["lang"].startswith("zh"):
                    vp_ok = False
                    vp_msgs.append(f"{rt}@{w}: lang={dom['lang']}")
    page.set_viewport_size({"width": 1440, "height": 900})
    checks.append(
        make_check(
            "T2-F7-01",
            "F7",
            "tier2",
            vp_ok,
            f"All {len(routes)} routes × 4 viewports × 2 locales clean"
            if vp_ok
            else "; ".join(vp_msgs[:6]),
        )
    )

    # T2-F7-02: Invalid localStorage fallback + zero-flash dark reload
    page.goto(f"{base_url}/", wait_until="networkidle")
    page.evaluate(
        """(keys) => {
          localStorage.setItem(keys.theme, 'sepia');
          localStorage.setItem(keys.accent, 'linkos');
          localStorage.setItem(keys.density, 'huge');
          localStorage.setItem(keys.lang, 'fr');
        }""",
        ls_keys,
    )
    page.reload(wait_until="networkidle")
    recovered = audit_dom(page)
    fallback_ok = (
        recovered["theme"] in (None, "light", "dark", "system")
        and recovered["accent"] in accents
        and recovered["density"] in (None, "compact", "comfortable")
        and (recovered["lang"].startswith("en") or recovered["lang"].startswith("zh"))
        and len(monitor.page_errors) == 0
    )
    set_theme(page, "dark")
    set_accent(page, default_accent)
    page.reload(wait_until="networkidle")
    early = page.evaluate("() => window.__earlyPaintSnapshot || {}")
    dark_early = (
        early.get("themeAttr") == "dark"
        or early.get("hasDarkClass") is True
        or early.get("domContentLoadedTheme") == "dark"
    )
    checks.append(
        make_check(
            "T2-F7-02",
            "F7",
            "tier2",
            fallback_ok and dark_early,
            f"invalidLocalStorageRecovered={recovered}, darkEarly={early}",
        )
    )

    # T2-F7-03: Direct deep-link & reload across all 5 SPA routes + unknown SPA route
    deep_ok = True
    for rt in routes:
        r1 = page.goto(f"{base_url}{rt}", wait_until="networkidle")
        if rt == "/registry":
            page.wait_for_timeout(120)
            page.wait_for_load_state("networkidle")
        r2 = page.reload(wait_until="networkidle")
        if rt == "/registry":
            page.wait_for_timeout(120)
            page.wait_for_load_state("networkidle")
        if not r1 or r1.status != 200 or not r2 or r2.status != 200:
            deep_ok = False
    unk_page = page.context.new_page()
    unk_page.add_init_script(INIT_MONITOR_SCRIPT)
    unk_errors: list[str] = []
    unk_page.on("pageerror", lambda e: unk_errors.append(str(e)))
    unk_resp = unk_page.goto(
        f"{base_url}/nonexistent-page-404-probe", wait_until="networkidle"
    )
    unk_body = unk_page.evaluate("() => (document.body ? document.body.innerText.trim() : '')")
    unk_csp = unk_page.evaluate("() => window.__cspViolations || []")
    unk_page.close()
    checks.append(
        make_check(
            "T2-F7-03",
            "F7",
            "tier2",
            deep_ok
            and unk_resp is not None
            and unk_resp.status == 200
            and len(unk_body) > 0
            and len(unk_errors) == 0
            and len(unk_csp) == 0,
            f"5 SPA deep-links={deep_ok}, unknownRoute status={unk_resp.status if unk_resp else 0} bodyLen={len(unk_body)}",
        )
    )

    # T2-F7-04: /registry /r/registry.json & /r/<item>.json HTTP 500 resilience
    reg_err_page = page.context.new_page()
    reg_err_page.add_init_script(INIT_MONITOR_SCRIPT)
    reg_err_page.route(
        "**/r/badge.json",
        lambda route: route.fulfill(
            status=500, content_type="text/plain", body="Internal Server Error"
        ),
    )
    reg_err_page.goto(f"{base_url}/registry", wait_until="networkidle")
    badge_btn = (
        reg_err_page.locator("button")
        .filter(has=reg_err_page.get_by_text("badge", exact=True))
        .first
    )
    item_err_ok = True
    if badge_btn.count() > 0:
        badge_btn.click()
        reg_err_page.wait_for_timeout(150)
        tab_src = reg_err_page.get_by_role("tab", name=re.compile(r"Source|源码", re.I))
        if tab_src.count() > 0:
            tab_src.first.click()
            reg_err_page.wait_for_timeout(80)
        item_err_ok = (
            reg_err_page.get_by_role("alert").count() > 0
            and len(reg_err_page.evaluate("() => window.__cspViolations || []")) == 0
        )
    reg_err_page.close()

    reg_idx_page = page.context.new_page()
    reg_idx_page.add_init_script(INIT_MONITOR_SCRIPT)
    reg_idx_page.route(
        "**/r/registry.json",
        lambda route: route.fulfill(
            status=500, content_type="text/plain", body="Internal Server Error"
        ),
    )
    reg_idx_page.goto(f"{base_url}/registry", wait_until="networkidle")
    reg_idx_page.wait_for_timeout(150)
    idx_alerts = reg_idx_page.get_by_role("alert")
    idx_err_ok = (
        idx_alerts.count() > 0
        and idx_alerts.first.is_visible()
        and len(reg_idx_page.evaluate("() => window.__cspViolations || []")) == 0
    )
    reg_idx_page.close()
    checks.append(
        make_check(
            "T2-F7-04",
            "F7",
            "tier2",
            item_err_ok and idx_err_ok,
            f"/registry HTTP 500 resilience: itemAlert={item_err_ok} manifestAlert={idx_err_ok}",
        )
    )

    # T2-F7-05: Rapid 6x accent/theme switch + Canvas resize + DataTable empty search at 375px
    page.goto(f"{base_url}/workbench", wait_until="networkidle")
    for idx, acc in enumerate(accents):
        set_theme(page, "dark" if idx % 2 == 0 else "light")
        set_accent(page, acc)
    resize_ok = True
    canvas_box = None
    for w, h in [(1440, 900), (375, 812), (1440, 900)]:
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_timeout(60)
        canvas_box = page.evaluate(
            """() => {
              const c = document.querySelector('canvas');
              if (!c) return null;
              const r = c.getBoundingClientRect();
              return { w: r.width, h: r.height, right: r.right, iw: window.innerWidth };
            }"""
        )
        if (
            not canvas_box
            or canvas_box["w"] <= 0
            or canvas_box["h"] <= 0
            or canvas_box["right"] > canvas_box["iw"] + 1
        ):
            resize_ok = False
    sb = page.get_by_role("searchbox")
    if sb.count() == 0:
        sb = page.get_by_role("textbox")
    empty_search_ok = True
    if sb.count() > 0:
        sb.first.fill("___no_match___")
        page.wait_for_timeout(100)
        page.set_viewport_size({"width": 375, "height": 812})
        empty_search_ok = not audit_dom(page)["overflow"]
        sb.first.fill("")
        page.set_viewport_size({"width": 1440, "height": 900})
    checks.append(
        make_check(
            "T2-F7-05",
            "F7",
            "tier2",
            resize_ok
            and empty_search_ok
            and len(monitor.page_errors) == 0
            and len(monitor.all_csp_violations()) == 0,
            f"6x switch & canvas resize={resize_ok} ({canvas_box}) emptySearch375={empty_search_ok}",
        )
    )

    # T2-F7-06: /patterns Tabs switch + Tree arrow navigation + localized zh-CN
    page.goto(f"{base_url}/patterns", wait_until="networkidle")
    set_language(page, "zh-CN")
    pat_tabs = page.get_by_role("tab")
    tabs_ok = True
    if pat_tabs.count() >= 2:
        pat_tabs.nth(1).click()
        page.wait_for_timeout(60)
        tabs_ok = pat_tabs.nth(1).get_attribute("aria-selected") in ("true", None)
    ti = page.get_by_role("treeitem")
    tree_ok = True
    if ti.count() > 0:
        ti.first.focus()
        page.keyboard.press("ArrowDown")
        page.keyboard.press("ArrowRight")
        tree_ok = len(monitor.page_errors) == 0
    pat_dom = audit_dom(page)
    checks.append(
        make_check(
            "T2-F7-06",
            "F7",
            "tier2",
            tabs_ok
            and tree_ok
            and pat_dom["lang"].startswith("zh")
            and len(pat_dom["leakPatterns"]) == 0,
            f"/patterns tabs={tabs_ok} tree={tree_ok} lang={pat_dom['lang']}",
        )
    )

    # T2-F10-01: XSS input safety across /workbench, /patterns, /registry
    xss_payload = "<script>window.__xss=1</script>"
    for rt in ("/workbench", "/patterns", "/registry"):
        page.goto(f"{base_url}{rt}", wait_until="networkidle")
        if rt == "/registry":
            page.wait_for_timeout(120)
            page.wait_for_load_state("networkidle")
        inp = page.get_by_role("searchbox")
        if inp.count() == 0:
            inp = page.get_by_role("textbox")
        if inp.count() > 0:
            inp.first.fill(xss_payload)
            page.wait_for_timeout(60)
            inp.first.fill("")
            if rt == "/registry":
                page.wait_for_timeout(120)
                page.wait_for_load_state("networkidle")
    xss_hit = page.evaluate("() => Boolean(window.__xss)")
    checks.append(
        make_check(
            "T2-F10-01",
            "F10",
            "tier2",
            not xss_hit and len(monitor.page_errors) == 0,
            f"XSS probe across /workbench,/patterns,/registry executed={xss_hit}",
        )
    )

    # T2-F10-02: Clipboard-unavailable resilience without crashing
    page.goto(f"{base_url}/patterns", wait_until="networkidle")
    page.evaluate(
        """() => {
          try {
            Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
          } catch {}
          document.execCommand = () => false;
        }"""
    )
    copy_btn = _find_visible_role_control(page, ["button"], r"(Copy|复制)")
    clip_toast = {"ok": True, "text": "no-copy-btn"}
    if copy_btn is not None:
        copy_btn.click()
        clip_toast = wait_for_visible_toast(page)
    checks.append(
        make_check(
            "T2-F10-02",
            "F10",
            "tier2",
            len(monitor.page_errors) == 0
            and len(monitor.all_csp_violations()) == 0
            and (copy_btn is None or clip_toast["ok"]),
            f"Clipboard-unavailable Copy handled cleanly toast={clip_toast}",
        )
    )

    # T2-F10-03 & T2-F10-04: Runtime cleanliness + status token isolation under solar/crimson
    set_accent(page, "crimson")
    iso_vars = read_vars(
        page,
        [
            "--ol-color-accent-solid",
            "--ol-color-danger-solid",
            "--ol-color-warning-solid",
            "--ol-color-success-solid",
        ],
    )
    checks.append(
        make_check(
            "T2-F10-03",
            "F10",
            "tier2",
            monitor.is_runtime_clean(),
            f"Showcase boundary runtime cleanliness: {monitor.runtime_summary()}",
        )
    )
    checks.append(
        make_check(
            "T2-F10-04",
            "F10",
            "tier2",
            iso_vars["--ol-color-accent-solid"] != iso_vars["--ol-color-success-solid"]
            and iso_vars["--ol-color-accent-solid"] != iso_vars["--ol-color-warning-solid"],
            f"Status isolation under crimson={iso_vars}",
        )
    )

    return {
        "ok": all(c["passed"] for c in checks) and monitor.is_runtime_clean(),
        "suite": "tier2_boundaries",
        "checks": checks,
        "cspViolations": monitor.all_csp_violations(),
        "consoleErrors": monitor.console_errors,
        "pageErrors": monitor.page_errors,
        "failedRequests": monitor.failed_requests,
        "httpErrors": monitor.http_errors,
        "externalRequests": monitor.external_requests,
    }


def _run_benchmark_checks(
    page: Page,
    monitor: PageMonitor,
    base_url: str,
    benchmark_route: str = "/benchmark",
    screenshot_dir: str | None = None,
) -> dict[str, Any]:
    """Verify /benchmark Gold Reference Slice under BENCHMARK_CSP (Dark & Light, EN & 中文, 6 Jewels, controls)."""
    monitor.reset_events()
    page.set_viewport_size({"width": 1440, "height": 900})
    try:
        page.evaluate("() => { try { window.localStorage.removeItem('ol.showcase.theme'); } catch {} }")
    except Exception:
        pass
    resp = page.goto(f"{base_url}{benchmark_route}", wait_until="networkidle")
    page.wait_for_timeout(120)

    def read_bm_state() -> dict[str, Any]:
        return page.evaluate(
            """() => {
              const root = document.querySelector('.bm-root');
              if (!root) return { found: false };
              const cs = getComputedStyle(root);
              return {
                found: true,
                theme: root.getAttribute('data-bm-theme'),
                accent: root.getAttribute('data-bm-accent'),
                bg: cs.backgroundColor,
              };
            }"""
        )

    dark_state = read_bm_state()
    dark_dom = audit_dom(page)
    dark_ld = sweep_showcase_light_dark(page)
    if screenshot_dir:
        page.screenshot(
            path=os.path.join(screenshot_dir, "benchmark-zh-dark-1440x900.png"),
            full_page=True,
        )

    # Toggle to Light theme
    theme_btn = page.get_by_role("button", name="Toggle light and dark theme")
    light_toggled = False
    if theme_btn.count() > 0:
        theme_btn.first.click()
        page.wait_for_timeout(100)
        light_toggled = read_bm_state().get("theme") == "light"
    light_state = read_bm_state()
    light_dom = audit_dom(page)
    light_ld = sweep_showcase_light_dark(page)
    if screenshot_dir:
        page.screenshot(
            path=os.path.join(screenshot_dir, "benchmark-zh-light-1440x900.png"),
            full_page=True,
        )

    # Toggle EN <-> 中文
    lang_btn = page.get_by_role("button", name="Toggle language")
    lang_switched = False
    if lang_btn.count() > 0:
        before_txt = page.evaluate("() => document.body.innerText.slice(0, 200)")
        lang_btn.first.click()
        page.wait_for_timeout(100)
        after_txt = page.evaluate("() => document.body.innerText.slice(0, 200)")
        lang_switched = before_txt != after_txt

    # Cycle 6 Jewels in #chromatics
    jewel_btns = page.locator("#chromatics button[aria-pressed]")
    jewel_accents: list[str] = []
    for idx in range(jewel_btns.count()):
        try:
            jewel_btns.nth(idx).click()
            page.wait_for_timeout(40)
            st = read_bm_state()
            if st.get("accent"):
                jewel_accents.append(st["accent"])
        except Exception:
            pass

    # Exercise KineticSlider, SlidingGlassTabs, MicroSwitchChip, MagneticDock, LiquidGlassLens
    def _same_val(a: str | None, b: str | None) -> bool:
        if a is None or b is None:
            return False
        if a == b:
            return True
        try:
            return float(a) == float(b)
        except ValueError:
            return False

    slider_ok = False
    sl = page.locator('[role="slider"]')
    if sl.count() > 0:
        first_sl = sl.first
        first_sl.focus()
        max_val = first_sl.get_attribute("aria-valuemax")
        before_val = first_sl.get_attribute("aria-valuenow")
        if max_val is not None and _same_val(before_val, max_val):
            page.keyboard.press("Home")
            page.wait_for_timeout(60)
            before_val = first_sl.get_attribute("aria-valuenow")
        page.keyboard.press("End")
        page.wait_for_timeout(60)
        after_val = first_sl.get_attribute("aria-valuenow")
        slider_ok = (
            after_val is not None
            and before_val is not None
            and not _same_val(before_val, after_val)
            and (max_val is None or _same_val(after_val, max_val))
        )

    tabs_ok = False
    tabs = page.get_by_role("tab")
    if tabs.count() >= 2:
        tabs.nth(1).click()
        page.wait_for_timeout(60)
        tabs_ok = tabs.nth(1).get_attribute("aria-selected") == "true"

    lens_ok = False
    lens = page.locator(".bm-liquid-lens")
    if lens.count() > 0:
        lens_el = lens.first
        before_box = lens_el.bounding_box()
        before_tf = lens_el.evaluate("el => getComputedStyle(el).transform")
        lens_el.focus()
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(160)
        after_box = lens_el.bounding_box()
        after_tf = lens_el.evaluate("el => getComputedStyle(el).transform")
        moved = (
            before_box is not None
            and after_box is not None
            and (
                abs(after_box["x"] - before_box["x"]) > 0.5
                or abs(after_box["y"] - before_box["y"]) > 0.5
            )
        )
        lens_ok = moved or (before_tf != after_tf)

    switch_ok = False
    sw = page.get_by_role("switch")
    if sw.count() > 0:
        before_sw = sw.first.get_attribute("aria-checked")
        sw.first.click()
        page.wait_for_timeout(60)
        after_sw = sw.first.get_attribute("aria-checked")
        switch_ok = before_sw != after_sw
        # Restore live glass state before responsive screenshots
        sw.first.click()
        page.wait_for_timeout(60)

    dock_ok = False
    dock = page.locator(".bm-glass-dock").locator("..")
    if dock.count() > 0:
        dock_btns = dock.first.locator("button")
        if dock_btns.count() >= 2:
            before_dock_accent = read_bm_state().get("accent")
            active_idx = dock.first.evaluate(
                """(root) => {
                  const btns = [...root.querySelectorAll('button')];
                  return btns.findIndex((b) => {
                    if (b.getAttribute('aria-pressed') === 'true') return true;
                    const spans = b.querySelectorAll('span');
                    const dot = spans.length > 1 ? spans[spans.length - 1] : null;
                    if (!dot) return false;
                    const st = getComputedStyle(dot);
                    return st.opacity === '1' && st.backgroundColor !== 'rgba(0, 0, 0, 0)';
                  });
                }"""
            )
            if isinstance(active_idx, int) and active_idx >= 0:
                target_idx = 1 if active_idx == 0 else 0
            else:
                target_idx = 0 if before_dock_accent != "cobalt" else 1
            target_btn = dock_btns.nth(target_idx)
            target_btn.scroll_into_view_if_needed()
            before_hover_tf = target_btn.locator("span").first.evaluate(
                "el => getComputedStyle(el).transform"
            )
            target_btn.hover()
            page.wait_for_timeout(160)
            hover_tf = target_btn.locator("span").first.evaluate(
                "el => getComputedStyle(el).transform"
            )
            target_btn.click()
            page.wait_for_timeout(80)
            after_dock_accent = read_bm_state().get("accent")
            if after_dock_accent == before_dock_accent:
                other_idx = 1 if target_idx == 0 else 0
                dock_btns.nth(other_idx).click()
                page.wait_for_timeout(80)
                after_dock_accent = read_bm_state().get("accent")
            hover_ok = hover_tf not in ("", "none") and hover_tf != before_hover_tf
            click_ok = (
                after_dock_accent is not None
                and after_dock_accent != before_dock_accent
            )
            dock_ok = hover_ok and click_ok

    # Responsive 375x812 Dark & Light checks (+ screenshots)
    page.set_viewport_size({"width": 375, "height": 812})
    page.wait_for_timeout(60)
    mob_light_dom = audit_dom(page)
    if screenshot_dir:
        page.screenshot(
            path=os.path.join(screenshot_dir, "benchmark-en-light-375x812.png"),
            full_page=True,
        )
    if theme_btn.count() > 0:
        theme_btn.first.click()
        page.wait_for_timeout(80)
    mob_dark_dom = audit_dom(page)
    if screenshot_dir:
        page.screenshot(
            path=os.path.join(screenshot_dir, "benchmark-en-dark-375x812.png"),
            full_page=True,
        )
    page.set_viewport_size({"width": 1440, "height": 900})

    dark_ok = (
        resp is not None
        and resp.status == 200
        and dark_state.get("found")
        and dark_state.get("theme") == "dark"
        and normalize_hex(dark_state.get("bg", "")) == "#04060c"
        and not dark_dom["overflow"]
        and dark_dom["h1Count"] == 1
        and dark_dom["minFontSize"] >= 10
        and len(dark_dom["leakPatterns"]) == 0
        and dark_ld["ok"]
        and not mob_dark_dom["overflow"]
    )
    light_ok = (
        light_toggled
        and light_state.get("theme") == "light"
        and normalize_hex(light_state.get("bg", "")) == "#f4f6fa"
        and not light_dom["overflow"]
        and light_dom["h1Count"] == 1
        and light_dom["minFontSize"] >= 10
        and len(light_dom["leakPatterns"]) == 0
        and light_ld["ok"]
        and not mob_light_dom["overflow"]
    )
    controls_ok = (
        lang_switched
        and len(set(jewel_accents)) == 6
        and slider_ok
        and tabs_ok
        and switch_ok
        and lens_ok
        and dock_ok
        and monitor.is_runtime_clean()
    )
    return {
        "darkOk": dark_ok,
        "lightOk": light_ok,
        "controlsOk": controls_ok,
        "detail": (
            f"darkBg={dark_state.get('bg')} lightBg={light_state.get('bg')} "
            f"langSwitched={lang_switched} jewels={len(set(jewel_accents))} "
            f"controls={slider_ok}/{tabs_ok}/{switch_ok}/{lens_ok}/{dock_ok} {monitor.runtime_summary()}"
        ),
    }


def run_tier3_matrix(
    page: Page, monitor: PageMonitor, payload: dict[str, Any]
) -> dict[str, Any]:
    base_url = payload["baseUrl"].rstrip("/")
    cells = payload.get("cells") or []
    benchmark_route = payload.get("benchmarkRoute", "/benchmark")
    expected_combos = payload.get("expectedByCombo") or {}
    checks: list[dict[str, Any]] = []

    for cell in cells:
        monitor.reset_events()
        vp = cell["viewport"]
        page.set_viewport_size({"width": vp["width"], "height": vp["height"]})
        page.emulate_media(color_scheme=cell["colorScheme"])
        page.goto(f"{base_url}{cell['route']}", wait_until="networkidle")

        l_ok = set_language(page, cell["locale"])
        t_ok = set_theme(page, cell["theme"])
        a_ok = set_accent(page, cell["accent"])
        d_ok = set_density(page, cell["density"])
        page.wait_for_timeout(60)
        wait_for_finite_transitions(page, timeout_ms=300)

        dom = audit_dom(page)
        vals = read_vars(
            page,
            [
                "--ol-color-bg",
                "--ol-color-accent-solid",
                "--ol-color-accent-on-solid",
                "--ol-size-control-md",
            ],
        )
        combo_key = f"{cell['effectiveMode']}:{cell['accent']}"
        exp = expected_combos.get(combo_key, {})
        exp_bg = normalize_hex(exp.get("--ol-color-bg", ""))
        exp_solid = normalize_hex(exp.get("--ol-color-accent-solid", ""))
        exp_md = "2rem" if cell["density"] == "compact" else "2.25rem"

        lang_ok = (
            dom["lang"].lower().startswith("zh")
            if cell["locale"] == "zh-CN"
            else dom["lang"].lower().startswith("en")
        )
        vars_ok = (
            len(has_light_dark(vals)) == 0
            and (exp_bg is None or normalize_hex(vals["--ol-color-bg"]) == exp_bg)
            and (exp_solid is None or normalize_hex(vals["--ol-color-accent-solid"]) == exp_solid)
            and vals["--ol-size-control-md"] == exp_md
        )
        btn_c = check_solid_button_contrast(page)
        tok_c = contrast_ratio(
            vals["--ol-color-accent-on-solid"],
            vals["--ol-color-accent-solid"],
            vals["--ol-color-bg"],
        )

        passed = (
            l_ok
            and t_ok
            and a_ok
            and d_ok
            and lang_ok
            and vars_ok
            and not dom["overflow"]
            and dom["h1Count"] == 1
            and dom["minFontSize"] >= 11
            and len(dom["leakPatterns"]) == 0
            and btn_c["ok"]
            and tok_c is not None
            and tok_c >= 4.5
            and monitor.is_runtime_clean()
        )
        checks.append(
            make_check(
                cell["id"],
                "F3,F4,F5,F7,F9",
                "tier3",
                passed,
                f"{cell['route']} {cell['accent']} {cell['theme']}({cell['colorScheme']}) "
                f"{cell['locale']} {vp['width']} {cell['density']}: "
                f"ctrl={l_ok}/{t_ok}/{a_ok}/{d_ok} vars={vars_ok} ovf={dom['overflow']} "
                f"h1={dom['h1Count']} fs={dom['minFontSize']} btnOk={btn_c['ok']} {monitor.runtime_summary()}",
            )
        )

    page.emulate_media(color_scheme="light")
    bm_res = _run_benchmark_checks(page, monitor, base_url, benchmark_route=benchmark_route)
    checks.append(
        make_check(
            "T3-benchmark-dark",
            "F9,F10",
            "tier3",
            bm_res["darkOk"] and bm_res["controlsOk"],
            f"/benchmark dark & controls: {bm_res['detail']}",
        )
    )
    checks.append(
        make_check(
            "T3-benchmark-light",
            "F9,F10",
            "tier3",
            bm_res["lightOk"] and bm_res["controlsOk"],
            f"/benchmark light & controls: {bm_res['detail']}",
        )
    )

    page.emulate_media(color_scheme="light")
    return {
        "ok": all(c["passed"] for c in checks),
        "suite": "tier3_matrix",
        "checks": checks,
        "cspViolations": monitor.all_csp_violations(),
        "consoleErrors": monitor.console_errors,
        "pageErrors": monitor.page_errors,
        "failedRequests": monitor.failed_requests,
        "httpErrors": monitor.http_errors,
        "externalRequests": monitor.external_requests,
    }


def run_tier4_journeys(
    page: Page, monitor: PageMonitor, payload: dict[str, Any]
) -> dict[str, Any]:
    base_url = payload["baseUrl"].rstrip("/")
    screenshot_dir = payload.get("screenshotDir")
    routes = payload.get(
        "routes",
        payload.get("classicRoutes", ["/", "/methodology", "/workbench", "/patterns", "/registry"]),
    )
    benchmark_route = payload.get("benchmarkRoute", "/benchmark")
    registry_count = payload.get("registryCount", 62)
    expected_combos = payload.get("expectedByCombo") or {}
    checks: list[dict[str, Any]] = []
    monitor.reset_events()

    def exp(combo: str, var_name: str) -> str | None:
        raw = expected_combos.get(combo, {}).get(var_name)
        return normalize_hex(raw) if raw else None

    if screenshot_dir:
        Path(screenshot_dir).mkdir(parents=True, exist_ok=True)

    # T4-01: Concentricity Proof Exploration & Theme/Locale Switch (/, /methodology -> zh-CN Dark amethyst)
    page.set_viewport_size({"width": 1440, "height": 900})
    resp = page.goto(f"{base_url}/", wait_until="networkidle")
    set_language(page, "en")
    set_theme(page, "light")
    a_cob = set_accent(page, "cobalt")
    v_light = read_vars(
        page, ["--ol-color-accent-solid", "--ol-color-success-solid", "--ol-radius-frame"]
    )
    page.goto(f"{base_url}/methodology", wait_until="networkidle")
    meth_info = _interact_methodology_playgrounds(page)
    l_zh = set_language(page, "zh-CN")
    t_dark = set_theme(page, "dark")
    a_ame = set_accent(page, "amethyst")
    v_dark = read_vars(
        page,
        [
            "--ol-color-bg",
            "--ol-color-accent-solid",
            "--ol-color-accent-on-solid",
        ],
    )
    c_dark = contrast_ratio(
        v_dark["--ol-color-accent-on-solid"],
        v_dark["--ol-color-accent-solid"],
        v_dark["--ol-color-bg"],
    )
    ld_home = sweep_showcase_light_dark(page)
    btns_home = check_solid_button_contrast(page)
    t401_ok = (
        resp is not None
        and resp.status == 200
        and a_cob
        and l_zh
        and t_dark
        and a_ame
        and meth_info["hasKeywords"]
        and normalize_hex(v_light["--ol-color-accent-solid"]) == exp("light:cobalt", "--ol-color-accent-solid")
        and normalize_hex(v_dark["--ol-color-bg"]) == exp("dark:amethyst", "--ol-color-bg")
        and normalize_hex(v_dark["--ol-color-accent-solid"]) == exp("dark:amethyst", "--ol-color-accent-solid")
        and c_dark is not None
        and c_dark >= 4.5
        and ld_home["ok"]
        and btns_home["ok"]
        and len(monitor.all_csp_violations()) == 0
    )
    checks.append(
        make_check(
            "T4-01",
            "F1,F2,F3,F7,F9",
            "tier4",
            t401_ok,
            f"T4-01 meth={meth_info} light={v_light} dark={v_dark} contrast={c_dark}",
        )
    )

    # T4-02: Material L0-L4, Lighting & Accessibility Emulation (reduced-transparency + reduced-motion)
    page.goto(f"{base_url}/methodology", wait_until="networkidle")
    set_language(page, "en")
    set_theme(page, "light")
    glass_active = _probe_glass_elements(page)
    set_reduced_transparency(page, True, monitor.cdp_cache)
    page.wait_for_timeout(80)
    glass_reduced = _probe_glass_elements(page)
    set_reduced_transparency(page, None, monitor.cdp_cache)
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_timeout(60)
    motion_matched = page.evaluate(
        "() => matchMedia('(prefers-reduced-motion: reduce)').matches"
    )
    page.emulate_media(reduced_motion="no-preference")
    checks.append(
        make_check(
            "T4-02",
            "F2,F4,F5,F7,F9",
            "tier4",
            glass_active["count"] > 0
            and glass_reduced["allOpaque"]
            and motion_matched
            and len(monitor.all_csp_violations()) == 0,
            f"activeGlass={glass_active['count']} reducedOpaque={glass_reduced['allOpaque']} reducedMotion={motion_matched}",
        )
    )

    # T4-03: Workbench Triage, Density Toggle & Command Palette
    set_language(page, "en")
    set_theme(page, "light")
    set_accent(page, "cerulean")
    cmd_btn = _find_visible_role_control(
        page, ["button"], r"(Command|Search|搜索|命令|⌘K|Ctrl\+K)"
    )
    if cmd_btn:
        cmd_btn.click()
        page.wait_for_timeout(140)
    else:
        page.keyboard.press("Control+k")
        page.wait_for_timeout(140)
        if page.get_by_role("dialog").count() == 0:
            page.keyboard.press("Meta+k")
            page.wait_for_timeout(140)
    nav_wb_ok = False
    cmd_dlg = page.get_by_role("dialog")
    if cmd_dlg.count() > 0 and cmd_dlg.first.is_visible():
        inp = cmd_dlg.first.locator("input").first
        if inp.count() > 0:
            inp.fill("Workbench")
            page.wait_for_timeout(100)
            page.keyboard.press("Enter")
            page.wait_for_timeout(200)
            nav_wb_ok = "/workbench" in page.url
    if not nav_wb_ok:
        page.goto(f"{base_url}/workbench", wait_until="networkidle")

    d_comp = set_density(page, "compact")
    md_comp = read_vars(page, ["--ol-size-control-md"])["--ol-size-control-md"]
    d_comf = set_density(page, "comfortable")
    md_comf = read_vars(page, ["--ol-size-control-md"])["--ol-size-control-md"]

    c1 = page.evaluate("() => document.querySelector('canvas')?.toDataURL() || null")
    set_theme(page, "dark")
    set_accent(page, "solar")
    page.wait_for_timeout(160)
    c2 = page.evaluate("() => document.querySelector('canvas')?.toDataURL() || null")
    canvas_diff_ok = c1 is not None and c2 is not None and c1 != c2

    col_headers = page.get_by_role("columnheader")
    if col_headers.count() > 0:
        btn_in_col = col_headers.first.locator("button")
        if btn_in_col.count() > 0:
            btn_in_col.first.click()
        else:
            col_headers.first.click()
        page.wait_for_timeout(80)

    rows = page.get_by_role("row")
    initial_rows = rows.count()
    wb_search = page.get_by_role("searchbox")
    if wb_search.count() == 0:
        wb_search = page.get_by_role("textbox")
    filter_ok = True
    if wb_search.count() > 0:
        wb_search.first.fill("___no_match___")
        page.wait_for_timeout(100)
        filtered_rows = page.get_by_role("row").count()
        wb_search.first.fill("")
        page.wait_for_timeout(100)
        restored_rows = page.get_by_role("row").count()
        filter_ok = filtered_rows <= initial_rows and restored_rows >= initial_rows

    drawer_ok = False
    confirm_toast_ok = False
    t4_action_pat = r"(Revoke|Delete|Remove|Restart|Terminate|Archive|Confirm|Action|撤销|删除|重启|归档|确认|操作)"
    if rows.count() > 1:
        rows.nth(1).click()
        page.wait_for_timeout(160)
        vis_dlgs = _get_visible_dialogs(page, "dialog")
        drawer_ok = len(vis_dlgs) > 0
        if drawer_ok:
            d_handle = vis_dlgs[0].element_handle(timeout=500)
            trigger_btn = _find_visible_role_control(
                page, ["button"], t4_action_pat, root=vis_dlgs[0]
            )
            if trigger_btn is not None:
                t_handle = trigger_btn.element_handle(timeout=500)
                trigger_btn.click(timeout=5000)
                page.wait_for_timeout(140)
                first_btns = _find_confirm_dialog_and_buttons(
                    page, action_handle=t_handle, drawer_handle=d_handle
                )
                if first_btns["cancelBtn"] is not None:
                    first_btns["cancelBtn"].click(timeout=5000)
                    page.wait_for_timeout(160)
                    cur_dlgs = _get_visible_dialogs(page, "dialog")
                    if len(cur_dlgs) == 0:
                        rows.nth(1).click()
                        page.wait_for_timeout(160)
                        cur_dlgs = _get_visible_dialogs(page, "dialog")
                    if len(cur_dlgs) > 0:
                        d_handle2 = cur_dlgs[0].element_handle(timeout=500)
                        trigger_btn2 = _find_visible_role_control(
                            page, ["button"], t4_action_pat, root=cur_dlgs[0]
                        )
                        if trigger_btn2 is not None:
                            t_handle2 = trigger_btn2.element_handle(timeout=500)
                            trigger_btn2.click(timeout=5000)
                            page.wait_for_timeout(140)
                            second_btns = _find_confirm_dialog_and_buttons(
                                page, action_handle=t_handle2, drawer_handle=d_handle2
                            )
                            if second_btns["confirmBtn"] is not None:
                                second_btns["confirmBtn"].click(timeout=5000)
                                confirm_toast_ok = wait_for_visible_toast(page)["ok"]
            _close_all_dialogs(page)

    checks.append(
        make_check(
            "T4-03",
            "F3,F4,F6,F7,F9",
            "tier4",
            nav_wb_ok
            and d_comp
            and d_comf
            and md_comp == "2rem"
            and md_comf == "2.25rem"
            and canvas_diff_ok
            and filter_ok
            and drawer_ok
            and confirm_toast_ok
            and len(monitor.all_csp_violations()) == 0,
            f"cmdNav={nav_wb_ok} density={md_comp}/{md_comf} canvasDiff={canvas_diff_ok} filter={filter_ok} drawer={drawer_ok} confirmToast={confirm_toast_ok}",
        )
    )

    # T4-04: /patterns journey (en <-> zh-CN, Tabs, Tree keyboard nav, Copy -> Toast)
    page.goto(f"{base_url}/patterns", wait_until="networkidle")
    set_language(page, "en")
    auth_tabs = page.get_by_role("tab")
    tab_switch_ok = True
    if auth_tabs.count() >= 2:
        auth_tabs.nth(1).click()
        page.wait_for_timeout(80)
        tab_switch_ok = auth_tabs.nth(1).get_attribute("aria-selected") in ("true", None)
        auth_tabs.nth(0).click()
        page.wait_for_timeout(80)
    zh_pat = set_language(page, "zh-CN")
    tree_ok = False
    trees = page.get_by_role("tree")
    tree_items = page.get_by_role("treeitem")
    if trees.count() >= 1 and tree_items.count() >= 1:
        tree_items.first.focus()
        page.keyboard.press("ArrowDown")
        page.keyboard.press("ArrowRight")
        if tree_items.count() > 1:
            tree_items.nth(1).click()
        else:
            tree_items.first.click()
        page.wait_for_timeout(100)
        tree_ok = len(monitor.page_errors) == 0
    copy_btn = _find_visible_role_control(page, ["button"], r"(Copy|复制)")
    copy_toast = {"ok": False, "text": ""}
    if copy_btn is not None:
        copy_btn.click()
        copy_toast = wait_for_visible_toast(page)
    checks.append(
        make_check(
            "T4-04",
            "F5,F6,F7,F9",
            "tier4",
            tab_switch_ok
            and zh_pat
            and tree_ok
            and copy_toast["ok"]
            and len(monitor.all_csp_violations()) == 0,
            f"tabs={tab_switch_ok} zh={zh_pat} tree={tree_ok} toast={copy_toast}",
        )
    )

    # T4-05-explorer: /registry explorer (62 items, filter/select/tabs)
    page.goto(f"{base_url}/registry", wait_until="networkidle")
    set_language(page, "en")
    reg_json = page.evaluate(
        "async () => { const r = await fetch('/r/registry.json'); return r.ok ? await r.json() : null; }"
    )
    reg_tabs = page.get_by_role("tab")
    reg_tab_ok = True
    if reg_tabs.count() >= 2:
        reg_tabs.nth(1).click()
        page.wait_for_timeout(80)
        reg_tab_ok = len(monitor.page_errors) == 0
    checks.append(
        make_check(
            "T4-05-explorer",
            "F6,F7,F9",
            "tier4",
            bool(reg_json and len(reg_json.get("items", [])) == registry_count)
            and reg_tab_ok
            and len(monitor.all_csp_violations()) == 0,
            f"/registry items={len(reg_json.get('items', [])) if reg_json else 0}/{registry_count} tabs={reg_tab_ok}",
        )
    )

    # T4-06: Full 5 routes x 2 locales x 2 themes x 4 viewports audit + 40 full-page PNG screenshots
    route_slugs = [
        (rt, "home" if rt == "/" else rt.lstrip("/")) for rt in routes
    ]
    matrix_ok = True
    matrix_errs = []
    for rt, slug in route_slugs:
        for lang in ("en", "zh-CN"):
            for theme in ("light", "dark"):
                for w, h in [(375, 812), (768, 1024), (1024, 768), (1440, 900)]:
                    page.set_viewport_size({"width": w, "height": h})
                    page.goto(f"{base_url}{rt}", wait_until="networkidle")
                    l_ok = set_language(page, lang)
                    t_ok = set_theme(page, theme)
                    page.wait_for_timeout(60)
                    dom = audit_dom(page)
                    lang_match = (
                        dom["lang"].lower().startswith("zh")
                        if lang == "zh-CN"
                        else dom["lang"].lower().startswith("en")
                    )
                    if (
                        not l_ok
                        or not t_ok
                        or not lang_match
                        or dom["leakPatterns"]
                        or dom["overflow"]
                        or dom["h1Count"] != 1
                        or dom["minFontSize"] < 11
                    ):
                        matrix_ok = False
                        matrix_errs.append(
                            f"{rt}/{lang}/{theme}@{w}: l={l_ok} t={t_ok} lang={dom['lang']} "
                            f"ovf={dom['overflow']} h1={dom['h1Count']} fs={dom['minFontSize']}"
                        )
                    if screenshot_dir and w in (375, 1440):
                        fname = f"{slug}-{lang}-{theme}-{w}x{h}.png"
                        page.screenshot(
                            path=os.path.join(screenshot_dir, fname), full_page=True
                        )
    checks.append(
        make_check(
            "T4-06",
            "F1,F2,F3,F4,F5,F6,F7,F8,F9,F10",
            "tier4",
            matrix_ok and len(monitor.all_csp_violations()) == 0,
            f"Full {len(route_slugs)}x2x2x4 audit clean"
            if matrix_ok
            else "; ".join(matrix_errs[:6]),
        )
    )

    # T4-07-system: System-Auto Dark + crimson optical accent
    page.set_viewport_size({"width": 1440, "height": 900})
    page.emulate_media(color_scheme="dark")
    page.goto(f"{base_url}/", wait_until="networkidle")
    t_sys = set_theme(page, "system")
    a_cri = set_accent(page, "crimson")
    sys_vars = read_vars(page, ["--ol-color-bg", "--ol-color-accent-solid"])
    page.emulate_media(color_scheme="light")
    checks.append(
        make_check(
            "T4-07-system",
            "F3,F5,F8",
            "tier4",
            t_sys
            and a_cri
            and normalize_hex(sys_vars["--ol-color-bg"]) == exp("dark:crimson", "--ol-color-bg")
            and normalize_hex(sys_vars["--ol-color-accent-solid"]) == exp("dark:crimson", "--ol-color-accent-solid"),
            f"System-auto dark crimson vars={sys_vars} sys={t_sys} crimson={a_cri}",
        )
    )

    # T4-08-benchmark: /benchmark Gold Reference Slice End-to-End Walkthrough + Light/Dark screenshots
    bm_res = _run_benchmark_checks(
        page,
        monitor,
        base_url,
        benchmark_route=benchmark_route,
        screenshot_dir=screenshot_dir,
    )
    checks.append(
        make_check(
            "T4-08-benchmark",
            "F9,F10",
            "tier4",
            bm_res["darkOk"] and bm_res["lightOk"] and bm_res["controlsOk"],
            f"/benchmark Gold Reference Slice walkthrough: {bm_res['detail']}",
        )
    )

    return {
        "ok": all(c["passed"] for c in checks) and monitor.is_runtime_clean(),
        "suite": "tier4_journeys",
        "checks": checks,
        "cspViolations": monitor.all_csp_violations(),
        "consoleErrors": monitor.console_errors,
        "pageErrors": monitor.page_errors,
        "failedRequests": monitor.failed_requests,
        "httpErrors": monitor.http_errors,
        "externalRequests": monitor.external_requests,
    }


def run_consumer_csp(
    page: Page, monitor: PageMonitor, payload: dict[str, Any]
) -> dict[str, Any]:
    base_url = payload["baseUrl"].rstrip("/")
    expect_dialog = payload.get("expectDialog", True)
    exercise_optical = bool(payload.get("exerciseOpticalPrimitives", False))
    exercise_all_classic = bool(payload.get("exerciseAllClassic", False))
    exp_cobalt_light = payload.get("expectedCobaltLight") or {}
    exp_cobalt_dark = payload.get("expectedCobaltDark") or {}
    exp_iris_dark = payload.get("expectedIrisDark") or {}
    checks: list[dict[str, Any]] = []
    monitor.reset_events()
    page.set_viewport_size({"width": 1280, "height": 800})
    resp = page.goto(f"{base_url}/", wait_until="networkidle")
    btn = page.get_by_role("button").first
    btn_bg = (
        btn.evaluate("el => getComputedStyle(el).backgroundColor")
        if btn.count() > 0
        else ""
    )
    accent_solid = read_vars(page, ["--ol-color-accent-solid"])[
        "--ol-color-accent-solid"
    ]

    concentric_probe = page.evaluate(
        """() => {
          const p = document.querySelector('.ol-concentric-parent');
          const c = document.querySelector('.ol-concentric-child');
          if (!p || !c) return null;
          return {
            outer: parseFloat(getComputedStyle(p).borderTopLeftRadius) || 0,
            inner: parseFloat(getComputedStyle(c).borderTopLeftRadius) || 0,
          };
        }"""
    )
    concentric_ok = (
        concentric_probe is not None
        and abs(concentric_probe["outer"] - 16) <= 0.75
        and abs(concentric_probe["inner"] - 4) <= 0.75
    )

    dialog_ok = not expect_dialog
    dialog_closed_on_escape = not expect_dialog
    open_btn = page.get_by_role("button", name=re.compile(r"Open Dialog", re.I))
    if expect_dialog and open_btn.count() > 0:
        open_btn.first.click()
        page.wait_for_timeout(150)
        dlg = page.get_by_role("dialog")
        dialog_ok = dlg.count() > 0 and dlg.first.is_visible()
        if dialog_ok:
            page.keyboard.press("Escape")
            dialog_closed_on_escape = _wait_dialogs_closed(page)

    # Toggle dark + cobalt, then dark + iris in consumer DOM
    page.evaluate(
        """() => {
          const r = document.documentElement;
          r.setAttribute('data-theme', 'dark');
          r.setAttribute('data-accent', 'cobalt');
        }"""
    )
    dark_cobalt = read_vars(page, ["--ol-color-bg", "--ol-color-accent-solid"])
    page.evaluate(
        "() => document.documentElement.setAttribute('data-accent', 'iris')"
    )
    dark_iris = read_vars(page, ["--ol-color-bg", "--ol-color-accent-solid"])
    csp = monitor.read_csp()

    exp_c_light_solid = normalize_hex(exp_cobalt_light.get("--ol-color-accent-solid", ""))
    exp_c_dark_bg = normalize_hex(exp_cobalt_dark.get("--ol-color-bg", ""))
    exp_c_dark_solid = normalize_hex(exp_cobalt_dark.get("--ol-color-accent-solid", ""))
    exp_i_dark_solid = normalize_hex(exp_iris_dark.get("--ol-color-accent-solid", ""))

    dark_ok = (
        (exp_c_dark_bg is None or normalize_hex(dark_cobalt["--ol-color-bg"]) == exp_c_dark_bg)
        and (exp_c_dark_solid is None or normalize_hex(dark_cobalt["--ol-color-accent-solid"]) == exp_c_dark_solid)
        and (exp_i_dark_solid is None or normalize_hex(dark_iris["--ol-color-accent-solid"]) == exp_i_dark_solid)
        and normalize_hex(dark_cobalt["--ol-color-accent-solid"]) != normalize_hex(dark_iris["--ol-color-accent-solid"])
    )

    optical_ok = True
    optical_detail = "skipped"
    if exercise_optical:
        opt_mounted = page.locator('[data-ol-optical-consumer="1"]').count() > 0
        opt_slider = page.locator('[role="slider"]')
        opt_slider_ok = False
        if opt_slider.count() > 0:
            before_v = opt_slider.first.get_attribute("aria-valuenow")
            opt_slider.first.focus()
            page.keyboard.press("ArrowRight")
            page.wait_for_timeout(60)
            after_v = opt_slider.first.get_attribute("aria-valuenow")
            opt_slider_ok = before_v != after_v
        opt_radios = page.locator('[data-ol-optical-consumer="1"] [role="radio"]')
        opt_tabs_ok = False
        if opt_radios.count() >= 2:
            opt_radios.nth(1).click()
            page.wait_for_timeout(60)
            opt_tabs_ok = opt_radios.nth(1).get_attribute("aria-checked") == "true"
        else:
            opt_tabs = page.locator('[data-ol-optical-consumer="1"] [role="tab"]')
            if opt_tabs.count() >= 2:
                opt_tabs.nth(1).click()
                page.wait_for_timeout(60)
                opt_tabs_ok = opt_tabs.nth(1).get_attribute("aria-selected") == "true"
        opt_sw = page.locator('[data-ol-optical-consumer="1"] [role="switch"]')
        opt_sw_ok = False
        if opt_sw.count() > 0:
            sw_before = opt_sw.first.get_attribute("aria-checked")
            opt_sw.first.click()
            page.wait_for_timeout(60)
            opt_sw_ok = opt_sw.first.get_attribute("aria-checked") != sw_before
        opt_canvas_ok = page.locator('[data-ol-optical-consumer="1"] canvas').count() > 0
        csp = monitor.read_csp()
        optical_ok = (
            opt_mounted
            and opt_slider_ok
            and opt_tabs_ok
            and opt_sw_ok
            and opt_canvas_ok
        )
        optical_detail = f"mounted={opt_mounted} slider={opt_slider_ok} tabs={opt_tabs_ok} switch={opt_sw_ok} canvas={opt_canvas_ok}"

    classic_ok = True
    classic_detail = "skipped"
    if exercise_all_classic:
        widget_probe = page.evaluate(
            """() => {
              const expected = [
                'utils', 'theme-bridge', 'badge', 'status-pill', 'drawer-trigger',
                'palette-trigger', 'toast-trigger', 'tooltip', 'popover', 'menu',
                'select', 'switch', 'tabs', 'stat-card', 'heartbeat-bar',
                'card-bundle', 'chart-bridge', 'field', 'data-table', 'tree',
              ];
              const missing = [];
              const zeroBoxes = [];
              for (const id of expected) {
                const el = document.querySelector(`[data-ol-classic-widget="${id}"]`);
                if (!el) {
                  missing.push(id);
                  continue;
                }
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) {
                  zeroBoxes.push(id);
                }
              }
              const chartCanvas = document.querySelector('[data-ol-classic-widget="chart-bridge"] canvas');
              const chartOk = Boolean(chartCanvas && chartCanvas.width > 0 && chartCanvas.height > 0);
              return {
                mounted: Boolean(document.querySelector('[data-ol-classic-consumer="1"]')),
                count: expected.length - missing.length,
                missing,
                zeroBoxes,
                chartOk,
              };
            }"""
        )
        # Smoke-open Drawer, Popover, Menu, Select, Tabs, Switch, Toast, CommandPalette
        page.get_by_role("button", name="Open Drawer").click()
        page.wait_for_timeout(120)
        c_drawer = page.get_by_role("dialog").is_visible()
        page.keyboard.press("Escape")
        _wait_dialogs_closed(page)

        page.get_by_role("button", name="Open Popover").click()
        page.wait_for_timeout(80)
        c_popover = page.get_by_text("Popover Details").is_visible()
        page.keyboard.press("Escape")
        page.wait_for_timeout(80)

        page.get_by_role("button", name="Open Menu").click()
        page.wait_for_timeout(80)
        c_menu = page.get_by_role("menuitem", name="Inspect").is_visible()
        page.keyboard.press("Escape")
        page.wait_for_timeout(80)

        page.get_by_role("combobox", name="Region").click()
        page.wait_for_timeout(80)
        page.get_by_role("option", name="eu-west-1").click()
        page.wait_for_timeout(80)
        c_select = "eu-west-1" in (page.get_by_role("combobox", name="Region").inner_text() or "")

        page.get_by_role("tab", name="Metrics").click()
        page.wait_for_timeout(60)
        c_tabs = page.get_by_text("Metrics Panel").is_visible()

        c_sw_el = page.get_by_role("switch", name="Maintenance mode")
        c_sw_before = c_sw_el.get_attribute("aria-checked")
        c_sw_el.click()
        page.wait_for_timeout(60)
        c_switch = c_sw_el.get_attribute("aria-checked") != c_sw_before

        page.get_by_role("button", name="Trigger Toast").click()
        page.wait_for_timeout(100)
        c_toast = page.get_by_role("status").filter(has_text="Saved snapshot").is_visible()

        page.get_by_role("button", name="Open Palette").click()
        page.wait_for_timeout(100)
        c_palette = page.get_by_role("option", name="Inspect Cluster").is_visible()
        page.keyboard.press("Escape")
        _wait_dialogs_closed(page)

        csp = monitor.read_csp()
        classic_ok = (
            widget_probe["mounted"]
            and len(widget_probe["missing"]) == 0
            and len(widget_probe["zeroBoxes"]) == 0
            and widget_probe["chartOk"]
            and c_drawer
            and c_popover
            and c_menu
            and c_select
            and c_tabs
            and c_switch
            and c_toast
            and c_palette
        )
        classic_detail = (
            f"widgets={widget_probe['count']}/20 missing={widget_probe['missing']} "
            f"zeroBoxes={widget_probe['zeroBoxes']} chart={widget_probe['chartOk']} "
            f"drawer={c_drawer} pop={c_popover} menu={c_menu} sel={c_select} "
            f"tabs={c_tabs} sw={c_switch} toast={c_toast} pal={c_palette}"
        )

    ok = (
        resp is not None
        and resp.status == 200
        and normalize_hex(btn_bg) == normalize_hex(accent_solid)
        and (exp_c_light_solid is None or normalize_hex(accent_solid) == exp_c_light_solid)
        and concentric_ok
        and dialog_ok
        and dialog_closed_on_escape
        and dark_ok
        and optical_ok
        and classic_ok
        and len(csp.get("violations", [])) == 0
        and csp.get("styleTags", 0) == 0
        and len(monitor.console_errors) == 0
        and len(monitor.page_errors) == 0
    )
    checks.append(
        make_check(
            "consumer_csp",
            "F6",
            "tier1",
            ok,
            f"status={resp.status if resp else 0} btnBg={btn_bg} concentric={concentric_probe} "
            f"dialog={dialog_ok} escapeClose={dialog_closed_on_escape} darkCobalt={dark_cobalt} "
            f"darkIris={dark_iris} optical=({optical_detail}) classic=({classic_detail}) styleTags={csp.get('styleTags', -1)} csp={len(csp.get('violations', []))}",
            {
                "dialogOk": dialog_ok,
                "dialogClosedOnEscape": dialog_closed_on_escape,
                "concentricOk": concentric_ok,
                "darkOk": dark_ok,
                "opticalOk": optical_ok,
                "classicOk": classic_ok,
                "styleTags": csp.get("styleTags", -1),
                "cspCount": len(csp.get("violations", [])),
            },
        )
    )
    return {
        "ok": ok,
        "suite": "consumer_csp",
        "checks": checks,
        "cspViolations": csp.get("violations", []),
        "consoleErrors": monitor.console_errors,
        "pageErrors": monitor.page_errors,
        "failedRequests": monitor.failed_requests,
        "httpErrors": monitor.http_errors,
        "externalRequests": monitor.external_requests,
    }


def main() -> int:
    raw = sys.stdin.read()
    try:
        payload = json.loads(raw) if raw.strip() else {}
    except json.JSONDecodeError as exc:
        print(
            json.dumps(
                {
                    "ok": False,
                    "suite": "unknown",
                    "checks": [],
                    "cspViolations": [],
                    "consoleErrors": [],
                    "pageErrors": [],
                    "failedRequests": [],
                    "externalRequests": [],
                    "error": f"Invalid JSON stdin: {exc}",
                }
            )
        )
        return 2

    suite = payload.get("suite", "")
    handlers = {
        "self_test": run_self_test,
        "tier1_tokens": run_tier1_tokens,
        "tier1_ui_vp": run_tier1_ui_vp,
        "tier1_showcase": run_tier1_showcase,
        "tier2_boundaries": run_tier2_boundaries,
        "tier3_matrix": run_tier3_matrix,
        "tier4_journeys": run_tier4_journeys,
        "consumer_csp": run_consumer_csp,
    }
    handler = handlers.get(suite)
    if handler is None:
        print(
            json.dumps(
                {
                    "ok": False,
                    "suite": suite,
                    "checks": [],
                    "cspViolations": [],
                    "consoleErrors": [],
                    "pageErrors": [],
                    "failedRequests": [],
                    "externalRequests": [],
                    "error": f"Unknown suite: {suite}",
                }
            )
        )
        return 2

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            monitor = PageMonitor(page, allow_404_patterns=payload.get("allow404", []))
            try:
                report = handler(page, monitor, payload)
            except Exception as exc:
                report = {
                    "ok": False,
                    "suite": suite,
                    "checks": [],
                    "cspViolations": monitor.csp_violations,
                    "consoleErrors": monitor.console_errors,
                    "pageErrors": monitor.page_errors,
                    "failedRequests": monitor.failed_requests,
                    "httpErrors": monitor.http_errors,
                    "externalRequests": monitor.external_requests,
                    "error": f"{type(exc).__name__}: {exc}",
                }
            finally:
                context.close()
                browser.close()
    except Exception as exc:
        print(
            json.dumps(
                {
                    "ok": False,
                    "suite": suite,
                    "checks": [],
                    "cspViolations": [],
                    "consoleErrors": [],
                    "pageErrors": [],
                    "failedRequests": [],
                    "externalRequests": [],
                    "error": f"Playwright driver error ({type(exc).__name__}): {exc}",
                }
            )
        )
        return 1

    print(json.dumps(report))
    return 0 if report.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
