import { getThemeById } from '../data/themes';
import { AsciiColorCell, TerminalConfig } from '../types/config';
import { build3DIsoBanner, buildDepthShadowBanner, buildFlatBanner } from './asciiEngine';

function getBannerLines(config: TerminalConfig): string[] {
  if (config.customAsciiArt.length > 0) return config.customAsciiArt;
  if (config.animation3D === 'iso-bevel') return build3DIsoBanner(config.username);
  if (config.animation3D === 'depth-shadow') return buildDepthShadowBanner(config.username);
  return buildFlatBanner(config.username);
}

function escapePy(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function escapeCpp(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function escapeSh(str: string): string {
  return str.replace(/'/g, `'\\''`);
}

/**
 * Run-length encodes a row of RGB ASCII cells into 24-bit TrueColor ANSI string.
 * Emits color change codes only when RGB actually shifts so exported scripts stay compact.
 */
function encodeAnsiColorRow(row: AsciiColorCell[]): string {
  let out = '';
  let lastKey = '';
  for (let i = 0; i < row.length; i++) {
    const cell = row[i];
    if (cell.ch === ' ') {
      if (lastKey !== '') {
        out += '\x1b[0m';
        lastKey = '';
      }
      out += ' ';
      continue;
    }
    const r = Math.min(255, Math.round(cell.r / 8) * 8);
    const g = Math.min(255, Math.round(cell.g / 8) * 8);
    const b = Math.min(255, Math.round(cell.b / 8) * 8);

    const hasBg =
      cell.bgR !== undefined && cell.bgG !== undefined && cell.bgB !== undefined;

    if (hasBg) {
      const br = Math.min(255, Math.round(cell.bgR! / 8) * 8);
      const bg = Math.min(255, Math.round(cell.bgG! / 8) * 8);
      const bb = Math.min(255, Math.round(cell.bgB! / 8) * 8);
      const key = `${r};${g};${b}|${br};${bg};${bb}`;
      if (key !== lastKey) {
        out += `\x1b[38;2;${r};${g};${b};48;2;${br};${bg};${bb}m`;
        lastKey = key;
      }
    } else {
      const key = `${r};${g};${b}`;
      if (key !== lastKey) {
        out += `\x1b[38;2;${key}m`;
        lastKey = key;
      }
    }
    out += cell.ch;
  }
  if (lastKey !== '') out += '\x1b[0m';
  return out;
}

function toPrintableEscapes(raw: string): string {
  return raw.replace(/\x1b/g, '\\033');
}

function getHasColorArt(config: TerminalConfig): boolean {
  return (
    config.asciiColorMode &&
    Array.isArray(config.customAsciiColorRows) &&
    config.customAsciiColorRows.length > 0
  );
}

/**
 * Generates a standalone Python 3 terminal startup & 3D/1D animation script (.py)
 */
export function generatePythonScript(config: TerminalConfig): string {
  const theme = getThemeById(config.defaultThemeId);
  const useColorArt = getHasColorArt(config);
  const art = useColorArt
    ? config.customAsciiColorRows.map((row) => toPrintableEscapes(encodeAnsiColorRow(row)))
    : getBannerLines(config);
  const artList = art.map((l) => `    "${escapePy(l)}"`).join(',\n');
  const customDict = config.customFields
    .map((f) => `    ("${escapePy(f.label)}", "${escapePy(f.value)}")`)
    .join(',\n');

  return `#!/usr/bin/env python3
# =====================================================================
#  TermForge Python Terminal Theme — ${config.username}
#  Works on: Termux · Linux · Kali Linux · Windows · macOS (Zero deps!)
#  Includes: ${useColorArt ? 'TrueColor ANSI Picture Art' : '# ASCII / Banner Art'} + Battery + 3D/1D FX
#  Run: python3 termforge_${(config.username || 'user').toLowerCase().replace(/[^a-z0-9]/g, '')}.py
# =====================================================================
import math
import os
import platform
import shutil
import subprocess
import sys
import time

USERNAME = "${escapePy(config.username)}"
THEME_NAME = "${escapePy(theme.name)}"
PROMPT_SYM = "${escapePy(config.promptSymbol)}"
WATERMARK = "${escapePy(config.showWatermark ? config.watermark : '')}"
ANIM_3D = "${config.animation3D}"
ANIM_1D = "${config.animation1D}"
DELAY = ${config.animationSpeed === 'instant' ? '0.0' : config.animationSpeed === 'fast' ? '0.015' : '0.04'}
USE_COLOR_ART = ${useColorArt ? 'True' : 'False'}

PRIMARY = "\\033[${theme.ansiPrimary}m"
SECONDARY = "\\033[${theme.ansiSecondary}m"
ACCENT = "\\033[${theme.ansiAccent}m"
MUTED = "\\033[90m"
RESET = "\\033[0m"

ART = [
${artList}
]

CUSTOM_FIELDS = [
${customDict}
]

def clear():
    os.system("cls" if os.name == "nt" else "clear")

def get_battery():
    try:
        if shutil.which("termux-battery-status"):
            import json
            data = json.loads(subprocess.check_output(["termux-battery-status"], text=True, timeout=2))
            pct = int(data.get("percentage", 0))
            st = data.get("status", "UNKNOWN")
        elif os.path.isdir("/sys/class/power_supply"):
            bats = [d for d in os.listdir("/sys/class/power_supply") if d.startswith("BAT")]
            if not bats:
                return "Desktop (No Battery)"
            base = os.path.join("/sys/class/power_supply", bats[0])
            pct = int(open(os.path.join(base, "capacity")).read().strip())
            st = open(os.path.join(base, "status")).read().strip()
        elif os.name == "nt":
            out = subprocess.check_output(
                ["powershell", "-NoProfile", "-Command", "(Get-CimInstance Win32_Battery).EstimatedChargeRemaining"],
                text=True, timeout=3
            ).strip()
            pct = int(out) if out.isdigit() else 0
            st = "Battery"
        elif shutil.which("pmset"):
            out = subprocess.check_output(["pmset", "-g", "batt"], text=True, timeout=2)
            import re
            m = re.search(r"(\\d+)%", out)
            pct = int(m.group(1)) if m else 0
            st = "Charging" if "AC Power" in out else "Discharging"
        else:
            return "Unavailable"
        filled = max(0, min(10, pct // 10))
        bar = "█" * filled + "░" * (10 - filled)
        return f"[{bar}] {pct}% ({st})"
    except Exception:
        return "Unavailable"

def render_wave(width=46):
    levels = " ▁▂▃▄▅▆▇█"
    frames = 1 if DELAY == 0 else 8
    for f in range(frames):
        line = ""
        for i in range(width):
            v = (math.sin(i * 0.34 + f * 0.6) + math.cos(i * 0.16 - f * 0.4) + 2) / 4
            line += levels[min(len(levels) - 1, int(v * len(levels)))]
        sys.stdout.write(f"\\r  {ACCENT}{line}{RESET}")
        sys.stdout.flush()
        if frames > 1:
            time.sleep(0.05)
    print()

def render_cube(frames=14):
    w, h = 32, 9
    verts = [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
    edges = [(0,1),(1,2),(2,3),(3,0),(4,5),(5,6),(6,7),(7,4),(0,4),(1,5),(2,6),(3,7)]
    depth = ".:▒▓█"
    total = 1 if DELAY == 0 else frames
    for f in range(total):
        ax, ay = 0.5 + f * 0.16, 0.3 + f * 0.24
        cx, sx = math.cos(ax), math.sin(ax)
        cy, sy = math.cos(ay), math.sin(ay)
        grid = [[" "] * w for _ in range(h)]
        zbuf = [[-999.0] * w for _ in range(h)]
        proj = []
        for x, y, z in verts:
            x1, z1 = x * cy - z * sy, x * sy + z * cy
            y2, z2 = y * cx - z1 * sx, y * sx + z1 * cx + 3.8
            sc = 1.0 / z2
            proj.append((round(w / 2 + x1 * sc * w * 0.66), round(h / 2 + y2 * sc * h * 0.9), z2))
        for a, b in edges:
            p1, p2 = proj[a], proj[b]
            for s in range(18):
                t = s / 17.0
                px = round(p1[0] + (p2[0] - p1[0]) * t)
                py = round(p1[1] + (p2[1] - p1[1]) * t)
                pz = p1[2] + (p2[2] - p1[2]) * t
                if 0 <= px < w and 0 <= py < h and -pz > zbuf[py][px]:
                    zbuf[py][px] = -pz
                    idx = min(4, max(0, int(((5.4 - pz) / 2.8) * 5)))
                    grid[py][px] = "◆" if s in (0, 17) else depth[idx]
        if f > 0:
            sys.stdout.write(f"\\033[{h}A")
        for row in grid:
            print(f"  {PRIMARY}{''.join(row)}{RESET}")
        if total > 1:
            time.sleep(0.06)

def show_info():
    rows = [("user", USERNAME)]
    ${config.infoModules.battery ? 'rows.append(("battery", get_battery()))' : ''}
    ${config.infoModules.os ? 'rows.append(("os", f"{platform.system()} {platform.release()}"))' : ''}
    ${config.infoModules.cpu ? 'rows.append(("cpu", f"{platform.machine()} ({os.cpu_count() or 1} cores)"))' : ''}
    ${config.infoModules.shell ? 'rows.append(("python", platform.python_version()))' : ''}
    ${config.infoModules.storage ? 'try:\n        du = shutil.disk_usage(os.path.expanduser("~"))\n        rows.append(("storage", f"{du.used // (1024**3)}G / {du.total // (1024**3)}G"))\n    except Exception:\n        pass' : ''}
    rows.extend(CUSTOM_FIELDS)
    print()
    for k, v in rows:
        print(f"  {MUTED}{k:<10}{RESET} {v}")
    print()

def main():
    clear()
    if ANIM_3D == "wire-cube":
        render_cube()
        print()
    for i, line in enumerate(ART):
        if USE_COLOR_ART:
            print(line + RESET)
        else:
            col = PRIMARY if i < len(ART) // 2 else SECONDARY
            print(f"{col}{line}{RESET}")
        if DELAY > 0:
            time.sleep(DELAY)
    print(f"\\n  {PRIMARY}[ {THEME_NAME} ]{RESET}  {MUTED}User: {USERNAME} · Symbol: {PROMPT_SYM}{RESET}")
    if ANIM_1D == "plasma-wave":
        render_wave()
    elif ANIM_1D == "progress-bar":
        print(f"  {ACCENT}Initializing [████████████████████] 100%{RESET}")
    show_info()
    if WATERMARK:
        print(f"  {MUTED}{WATERMARK}{RESET}\\n")

if __name__ == "__main__":
    main()
`;
}

/**
 * Generates a standalone C++17 terminal renderer & startup banner (.cpp)
 */
export function generateStandaloneCpp(config: TerminalConfig): string {
  const theme = getThemeById(config.defaultThemeId);
  const useColorArt = getHasColorArt(config);
  const art = useColorArt
    ? config.customAsciiColorRows.map((row) => toPrintableEscapes(encodeAnsiColorRow(row)))
    : getBannerLines(config);
  const artLines = art.map((l) => `    "${escapeCpp(l)}"`).join(',\n');
  const customBlock = config.customFields
    .map((f) => `    std::printf("  \\033[90m%-10s\\033[0m %s\\n", "${escapeCpp(f.label)}", "${escapeCpp(f.value)}");`)
    .join('\n');

  return `// =====================================================================
//  TermForge Standalone C++17 Renderer — ${config.username}
//  Compile: g++ -O3 -std=c++17 termforge.cpp -o termforge && ./termforge
//  Termux:  clang++ -O3 -std=c++17 termforge.cpp -o termforge && ./termforge
// =====================================================================
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <string>
#include <thread>
#include <vector>

static const char *ART[] = {
${artLines}
};
static const int ART_ROWS = ${art.length};
static const int DELAY_MS = ${config.animationSpeed === 'instant' ? 0 : config.animationSpeed === 'fast' ? 14 : 38};
static const bool USE_COLOR_ART = ${useColorArt ? 'true' : 'false'};

static void sleep_ms(int ms) {
    if (ms > 0) std::this_thread::sleep_for(std::chrono::milliseconds(ms));
}

int main() {
    std::printf("\\033[H\\033[2J\\033[3J");
    for (int i = 0; i < ART_ROWS; ++i) {
        if (USE_COLOR_ART) {
            std::printf("%s\\033[0m\\n", ART[i]);
        } else {
            const char *col = (i < ART_ROWS / 2) ? "${theme.ansiPrimary}" : "${theme.ansiSecondary}";
            std::printf("\\033[%sm%s\\033[0m\\n", col, ART[i]);
        }
        std::fflush(stdout);
        sleep_ms(DELAY_MS);
    }

    std::printf("\\n  \\033[${theme.ansiPrimary}m[ %s ]\\033[0m  \\033[90m%s %s\\033[0m\\n", "${escapeCpp(theme.name)}", "${escapeCpp(config.username)}", "${escapeCpp(config.promptSymbol)}");
    std::printf("  \\033[${theme.ansiAccent}m▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█\\033[0m\\n\\n");
    std::printf("  \\033[90m%-10s\\033[0m %s\\n", "user", "${escapeCpp(config.username)}");
    std::printf("  \\033[90m%-10s\\033[0m %s\\n", "theme", "${escapeCpp(theme.name)}");
${customBlock}
    ${config.showWatermark && config.watermark ? `std::printf("\\n  \\033[90m%s\\033[0m\\n", "${escapeCpp(config.watermark)}");` : ''}
    std::printf("\\n");
    return 0;
}
`;
}

/**
 * Generates a compact standalone Bash startup script (.sh) embedding monochrome or TrueColor ANSI art
 */
export function generateStandaloneSh(config: TerminalConfig): string {
  const theme = getThemeById(config.defaultThemeId);
  const useColorArt = getHasColorArt(config);
  const art = useColorArt
    ? config.customAsciiColorRows.map((row) => toPrintableEscapes(encodeAnsiColorRow(row)))
    : getBannerLines(config);
  const artLines = art.map((l) => `  '${escapeSh(l)}'`).join('\n');
  const customLines = config.customFields
    .map((f) => `printf '  \\033[90m%-10s\\033[0m %s\\n' '${escapeSh(f.label)}' '${escapeSh(f.value)}'`)
    .join('\n');

  return `#!/usr/bin/env bash
# =====================================================================
#  TermForge Standalone Shell Banner — ${config.username}
#  Includes: ${useColorArt ? 'TrueColor ANSI Picture Art' : '# ASCII / Banner Art'} + Battery + System Info
#  Run directly or add to ~/.bashrc / ~/.zshrc: bash termforge.sh
# =====================================================================
printf '\\033[H\\033[2J\\033[3J'

ART=(
${artLines}
)

${useColorArt ? `for line in "\${ART[@]}"; do
  printf '%b\\033[0m\\n' "$line"
done` : `i=0
total=\${#ART[@]}
for line in "\${ART[@]}"; do
  if (( i < total / 2 )); then
    printf '\\033[${theme.ansiPrimary}m%s\\033[0m\\n' "$line"
  else
    printf '\\033[${theme.ansiSecondary}m%s\\033[0m\\n' "$line"
  fi
  i=$((i + 1))
done`}

printf '\\n  \\033[${theme.ansiPrimary}m[ %s ]\\033[0m  \\033[90m%s %s\\033[0m\\n' '${escapeSh(theme.name)}' '${escapeSh(config.username)}' '${escapeSh(config.promptSymbol)}'
printf '  \\033[${theme.ansiAccent}m▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█\\033[0m\\n\\n'
printf '  \\033[90m%-10s\\033[0m %s\\n' 'user' '${escapeSh(config.username)}'
${config.infoModules.battery ? `
if command -v termux-battery-status >/dev/null 2>&1; then
  pct=$(termux-battery-status 2>/dev/null | awk -F: '/"percentage"/{gsub(/[^0-9]/,"",$2); print $2; exit}')
  [ -n "$pct" ] && printf '  \\033[90m%-10s\\033[0m %s%%\\n' 'battery' "$pct"
elif [ -r /sys/class/power_supply/BAT0/capacity ]; then
  printf '  \\033[90m%-10s\\033[0m %s%%\\n' 'battery' "$(cat /sys/class/power_supply/BAT0/capacity)"
fi` : ''}
${config.infoModules.os ? `printf '  \\033[90m%-10s\\033[0m %s\\n' 'os' "$(uname -sr)"` : ''}
${customLines}
${config.showWatermark && config.watermark ? `printf '\\n  \\033[90m%s\\033[0m\\n' '${escapeSh(config.watermark)}'` : ''}
echo
`;
}

export function triggerTextDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
