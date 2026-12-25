import { DEVICE_OPTIONS, THEMES, getThemeById } from '../data/themes';
import { RepoFile, TerminalConfig, ThemePreset } from '../types/config';
import {
  build3DIsoBanner,
  buildDepthShadowBanner,
  buildFlatBanner,
  renderBatteryBar,
} from './asciiEngine';
import { generatePythonScript, generateStandaloneSh } from './multiFormatExport';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeCppStr(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function escapeShellDouble(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/`/g, '\\`')
    .replace(/\r/g, '')
    .replace(/\n/g, ' ');
}

function escapeShellSingle(str: string): string {
  return str.replace(/'/g, `'\\''`);
}

function escapePsSingle(str: string): string {
  return str.replace(/'/g, `''`);
}

function getEnabledThemes(config: TerminalConfig): ThemePreset[] {
  const list = THEMES.filter((t) => config.enabledThemeIds.includes(t.id));
  return list.length > 0 ? list : [getThemeById(config.defaultThemeId)];
}

function generateBannerSvg(config: TerminalConfig, theme: ThemePreset): string {
  const name = escapeXml(config.username || 'TermForge');
  const tagline = escapeXml(config.tagline || 'Universal multi-OS terminal studio');
  const enabledCount = getEnabledThemes(config).length;
  const watermark = config.showWatermark && config.watermark
    ? escapeXml(config.watermark)
    : `${enabledCount} Themes · 3D &amp; 1D FX`;

  return `<svg width="960" height="240" viewBox="0 0 960 240" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name} Universal Terminal Banner">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="960" y2="240" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${theme.bg}" />
      <stop offset="55%" stop-color="#0b0f17" />
      <stop offset="100%" stop-color="${theme.bg}" />
    </linearGradient>
    <linearGradient id="titleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${theme.primary}">
        <animate attributeName="stop-color" values="${theme.primary};${theme.secondary};${theme.accent};${theme.primary}" dur="6s" repeatCount="indefinite" />
      </stop>
      <stop offset="100%" stop-color="${theme.secondary}">
        <animate attributeName="stop-color" values="${theme.secondary};${theme.accent};${theme.primary};${theme.secondary}" dur="6s" repeatCount="indefinite" />
      </stop>
    </linearGradient>
    <linearGradient id="scanGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${theme.primary}" stop-opacity="0" />
      <stop offset="50%" stop-color="${theme.primary}" stop-opacity="0.85" />
      <stop offset="100%" stop-color="${theme.secondary}" stop-opacity="0" />
    </linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="${theme.primary}" stroke-opacity="0.08" stroke-width="1" />
    </pattern>
  </defs>

  <rect width="960" height="240" rx="14" fill="url(#bgGrad)" />
  <rect width="960" height="240" rx="14" fill="url(#grid)" />
  <rect x="1" y="1" width="958" height="238" rx="13" stroke="${theme.primary}" stroke-opacity="0.28" stroke-width="1" />

  <!-- Subtle animated 1D scanning line -->
  <rect x="0" y="0" width="960" height="2" fill="url(#scanGrad)">
    <animateTransform attributeName="transform" type="translate" values="0,0;0,238;0,0" dur="5.5s" repeatCount="indefinite" />
  </rect>

  <!-- Perspective horizon bars -->
  <g opacity="0.22" stroke="${theme.primary}" stroke-width="1">
    <line x1="80" y1="205" x2="880" y2="205" />
    <line x1="180" y1="216" x2="780" y2="216" opacity="0.7" />
    <line x1="280" y1="226" x2="680" y2="226" opacity="0.4" />
  </g>

  <!-- 3D shadow text layer -->
  <text x="484" y="112" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="60" font-weight="800" letter-spacing="8" fill="${theme.secondary}" opacity="0.28">
    ${name.toUpperCase()}
  </text>
  <text x="482" y="110" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="60" font-weight="800" letter-spacing="8" fill="${theme.primary}" opacity="0.45">
    ${name.toUpperCase()}
  </text>
  <!-- Front face -->
  <text x="480" y="108" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="60" font-weight="800" letter-spacing="8" fill="url(#titleGrad)">
    ${name.toUpperCase()}
  </text>

  <!-- Subtitle -->
  <text x="480" y="148" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="500" fill="${theme.fg}" opacity="0.9">
    ${tagline}
  </text>

  <!-- Metadata footer line -->
  <text x="480" y="182" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" fill="${theme.accent}" opacity="0.88">
    TERMUX · LINUX · KALI · WINDOWS · MACOS  |  ${enabledCount} THEMES  |  ${watermark}
  </text>

  <!-- Animated side corner brackets -->
  <path d="M 28 48 L 28 28 L 52 28" stroke="${theme.primary}" stroke-width="2" fill="none" opacity="0.7" />
  <path d="M 932 48 L 932 28 L 908 28" stroke="${theme.primary}" stroke-width="2" fill="none" opacity="0.7" />
  <path d="M 28 192 L 28 212 L 52 212" stroke="${theme.secondary}" stroke-width="2" fill="none" opacity="0.7" />
  <path d="M 932 192 L 932 212 L 908 212" stroke="${theme.secondary}" stroke-width="2" fill="none" opacity="0.7" />
</svg>`;
}

function generateDemoSvg(config: TerminalConfig, theme: ThemePreset): string {
  const user = escapeXml(config.username || 'user');
  const sym = escapeXml(config.promptSymbol || '@');
  const batteryStr = escapeXml(renderBatteryBar(config.previewBatteryPercent, config.previewCharging, 10));
  const enabledCount = getEnabledThemes(config).length;

  return `<svg width="960" height="390" viewBox="0 0 960 390" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Animated Terminal Installation Walkthrough">
  <style>
    .line { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13.5px; opacity: 0; animation: fadeIn 0.35s ease forwards; }
    .l1 { animation-delay: 0.2s; }
    .l2 { animation-delay: 0.9s; }
    .l3 { animation-delay: 1.5s; }
    .l4 { animation-delay: 2.0s; }
    .l5 { animation-delay: 2.5s; }
    .l6 { animation-delay: 3.1s; }
    .l7 { animation-delay: 3.8s; }
    .l8 { animation-delay: 4.5s; }
    .l9 { animation-delay: 5.2s; }
    .l10 { animation-delay: 5.8s; }
    .l11 { animation-delay: 6.4s; }
    .cursor { animation: blink 1s step-end infinite; }
    @keyframes fadeIn { to { opacity: 1; } }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
  </style>

  <!-- Window Shell -->
  <rect width="960" height="390" rx="12" fill="${theme.bg}" stroke="${theme.primary}" stroke-opacity="0.32" stroke-width="1" />
  <rect width="960" height="38" rx="12" fill="#12151f" />
  <rect y="26" width="960" height="12" fill="#12151f" />
  <circle cx="22" cy="19" r="5.5" fill="#ff5f57" />
  <circle cx="42" cy="19" r="5.5" fill="#febc2e" />
  <circle cx="62" cy="19" r="5.5" fill="#28c840" />
  <text x="480" y="23" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" fill="#94a3b8">${user}${sym}terminal — bash install.sh</text>

  <!-- Animated Terminal Lines -->
  <text x="28" y="72" class="line l1" fill="${theme.primary}">$ <tspan fill="#4ade80" font-weight="700">git clone</tspan> <tspan fill="#fbbf24">https://github.com/${escapeXml(config.githubUser)}/${escapeXml(config.repoName)}.git</tspan> &amp;&amp; <tspan fill="#4ade80" font-weight="700">bash</tspan> <tspan fill="#fb923c">install.sh</tspan></text>

  <text x="28" y="106" class="line l2" fill="${theme.secondary}" font-weight="700">Select your device platform:</text>
  <text x="44" y="130" class="line l3" fill="${theme.fg}">1) Termux (Android)    2) Linux (Ubuntu/Arch/Fedora)    3) Kali Linux</text>
  <text x="44" y="152" class="line l4" fill="${theme.fg}">4) Windows (PowerShell / WSL)    5) macOS (Homebrew)    0) Auto-detect</text>
  <text x="28" y="178" class="line l5" fill="${theme.accent}">Enter choice [1-5]: <tspan fill="#ffffff" font-weight="700">1</tspan>  →  Custom username: <tspan fill="#ffffff" font-weight="700">${user}</tspan></text>

  <text x="28" y="210" class="line l6" fill="${theme.accent}">[████████████████████] 100%  Compiling C++ fx renderer &amp; ${enabledCount} themes</text>

  <text x="28" y="248" class="line l7" fill="${theme.primary}" font-weight="700">┌──(${user}${sym}termux)-[~/projects]</text>
  <text x="28" y="270" class="line l8" fill="${theme.primary}" font-weight="700">└─$ <tspan fill="#4ade80">sysinfo</tspan></text>

  <text x="44" y="298" class="line l9" fill="${theme.muted}">user     <tspan fill="${theme.fg}">${user}</tspan>          battery  <tspan fill="${theme.accent}">${batteryStr}</tspan></text>
  <text x="44" y="320" class="line l10" fill="${theme.muted}">themes   <tspan fill="${theme.fg}">${enabledCount} installed</tspan>   mode     <tspan fill="${theme.secondary}">${escapeXml(theme.name)} (${escapeXml(theme.code)})</tspan></text>
  <text x="44" y="344" class="line l11" fill="${theme.accent}">Hint: type <tspan fill="#ffffff">h</tspan> (hacker), <tspan fill="#ffffff">d</tspan> (dev), <tspan fill="#ffffff">n</tspan> (normal), or <tspan fill="#ffffff">themes</tspan> to browse all ${enabledCount} styles<tspan class="cursor" fill="${theme.cursor}"> ▋</tspan></text>
</svg>`;
}

function generatePreview3DSvg(config: TerminalConfig, theme: ThemePreset): string {
  const banner = config.animation3D === 'depth-shadow'
    ? buildDepthShadowBanner(config.username)
    : build3DIsoBanner(config.username);

  const linesSvg = banner
    .map((line, idx) => {
      const y = 44 + idx * 18;
      const color = idx < 2 ? theme.primary : idx < 4 ? theme.accent : theme.secondary;
      return `<text x="32" y="${y}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" font-weight="700" xml:space="preserve" fill="${color}">${escapeXml(line)}</text>`;
    })
    .join('\n  ');

  const waveBars = Array.from({ length: 42 }, (_, i) => {
    const x = 32 + i * 21;
    const delay = (i * 0.08).toFixed(2);
    const fill = i % 2 === 0 ? theme.primary : theme.secondary;
    return `<rect x="${x}" y="196" width="12" height="18" rx="3" fill="${fill}" opacity="0.88">
      <animate attributeName="height" values="6;28;10;22;6" dur="2.2s" begin="${delay}s" repeatCount="indefinite" />
      <animate attributeName="y" values="214;192;210;198;214" dur="2.2s" begin="${delay}s" repeatCount="indefinite" />
    </rect>`;
  }).join('\n  ');

  return `<svg width="960" height="246" viewBox="0 0 960 246" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="3D Banner and 1D Wave Preview">
  <rect width="960" height="246" rx="12" fill="${theme.bg}" stroke="${theme.primary}" stroke-opacity="0.28" stroke-width="1" />
  ${linesSvg}
  <line x1="32" y1="176" x2="928" y2="176" stroke="${theme.muted}" stroke-opacity="0.35" stroke-width="1" />
  <text x="32" y="166" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="${theme.muted}">3D MODE: ${escapeXml(config.animation3D.toUpperCase())}   ·   1D MODE: ${escapeXml(config.animation1D.toUpperCase())}   ·   SPEED: ${escapeXml(config.animationSpeed.toUpperCase())}</text>
  ${waveBars}
</svg>`;
}

function generateCppEngine(config: TerminalConfig): string {
  const flat = config.customAsciiArt.length > 0 ? config.customAsciiArt : buildFlatBanner(config.username);
  const iso = config.customAsciiArt.length > 0 ? config.customAsciiArt : build3DIsoBanner(config.username);
  const shadow = config.customAsciiArt.length > 0 ? config.customAsciiArt : buildDepthShadowBanner(config.username);
  const speedDelayMs =
    config.animationSpeed === 'instant' ? 0 : config.animationSpeed === 'fast' ? 12 : 34;

  const flatArr = flat.map((l) => `    "${escapeCppStr(l)}"`).join(',\n');
  const isoArr = iso.map((l) => `    "${escapeCppStr(l)}"`).join(',\n');
  const shadowArr = shadow.map((l) => `    "${escapeCppStr(l)}"`).join(',\n');

  return `// =========================================================================
//  termforge_fx — High-speed C++17 terminal renderer for ${config.username}
//  Supports: 3D isometric banners, depth shadows, rotating 3D wireframe cube,
//  3D depth matrix rain, 1D plasma wave, glitch sweep, progress bar, and
//  Zsh syntax highlighting style table (zero per-keystroke forks).
//
//  Build: clang++ -O3 -std=c++17 -s src/fx.cpp -o ~/.local/bin/termforge_fx
//  Fallback: g++ -O3 -std=c++17 -s src/fx.cpp -o ~/.local/bin/termforge_fx
// =========================================================================

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <ctime>
#include <string>
#include <thread>
#include <vector>

static const char *ART_FLAT[] = {
${flatArr}
};
static const int ART_FLAT_ROWS = ${flat.length};

static const char *ART_ISO[] = {
${isoArr}
};
static const int ART_ISO_ROWS = ${iso.length};

static const char *ART_SHADOW[] = {
${shadowArr}
};
static const int ART_SHADOW_ROWS = ${shadow.length};

static const int DEFAULT_DELAY_MS = ${speedDelayMs};
static char **argv_global = nullptr;

static void emit(const std::string &s) {
    std::fwrite(s.data(), 1, s.size(), stdout);
    std::fflush(stdout);
}

static void pause_ms(int ms) {
    if (ms > 0) {
        std::this_thread::sleep_for(std::chrono::milliseconds(ms));
    }
}

static int term_cols() {
    const char *e = std::getenv("COLUMNS");
    int c = e ? std::atoi(e) : 64;
    if (c < 20) c = 20;
    if (c > 240) c = 240;
    return c;
}

static std::string sgr(const std::string &code) {
    return "\\033[" + code + "m";
}

static void cmd_clear() {
    emit("\\033[H\\033[2J\\033[3J");
}

static void cmd_matrix(int argc) {
    int rows = argc > 2 ? std::atoi(argv_global[2]) : ${config.matrixRows};
    if (rows < 0) rows = 0;
    if (rows > 200) rows = 200;
    std::string dim = argc > 3 ? argv_global[3] : "32";
    std::string bright = argc > 4 ? argv_global[4] : "92";
    const char chars[] = "01ABCDEF$#@%&*+=<>";
    const int n = (int)std::strlen(chars);
    int cols = term_cols();

    std::string out;
    out.reserve((size_t)rows * (cols * 10 + 16));
    for (int r = 0; r < rows; ++r) {
        std::string line;
        for (int c = 0; c < cols; ++c) {
            int roll = std::rand() % 100;
            if (roll < 5) {
                line += sgr("1;" + bright) + chars[std::rand() % n];
            } else if (roll < 15) {
                line += sgr(dim) + chars[std::rand() % n];
            } else if (roll < 21) {
                line += sgr("2;" + dim) + '.';
            } else {
                line += ' ';
            }
        }
        line += "\\033[0m\\n";
        if (DEFAULT_DELAY_MS > 0) {
            emit(line);
            pause_ms(DEFAULT_DELAY_MS);
        } else {
            out += line;
        }
    }
    if (!out.empty()) emit(out);
}

static void cmd_banner(int argc) {
    std::string color = argc > 2 ? argv_global[2] : "1;96";
    std::string out;
    for (int i = 0; i < ART_FLAT_ROWS; ++i) {
        out += sgr(color) + ART_FLAT[i] + "\\033[0m\\n";
    }
    emit(out);
}

static void cmd_banner3d(int argc) {
    std::string mode = argc > 2 ? argv_global[2] : "iso-bevel";
    std::string primary = argc > 3 ? argv_global[3] : "51";
    std::string secondary = argc > 4 ? argv_global[4] : "39";
    const char **lines = (mode == "depth-shadow") ? ART_SHADOW : ART_ISO;
    int count = (mode == "depth-shadow") ? ART_SHADOW_ROWS : ART_ISO_ROWS;

    for (int i = 0; i < count; ++i) {
        std::string row = "\\033[1;38;5;" + (i < count / 2 ? primary : secondary) + "m";
        row += lines[i];
        row += "\\033[0m\\n";
        emit(row);
        if (DEFAULT_DELAY_MS > 0) pause_ms(DEFAULT_DELAY_MS);
    }
}

static void cmd_art(int argc) {
    std::string out;
    for (int i = 0; i < ART_FLAT_ROWS; ++i) {
        std::string shade = (argc > i + 2) ? argv_global[i + 2] : "111";
        out += "\\033[1;38;5;" + shade + "m" + ART_FLAT[i] + "\\033[0m\\n";
    }
    emit(out);
}

static void cmd_cube(int argc) {
    std::string color = argc > 2 ? argv_global[2] : "1;96";
    int frames = argc > 3 ? std::atoi(argv_global[3]) : (DEFAULT_DELAY_MS == 0 ? 1 : 18);
    if (frames < 1) frames = 1;
    if (frames > 120) frames = 120;

    const int W = 34, H = 11;
    const float V[8][3] = {
        {-1,-1,-1},{1,-1,-1},{1,1,-1},{-1,1,-1},
        {-1,-1, 1},{1,-1, 1},{1,1, 1},{-1,1, 1}
    };
    const int E[12][2] = {
        {0,1},{1,2},{2,3},{3,0},{4,5},{5,6},{6,7},{7,4},{0,4},{1,5},{2,6},{3,7}
    };
    const char *depthChars[] = {".", ":", "▒", "▓", "█"};

    for (int f = 0; f < frames; ++f) {
        float ax = 0.55f + f * 0.14f;
        float ay = 0.35f + f * 0.22f;
        float cx = std::cos(ax), sx = std::sin(ax);
        float cy = std::cos(ay), sy = std::sin(ay);
        std::vector<std::vector<float>> zbuf(H, std::vector<float>(W, -999.0f));
        std::vector<std::vector<std::string>> buf(H, std::vector<std::string>(W, " "));

        int px[8], py[8];
        float pz[8];
        for (int i = 0; i < 8; ++i) {
            float x = V[i][0], y = V[i][1], z = V[i][2];
            float x1 = x * cy - z * sy;
            float z1 = x * sy + z * cy;
            float y2 = y * cx - z1 * sx;
            float z2 = y * sx + z1 * cx + 3.8f;
            float sc = 1.0f / z2;
            px[i] = (int)std::lround(W / 2.0f + x1 * sc * W * 0.68f);
            py[i] = (int)std::lround(H / 2.0f + y2 * sc * H * 0.92f);
            pz[i] = z2;
        }
        for (int e = 0; e < 12; ++e) {
            int a = E[e][0], b = E[e][1];
            for (int s = 0; s <= 20; ++s) {
                float t = s / 20.0f;
                int x = (int)std::lround(px[a] + (px[b] - px[a]) * t);
                int y = (int)std::lround(py[a] + (py[b] - py[a]) * t);
                float z = pz[a] + (pz[b] - pz[a]) * t;
                if (x >= 0 && x < W && y >= 0 && y < H && -z > zbuf[y][x]) {
                    zbuf[y][x] = -z;
                    float norm = std::max(0.0f, std::min(1.0f, (5.4f - z) / 2.8f));
                    int ci = std::min(4, (int)(norm * 5.0f));
                    buf[y][x] = (s == 0 || s == 20) ? "◆" : depthChars[ci];
                }
            }
        }
        std::string frame;
        if (frames > 1 && f > 0) frame += "\\033[" + std::to_string(H) + "A";
        for (int r = 0; r < H; ++r) {
            frame += sgr(color) + "  ";
            for (int c = 0; c < W; ++c) frame += buf[r][c];
            frame += "\\033[0m\\n";
        }
        emit(frame);
        if (frames > 1) pause_ms(45);
    }
}

static void cmd_wave(int argc) {
    std::string color = argc > 2 ? argv_global[2] : "96";
    int width = std::min(60, term_cols() - 4);
    const char *levels[] = {" ", "▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"};
    int frames = (DEFAULT_DELAY_MS == 0) ? 1 : 6;
    for (int f = 0; f < frames; ++f) {
        std::string out = "\\r  " + sgr(color);
        for (int i = 0; i < width; ++i) {
            double v = (std::sin(i * 0.34 + f * 0.65) + std::cos(i * 0.16 - f * 0.45) + 2.0) / 4.0;
            int idx = std::max(0, std::min(8, (int)(v * 9.0)));
            out += levels[idx];
        }
        out += "\\033[0m";
        if (f == frames - 1) out += "\\n";
        emit(out);
        if (frames > 1) pause_ms(40);
    }
}

static void cmd_progress(int argc) {
    std::string color = argc > 2 ? argv_global[2] : "32";
    std::string label = argc > 3 ? argv_global[3] : "Loading";
    int steps = (DEFAULT_DELAY_MS == 0) ? 1 : 10;
    for (int s = 1; s <= steps; ++s) {
        int filled = (s * 20) / steps;
        int pct = (s * 100) / steps;
        std::string out = "\\r" + sgr(color) + label;
        if (label.size() < 24) out.append(24 - label.size(), ' ');
        out += " [";
        for (int i = 0; i < 20; ++i) out += (i < filled) ? "█" : "░";
        out += "] " + std::to_string(pct) + "%\\033[0m";
        if (s == steps) out += "\\n";
        emit(out);
        if (steps > 1) pause_ms(DEFAULT_DELAY_MS);
    }
}

static void cmd_type(int argc) {
    std::string color = argc > 2 ? argv_global[2] : "32";
    std::string text = argc > 3 ? argv_global[3] : "";
    if (DEFAULT_DELAY_MS == 0) {
        emit(sgr(color) + text + "\\033[0m\\n");
        return;
    }
    emit(sgr(color));
    for (char ch : text) {
        std::putchar(ch);
        std::fflush(stdout);
        pause_ms(DEFAULT_DELAY_MS > 20 ? 14 : 6);
    }
    emit("\\033[0m\\n");
}

static void cmd_styles() {
    static const char *kv[][2] = {
        {"command", "fg=46,bold"},
        {"builtin", "fg=46,bold"},
        {"alias", "fg=46,bold"},
        {"reserved-word", "fg=46,bold"},
        {"function", "fg=46,bold"},
        {"precommand", "fg=46,bold"},
        {"suffix-alias", "fg=46,bold"},
        {"global-alias", "fg=46,bold"},
        {"arg0", "fg=46,bold"},
        {"unknown-token", "fg=196,bold"},
        {"path", "fg=214"},
        {"path-separator", "fg=214"},
        {"assign", "fg=214"},
        {"single-hyphen-option", "fg=214"},
        {"double-hyphen-option", "fg=214"},
        {"single-quoted-argument", "fg=220"},
        {"double-quoted-argument", "fg=220"},
        {"quoted-string", "fg=220"},
        {"dollar-quoted-argument", "fg=220"},
        {"back-quoted-argument", "fg=220"},
        {"comment", "fg=240"},
        {"default", "none"}
    };
    std::string out = "typeset -gA ZSH_HIGHLIGHT_STYLES\\n";
    for (const auto &p : kv) {
        out += "ZSH_HIGHLIGHT_STYLES[" + std::string(p[0]) + "]='" + p[1] + "'\\n";
    }
    emit(out);
}

int main(int argc, char **argv) {
    argv_global = argv;
    if (argc < 2) return 0;
    std::srand((unsigned)std::time(nullptr) ^ (unsigned)(std::size_t)argv);
    std::string cmd = argv[1];
    if (cmd == "matrix") cmd_matrix(argc);
    else if (cmd == "banner") cmd_banner(argc);
    else if (cmd == "banner3d") cmd_banner3d(argc);
    else if (cmd == "art") cmd_art(argc);
    else if (cmd == "cube") cmd_cube(argc);
    else if (cmd == "wave") cmd_wave(argc);
    else if (cmd == "progress") cmd_progress(argc);
    else if (cmd == "type") cmd_type(argc);
    else if (cmd == "clear") cmd_clear();
    else if (cmd == "styles") cmd_styles();
    else if (cmd == "selftest") emit("termforge_fx OK\\n");
    return 0;
}
`;
}

function generateBashFallback(config: TerminalConfig): string {
  const flat = buildFlatBanner(config.username);
  const iso = build3DIsoBanner(config.username);
  const flatLines = flat.map((l) => `  '${escapeShellSingle(l)}'`).join('\n');
  const isoLines = iso.map((l) => `  '${escapeShellSingle(l)}'`).join('\n');

  return `#!/usr/bin/env bash
# Zero-dependency fallback renderer when clang++/g++ is unavailable
cmd="\${1:-selftest}"
shift || true

ART_FLAT=(
${flatLines}
)
ART_ISO=(
${isoLines}
)

case "$cmd" in
  styles)
    printf '%s\\n' 'typeset -gA ZSH_HIGHLIGHT_STYLES' \\
      "ZSH_HIGHLIGHT_STYLES[command]='fg=46,bold'" \\
      "ZSH_HIGHLIGHT_STYLES[builtin]='fg=46,bold'" \\
      "ZSH_HIGHLIGHT_STYLES[alias]='fg=46,bold'" \\
      "ZSH_HIGHLIGHT_STYLES[reserved-word]='fg=46,bold'" \\
      "ZSH_HIGHLIGHT_STYLES[function]='fg=46,bold'" \\
      "ZSH_HIGHLIGHT_STYLES[precommand]='fg=46,bold'" \\
      "ZSH_HIGHLIGHT_STYLES[arg0]='fg=46,bold'" \\
      "ZSH_HIGHLIGHT_STYLES[unknown-token]='fg=196,bold'" \\
      "ZSH_HIGHLIGHT_STYLES[path]='fg=214'" \\
      "ZSH_HIGHLIGHT_STYLES[assign]='fg=214'" \\
      "ZSH_HIGHLIGHT_STYLES[single-hyphen-option]='fg=214'" \\
      "ZSH_HIGHLIGHT_STYLES[double-hyphen-option]='fg=214'" \\
      "ZSH_HIGHLIGHT_STYLES[single-quoted-argument]='fg=220'" \\
      "ZSH_HIGHLIGHT_STYLES[double-quoted-argument]='fg=220'" \\
      "ZSH_HIGHLIGHT_STYLES[comment]='fg=240'" \\
      "ZSH_HIGHLIGHT_STYLES[default]='none'" ;;
  clear) printf '\\033[H\\033[2J\\033[3J' ;;
  selftest) echo 'termforge_fx OK (bash fallback)' ;;
  type) col="\${1:-32}"; shift; printf '\\033[%sm%s\\033[0m\\n' "$col" "$*" ;;
  banner) col="\${1:-1;96}"; for l in "\${ART_FLAT[@]}"; do printf '\\033[%sm%s\\033[0m\\n' "$col" "$l"; done ;;
  banner3d)
    p="\${2:-51}"; s="\${3:-39}"; i=0
    for l in "\${ART_ISO[@]}"; do
      if (( i < 3 )); then c="$p"; else c="$s"; fi
      printf '\\033[1;38;5;%sm%s\\033[0m\\n' "$c" "$l"
      i=$((i + 1))
    done ;;
  art)
    i=0
    for l in "\${ART_FLAT[@]}"; do
      shade="\${1:-111}"; shift || true
      printf '\\033[1;38;5;%sm%s\\033[0m\\n' "$shade" "$l"
      i=$((i + 1))
    done ;;
  wave)
    col="\${1:-96}"
    printf '  \\033[%sm▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█\\033[0m\\n' "$col" ;;
  cube)
    col="\${1:-96}"
    printf '\\033[%sm%s\\033[0m\\n' "$col" \\
      "      ◆════════════◆" \\
      "     /│           /│" \\
      "    ◆════════════◆ │" \\
      "    │ │          │ │" \\
      "    │ ◆──────────│─◆" \\
      "    │/           │/" \\
      "    ◆════════════◆" ;;
  progress)
    col="\${1:-32}"; shift; lab="$*"
    printf '\\r\\033[%sm%-24s [████████████████████] 100%%\\033[0m\\n' "$col" "$lab" ;;
  matrix)
    rows="\${1:-12}"; dim="\${2:-32}"; bright="\${3:-92}"
    chars='01ABCDEF$#@%&*+=<>'; n=\${#chars}; cols=\${COLUMNS:-56}
    for ((r=0;r<rows;r++)); do
      line=''
      for ((k=0;k<cols;k++)); do
        if (( RANDOM % 100 < 14 )); then
          ch="\${chars:RANDOM%n:1}"
          if (( RANDOM % 3 == 0 )); then line+="\\e[\${bright}m\${ch}"
          else line+="\\e[\${dim}m\${ch}"; fi
        else line+=' '; fi
      done
      printf '%b\\033[0m\\n' "$line"
    done ;;
esac
`;
}

function generateUserConf(config: TerminalConfig): string {
  const customLines = config.customFields
    .map((f) => `${f.label}=${f.value}`)
    .join('\n');

  return `# TermForge User Configuration (edit freely)
USERNAME="${escapeShellDouble(config.username)}"
GITHUB_USER="${escapeShellDouble(config.githubUser)}"
REPO_NAME="${escapeShellDouble(config.repoName)}"
WATERMARK="${escapeShellDouble(config.watermark)}"
SHOW_WATERMARK=${config.showWatermark ? 1 : 0}
PROMPT_SYMBOL="${escapeShellDouble(config.promptSymbol)}"
DEFAULT_THEME="${escapeShellDouble(config.defaultThemeId)}"
ANIM_3D="${config.animation3D}"
ANIM_1D="${config.animation1D}"
ANIM_SPEED="${config.animationSpeed}"
MATRIX_ROWS=${config.matrixRows}
FONT_FAMILY="${config.fontFamily}"
FONT_SIZE=${config.fontSize}
LINE_HEIGHT=${config.lineHeight}
CURSOR_STYLE="${config.cursorStyle}"
WINDOW_CHROME="${config.chromeStyle}"
BORDER_RADIUS=${config.borderRadius}
WINDOW_PADDING=${config.windowPadding}
GREETING=${config.greetingEnabled ? 1 : 0}
ENABLE_SYNTAX=${config.enableSyntaxHighlight ? 1 : 0}
ENABLE_SUGGEST=${config.enableAutosuggest ? 1 : 0}
ENABLE_GIT_DIRTY=${config.enableGitDirty ? 1 : 0}
ENABLE_AMOLED=${config.enableAmoledBlack ? 1 : 0}

# System Information Modules (1=show, 0=hide)
SHOW_BATTERY=${config.infoModules.battery ? 1 : 0}
SHOW_DEVICE=${config.infoModules.device ? 1 : 0}
SHOW_OS=${config.infoModules.os ? 1 : 0}
SHOW_KERNEL=${config.infoModules.kernel ? 1 : 0}
SHOW_SHELL=${config.infoModules.shell ? 1 : 0}
SHOW_CPU=${config.infoModules.cpu ? 1 : 0}
SHOW_MEMORY=${config.infoModules.memory ? 1 : 0}
SHOW_STORAGE=${config.infoModules.storage ? 1 : 0}
SHOW_IP=${config.infoModules.ip ? 1 : 0}
SHOW_UPTIME=${config.infoModules.uptime ? 1 : 0}
SHOW_DATETIME=${config.infoModules.datetime ? 1 : 0}
SHOW_TOOLS=${config.infoModules.tools ? 1 : 0}

# Custom Info Lines (format: key=value)
${customLines || '# role=Developer'}
`;
}

function generateThemesConf(config: TerminalConfig): string {
  const enabled = getEnabledThemes(config);
  const rows = enabled.map(
    (t) =>
      `${t.id}|${t.code}|${t.name}|${t.promptStyle}|${t.bg}|${t.fg}|${t.primary}|${t.secondary}|${t.accent}|${t.cursor}|${t.ansiPrimary}|${t.ansiSecondary}|${t.ansi256Prompt}|${t.ansi256Path}|${t.ansi256Arrow}|${t.artShades.join(',')}|${t.matrixDim}|${t.matrixBright}|${t.oscBg}|${t.oscFg}|${t.oscCursor}`
  );
  return `# TermForge Themes Registry (${enabled.length} themes)
# id|code|name|prompt|bg|fg|primary|secondary|accent|cursor|ansiP|ansiS|p256|path256|arrow256|shades|mDim|mBright|oscBg|oscFg|oscCursor
${rows.join('\n')}
`;
}

function generateZshRuntime(config: TerminalConfig): string {
  const enabled = getEnabledThemes(config);
  const customPrintBlock = config.customFields
    .map((f) => `  tf_kv "${escapeCppStr(f.label)}" "${escapeCppStr(f.value)}"`)
    .join('\n');

  const themeFunctions = enabled
    .map((t) => `${t.code}() { tf_apply_theme "${t.id}" full; }`)
    .join('\n');

  return `# =====================================================================
#  TermForge Zsh Runtime — Customized for ${config.username}
#  Themes installed: ${enabled.length}  |  Type "themes" to browse all
# =====================================================================
setopt PROMPT_SUBST AUTO_CD INTERACTIVE_COMMENTS
setopt SHARE_HISTORY HIST_IGNORE_DUPS HIST_IGNORE_SPACE

HISTFILE=~/.zsh_history
HISTSIZE=10000
SAVEHIST=10000
HISTORY_IGNORE='(h|d|n|themes|clear|cls)'

zmodload zsh/datetime 2>/dev/null
zmodload zsh/parameter 2>/dev/null

TF_HOME="\${XDG_CONFIG_HOME:-$HOME/.config}/termforge"
TF_MODE_FILE="$HOME/.termforge_mode"
TF_THEMES_FILE="$TF_HOME/themes.conf"
TF_USER_FILE="$TF_HOME/user.conf"

# Load user config
[ -f "$TF_USER_FILE" ] && source "$TF_USER_FILE"
TF_USER="\${USERNAME:-${config.username}}"
TF_SYM="\${PROMPT_SYMBOL:-${config.promptSymbol}}"
TF_PLATFORM="\${TERMFORGE_PLATFORM:-linux}"

# Tab completion
autoload -Uz compinit && compinit -u
zstyle ':completion:*' menu select
zstyle ':completion:*' matcher-list 'm:{a-z}={A-Z}'

# Ghost command autosuggestions (Right arrow / Tab / Ctrl+Space)
if [[ "\${ENABLE_SUGGEST:-1}" == "1" ]]; then
  autoload -Uz add-zle-hook-widget
  ZSH_AUTOSUGGEST_HIGHLIGHT_STYLE='fg=244'
  typeset -g _tf_next="" _tf_hl=""
  typeset -ga _tf_common
  _tf_common=(
    'ls' 'll' 'cd ..' 'clear' 'themes' 'sysinfo' 'battery' 'devhelp'
    'git status' 'git add .' 'git commit -m "' 'git push' 'git clone '
    'python3 ' 'pip install ' 'pkg update && pkg upgrade -y' 'sudo apt update'
  )
  _tf_skip() { [[ $1 == (h|d|n|themes|clear|cls) || -z $1 ]]; }
  _tf_predict_next() {
    local -a hist
    local -A seen
    local last="" c i best=0
    hist=("\${(@)history[@]}")
    for c in "\${(@)hist[1,30]}"; do _tf_skip "$c" || { last=$c; break; }; done
    _tf_next=""
    if [[ -n $last ]]; then
      for (( i = 2; i <= \${#hist} && i <= 500; i++ )); do
        [[ \${hist[i]} == "$last" ]] || continue
        c=\${hist[i-1]}; _tf_skip "$c" && continue
        [[ $c == "$last" ]] && continue
        seen[$c]=$(( \${seen[$c]:-0} + 1 ))
        if (( seen[$c] > best )); then best=\${seen[$c]}; _tf_next=$c; fi
      done
    fi
    [[ -n $_tf_next ]] || _tf_next='ls'
  }
  _tf_show() {
    local guess="" c
    if [[ -n $_tf_hl ]]; then
      region_highlight=("\${(@)region_highlight:#$_tf_hl}")
      _tf_hl=""
    fi
    POSTDISPLAY=""
    [[ $CONTEXT == start && $BUFFER != *$'\\n'* ]] || return 0
    if [[ -z $BUFFER ]]; then
      guess=$_tf_next
    elif (( CURSOR == \${#BUFFER} && \${#BUFFER} <= 64 )); then
      guess=\${history[(r)\${(b)BUFFER}?*]}
      [[ -n $guess ]] || guess=\${_tf_common[(r)\${(b)BUFFER}?*]}
      if [[ -z $guess && $BUFFER != *' '* ]]; then
        for c in \${(ok)aliases} \${(ok)commands}; do
          [[ $c == \${(b)BUFFER}?* ]] && { guess=$c; break; }
        done
      fi
    fi
    [[ -n $guess && $guess != *$'\\n'* ]] || return 0
    POSTDISPLAY=\${guess#"$BUFFER"}
    _tf_hl="\${#BUFFER} $(( \${#BUFFER} + \${#POSTDISPLAY} )) $ZSH_AUTOSUGGEST_HIGHLIGHT_STYLE"
    region_highlight+=("$_tf_hl")
  }
  _tf_start() { _tf_predict_next; _tf_show; }
  _tf_finish() { POSTDISPLAY=""; }
  _tf_take() {
    [[ -n $POSTDISPLAY ]] && (( CURSOR == \${#BUFFER} )) || return 1
    BUFFER+=$POSTDISPLAY; CURSOR=\${#BUFFER}; POSTDISPLAY=""
  }
  tf-right() { _tf_take || zle forward-char; }
  tf-tab() { _tf_take || zle expand-or-complete; }
  tf-accept() { _tf_take; }
  zle -N tf-right; zle -N tf-tab; zle -N tf-accept
  bindkey '^[[C' tf-right; bindkey '^[OC' tf-right
  bindkey '^I' tf-tab; bindkey '^ ' tf-accept
fi

# Instant typing syntax palette from C++ engine
if [[ "\${ENABLE_SYNTAX:-1}" == "1" ]] && command -v termforge_fx >/dev/null 2>&1; then
  ZSH_HIGHLIGHT_HIGHLIGHTERS=(main)
  ZSH_HIGHLIGHT_MAXLENGTH=300
  eval "$(command termforge_fx styles)"
fi

# Handy aliases & developer helpers
alias ls='ls --color=auto'
alias ll='ls -lah --color=auto'
alias cls='clear'
alias ..='cd ..'
alias ...='cd ../..'
alias gs='git status'
alias ga='git add'
alias gc='git commit'
alias gp='git push'
alias gd='git diff'
alias gl='git log --oneline --graph --decorate'
alias serve='python3 -m http.server 8000'
mkcd() { mkdir -p -- "$1" && cd -- "$1"; }
venv() { [[ -d .venv ]] || python3 -m venv .venv; source .venv/bin/activate; }
json() { python3 -m json.tool; }
reload() { exec zsh; }
extract() {
  [[ -f $1 ]] || { echo "File not found: $1"; return 1; }
  case $1 in
    *.tar.gz|*.tgz) tar xzf "$1" ;;
    *.tar.bz2) tar xjf "$1" ;;
    *.tar.xz) tar xJf "$1" ;;
    *.zip) unzip "$1" ;;
    *.gz) gunzip "$1" ;;
    *) echo "Unsupported archive format" ;;
  esac
}

# Prompt hook: exit status, exec time, fast .git/HEAD branch
git_info=""; venv_seg=""; exec_seg=""; status_seg=""; arrow_seg="%F{114}"
tf_preexec() { _cmd_start=$EPOCHREALTIME; }
tf_precmd() {
  local last=$?
  exec_seg=""; status_seg=""; git_info=""; venv_seg=""
  if [[ -n $_cmd_start ]]; then
    local el=$(( EPOCHREALTIME - _cmd_start ))
    unset _cmd_start
    (( el >= 2 )) && exec_seg=" %F{214}took \${el%.*}s%f"
  fi
  if (( last == 0 )); then arrow_seg="%F{\${TF_ARROW_256:-114}}"
  else arrow_seg="%F{203}"; status_seg=" %F{203}✘ \${last}%f"; fi
  [[ -n $VIRTUAL_ENV ]] && venv_seg="%F{245}(\${VIRTUAL_ENV:t})%f "
  if [[ -f .git/HEAD ]]; then
    local ref; ref=$(<.git/HEAD)
    if [[ $ref == "ref: refs/heads/"* ]]; then git_info=" %F{183}(\${ref#ref: refs/heads/})%f"
    else git_info=" %F{183}(\${ref:0:7})%f"; fi
    if [[ "\${ENABLE_GIT_DIRTY:-0}" == "1" ]] && command -v git >/dev/null 2>&1; then
      [[ -n $(git status --porcelain 2>/dev/null | head -n 1) ]] && git_info+=" %F{214}✱%f"
    fi
  fi
}
autoload -Uz add-zsh-hook
add-zsh-hook preexec tf_preexec
add-zsh-hook precmd tf_precmd

# =====================================================================
#  Cross-Platform Battery & System Info Modules
# =====================================================================
tf_kv() { printf '  \\e[38;5;245m%-10s\\e[0m \\e[38;5;255m%s\\e[0m\\n' "$1" "$2"; }

tf_battery_info() {
  local pct="" state=""
  if command -v termux-battery-status >/dev/null 2>&1; then
    local raw; raw=$(termux-battery-status 2>/dev/null)
    pct=$(printf '%s' "$raw" | awk -F: '/"percentage"/{gsub(/[^0-9]/,"",$2); print $2; exit}')
    state=$(printf '%s' "$raw" | awk -F'"' '/"status"/{print $4; exit}')
  elif ls /sys/class/power_supply/BAT*/capacity >/dev/null 2>&1; then
    pct=$(cat /sys/class/power_supply/BAT*/capacity 2>/dev/null | head -n1)
    state=$(cat /sys/class/power_supply/BAT*/status 2>/dev/null | head -n1)
  elif command -v pmset >/dev/null 2>&1; then
    local pm; pm=$(pmset -g batt 2>/dev/null | grep -oE '[0-9]+%' | head -n1)
    pct="\${pm%%%}"
    pmset -g batt 2>/dev/null | grep -q 'AC Power' && state="Charging" || state="Discharging"
  fi
  if [[ $pct =~ ^[0-9]+$ ]]; then
    (( pct < 0 )) && pct=0
    (( pct > 100 )) && pct=100
    local filled=$(( pct / 10 )) empty=$(( 10 - pct / 10 ))
    local bar="$(printf '█%.0s' $(seq 1 $filled 2>/dev/null))$(printf '░%.0s' $(seq 1 $empty 2>/dev/null))"
    printf '[%s] %s%% (%s)' "$bar" "$pct" "\${state:-Unknown}"
  else
    printf 'N/A (Desktop / API unavailable)'
  fi
}

battery() { echo; tf_kv "battery" "$(tf_battery_info)"; echo; }

tf_sysinfo() {
  local hr greet=""
  if [[ "\${GREETING:-1}" == "1" ]]; then
    hr=$(date +%H)
    if (( 10#$hr < 5 )); then greet="Good night"
    elif (( 10#$hr < 12 )); then greet="Good morning"
    elif (( 10#$hr < 17 )); then greet="Good afternoon"
    else greet="Good evening"; fi
    printf '  \\e[1;38;5;255m%s, %s.\\e[0m' "$greet" "$TF_USER"
    [[ "\${SHOW_DATETIME:-1}" == "1" ]] && printf ' \\e[38;5;245m%s\\e[0m' "$(date '+%a, %d %b %Y  %H:%M')"
    printf '\\n\\n'
  fi

  tf_kv "user" "$TF_USER"
  [[ "\${SHOW_BATTERY:-1}" == "1" ]] && tf_kv "battery" "$(tf_battery_info)"

  if [[ "\${SHOW_DEVICE:-1}" == "1" ]]; then
    local dev=""
    command -v getprop >/dev/null 2>&1 && dev=$(getprop ro.product.model 2>/dev/null)
    [[ -z $dev && -r /sys/devices/virtual/dmi/id/product_name ]] && dev=$(cat /sys/devices/virtual/dmi/id/product_name 2>/dev/null)
    [[ -z $dev ]] && dev=$(uname -m 2>/dev/null)
    [[ -n $dev ]] && tf_kv "device" "$dev"
  fi
  if [[ "\${SHOW_OS:-1}" == "1" ]]; then
    local osname=""
    if command -v getprop >/dev/null 2>&1; then osname="Android $(getprop ro.build.version.release 2>/dev/null)"
    elif [[ -r /etc/os-release ]]; then osname=$(grep '^PRETTY_NAME=' /etc/os-release | cut -d= -f2- | tr -d '"')
    elif command -v sw_vers >/dev/null 2>&1; then osname="macOS $(sw_vers -productVersion)"
    else osname="$(uname -s)"; fi
    tf_kv "os" "$osname"
  fi
  [[ "\${SHOW_KERNEL:-1}" == "1" ]] && tf_kv "kernel" "$(uname -r 2>/dev/null)"
  [[ "\${SHOW_SHELL:-1}" == "1" ]] && tf_kv "shell" "zsh $ZSH_VERSION"
  if [[ "\${SHOW_CPU:-1}" == "1" ]]; then
    local cores; cores=$(nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo "?")
    tf_kv "cpu" "$(uname -m) (\${cores} cores)"
  fi
  if [[ "\${SHOW_MEMORY:-1}" == "1" && -r /proc/meminfo ]]; then
    local tot avail; tot=$(awk '/MemTotal/{print int($2/1024)}' /proc/meminfo)
    avail=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
    [[ -n $tot && -n $avail ]] && tf_kv "memory" "$(( tot - avail )) MB / \${tot} MB"
  fi
  if [[ "\${SHOW_STORAGE:-1}" == "1" ]]; then
    tf_kv "storage" "$(df -h "$HOME" 2>/dev/null | awk 'NR==2{print $3" / "$2" ("$5")"}')"
  fi
  if [[ "\${SHOW_IP:-0}" == "1" ]]; then
    local ipaddr; ipaddr=$(hostname -I 2>/dev/null | awk '{print $1}')
    [[ -z $ipaddr ]] && ipaddr=$(ipconfig getifaddr en0 2>/dev/null || echo "offline")
    tf_kv "ip" "$ipaddr"
  fi
  if [[ "\${SHOW_UPTIME:-1}" == "1" && -r /proc/uptime ]]; then
    local secs; secs=$(cut -d. -f1 /proc/uptime)
    tf_kv "uptime" "$(( secs / 3600 ))h $(( secs % 3600 / 60 ))m"
  fi
  if [[ "\${SHOW_TOOLS:-1}" == "1" ]]; then
    local tools=""
    command -v python3 >/dev/null 2>&1 && tools+="py $(python3 -V 2>&1 | awk '{print $2}')  "
    command -v node >/dev/null 2>&1 && tools+="node $(node -v 2>/dev/null)  "
    command -v git >/dev/null 2>&1 && tools+="git $(git --version 2>/dev/null | awk '{print $3}')"
    [[ -n $tools ]] && tf_kv "tools" "$tools"
  fi
${customPrintBlock}
}

sysinfo() { echo; tf_sysinfo; echo; }
cube() { command termforge_fx cube "\${1:-1;96}" "\${2:-18}"; }
matrix() { command termforge_fx matrix "\${1:-14}" "\${2:-32}" "\${3:-92}"; }

# =====================================================================
#  Theme Engine (loads from config/themes.conf)
# =====================================================================
tf_apply_theme() {
  local want="$1" style="\${2:-quick}" line
  line=$(grep -E "^(\${want}|[^|]*\\|\${want})\\|" "$TF_THEMES_FILE" 2>/dev/null | head -n1)
  [[ -z $line ]] && line=$(grep -v '^#' "$TF_THEMES_FILE" 2>/dev/null | head -n1)
  [[ -z $line ]] && return 1

  IFS='|' read -r tid tcode tname tprompt tbg tfg tpri tsec tacc tcur tansiP tansiS tp256 tpath256 tarrow256 tshades tmDim tmBright toscBg toscFg toscCur <<< "$line"

  export TF_THEME_ID="$tid"
  export TF_ARROW_256="$tarrow256"
  print -r -- "$tid" > "$TF_MODE_FILE"
  printf '\\e]11;%s\\a\\e]10;%s\\a\\e]12;%s\\a' "$toscBg" "$toscFg" "$toscCur"

  case "$tprompt" in
    kali)
      PROMPT=$'%F{'"$tp256"$'}┌──\${venv_seg}(%B%F{'"$tpath256"$'}\${TF_USER}'"$TF_SYM"$'\${TF_PLATFORM}%b%F{'"$tp256"$'})-[%B%F{white}%~%b%F{'"$tp256"$'}]\${git_info}\${exec_seg}\${status_seg}\\n%F{'"$tp256"$'}└─%B\${arrow_seg}$%b%f ' ;;
    rounded)
      PROMPT=$'\\n%F{245}╭─%f\${venv_seg}%B%F{'"$tp256"$'}\${TF_USER}%b%f %F{245}at%f %F{'"$tpath256"$'}\${TF_PLATFORM}%f %F{245}in%f %F{'"$tarrow256"$'}%~%f\${git_info}\${exec_seg}\${status_seg}\\n%F{245}╰─%f\${arrow_seg}❯%f ' ;;
    box)
      PROMPT=$'%F{'"$tp256"$'}╔═[\${TF_USER}'"$TF_SYM"$'\${TF_PLATFORM}]═[%~]\${git_info}\\n╚═\${arrow_seg}▸%f ' ;;
    slash)
      PROMPT=$'%B%F{'"$tp256"$'}\${TF_USER}%b%f %F{245}//%f %F{'"$tpath256"$'}%~%f\${git_info}\${status_seg} \${arrow_seg}»%f ' ;;
    *)
      PROMPT=$'%B%F{'"$tp256"$'}\${TF_USER}%b%f %F{'"$tpath256"$'}%~%f\${git_info}\${status_seg} \${arrow_seg}❯%f ' ;;
  esac
  RPROMPT=$'%F{244}%*%f'

  command termforge_fx clear
  if [[ $style == full ]]; then
    if [[ "\${ANIM_3D:-iso-bevel}" == "matrix-3d" ]]; then
      command termforge_fx matrix "\${MATRIX_ROWS:-12}" "$tmDim" "$tmBright"
      command termforge_fx clear
    elif [[ "\${ANIM_3D:-iso-bevel}" == "wire-cube" ]]; then
      command termforge_fx cube "$tansiP" 10
    fi
  fi

  if [[ "\${ANIM_3D:-iso-bevel}" == "iso-bevel" || "\${ANIM_3D:-iso-bevel}" == "depth-shadow" ]]; then
    command termforge_fx banner3d "\${ANIM_3D}" "$tp256" "$tpath256"
  else
    IFS=',' read -r s1 s2 s3 s4 s5 <<< "$tshades"
    command termforge_fx art "$s1" "$s2" "$s3" "$s4" "$s5"
  fi

  printf '  \\e[%sm[ %s ]\\e[0m  \\e[38;5;245mshortcut: %s  ·  type "themes" for all styles\\e[0m\\n' "$tansiP" "$tname" "$tcode"
  if [[ $style == full && "\${ANIM_1D:-plasma-wave}" == "plasma-wave" ]]; then
    command termforge_fx wave "$tansiP"
  elif [[ $style == full && "\${ANIM_1D:-plasma-wave}" == "progress-bar" ]]; then
    command termforge_fx progress "$tansiP" "Initializing theme"
  fi
  echo
  tf_sysinfo
  [[ "\${SHOW_WATERMARK:-1}" == "1" && -n "\${WATERMARK:-}" ]] && printf '\\n  \\e[38;5;240m%s\\e[0m\\n' "$WATERMARK"
  echo
}

theme() { tf_apply_theme "\${1:-${config.defaultThemeId}}" full; }

themes() {
  echo
  printf '  \\e[1mInstalled TermForge Themes (${enabled.length}):\\e[0m\\n\\n'
  local i=1
  grep -v '^#' "$TF_THEMES_FILE" 2>/dev/null | while IFS='|' read -r tid tcode tname tprompt _rest; do
    [[ -z $tid ]] && continue
    printf '  \\e[38;5;245m%2d)\\e[0m  \\e[1;36m%-4s\\e[0m  %-20s \\e[38;5;240m(%s)\\e[0m\\n' "$i" "$tcode" "$tname" "$tprompt"
    i=$((i + 1))
  done
  echo
  printf '  Run a shortcut (e.g. \\e[1mh\\e[0m, \\e[1md\\e[0m, \\e[1mn\\e[0m) or \\e[1mtheme <id/code>\\e[0m to switch.\\n\\n'
}

devhelp() {
  echo
  printf '  \\e[1mTermForge Shortcuts\\e[0m\\n'
  printf '  \\e[38;5;245m%-16s\\e[0m %s\\n' \\
    "themes" "List all ${enabled.length} installed themes" \\
    "theme <code>" "Switch theme with 3D/1D animation" \\
    "sysinfo" "Refresh system & device card" \\
    "battery" "Show live battery gauge" \\
    "cube" "Play 3D rotating wireframe cube" \\
    "matrix" "Run 3D depth matrix rain" \\
    "mkcd <dir>" "Create & enter directory" \\
    "venv" "Create/activate Python .venv" \\
    "serve" "Start local HTTP server :8000" \\
    "extract <f>" "Extract zip/tar/gz archive" \\
    "reload" "Reload shell configuration"
  echo
}

# Short theme commands
${themeFunctions}

# Startup: restore last selected theme
last_mode="$(cat "$TF_MODE_FILE" 2>/dev/null)"
tf_apply_theme "\${last_mode:-\${DEFAULT_THEME:-${config.defaultThemeId}}}" quick

# Syntax highlighting (always last)
[ -f ~/.zsh/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh ] && \\
  source ~/.zsh/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh

if [[ "\${ENABLE_SUGGEST:-1}" == "1" ]]; then
  zle -N tf_line_init _tf_start
  zle -N tf_redraw _tf_show
  zle -N tf_line_finish _tf_finish
  add-zle-hook-widget line-init tf_line_init
  add-zle-hook-widget line-pre-redraw tf_redraw
  add-zle-hook-widget line-finish tf_line_finish
fi
true
`;
}

function generateInstallSh(config: TerminalConfig): string {
  const enabledCount = getEnabledThemes(config).length;
  return `#!/usr/bin/env bash
# =====================================================================
#  TermForge Universal Installer
#  Supports: Termux · Linux (Ubuntu/Debian/Arch/Fedora) · Kali Linux · macOS
#  Interactive 1/2/3/4/5 device selection + custom username + C++ FX engine
# =====================================================================
set -u

REPO_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
TF_CONFIG_DIR="\${XDG_CONFIG_HOME:-$HOME/.config}/termforge"
TF_BIN_DIR="$HOME/.local/bin"

if [ -n "\${PREFIX:-}" ] && command -v pkg >/dev/null 2>&1; then
  TF_BIN_DIR="$PREFIX/bin"
fi

echo
printf '\\033[1;96m╔══════════════════════════════════════════════════════╗\\033[0m\\n'
printf '\\033[1;96m║   TERMFORGE UNIVERSAL TERMINAL INSTALLER             ║\\033[0m\\n'
printf '\\033[1;96m║   %s Themes · 3D/1D FX · Multi-OS Setup             ║\\033[0m\\n' "${enabledCount}"
printf '\\033[1;96m╚══════════════════════════════════════════════════════╝\\033[0m\\n'
echo
echo "Select your device platform:"
echo "  1) Termux (Android)"
echo "  2) Linux (Ubuntu / Debian / Arch / Fedora)"
echo "  3) Kali Linux"
echo "  4) Windows (prints PowerShell install command)"
echo "  5) macOS (Homebrew)"
echo "  0) Auto-detect"
echo
read -r -p "Enter choice [1-5, default 0]: " CHOICE
CHOICE="\${CHOICE:-0}"

detect_platform() {
  if [ -n "\${PREFIX:-}" ] && command -v pkg >/dev/null 2>&1; then
    echo "termux"
  elif [ -f /etc/os-release ] && grep -qi 'kali' /etc/os-release; then
    echo "kali"
  elif [ "$(uname -s)" = "Darwin" ]; then
    echo "macos"
  else
    echo "linux"
  fi
}

case "$CHOICE" in
  1) PLATFORM="termux" ;;
  2) PLATFORM="linux" ;;
  3) PLATFORM="kali" ;;
  4)
    echo
    echo "[*] For native Windows (PowerShell / Windows Terminal), run:"
    echo "    powershell -ExecutionPolicy Bypass -File .\\install.ps1"
    echo "[*] Or run option 2 inside WSL (Ubuntu/Kali)."
    exit 0 ;;
  5) PLATFORM="macos" ;;
  0|*) PLATFORM="$(detect_platform)" ;;
esac

echo "[*] Selected platform: $PLATFORM"

# Ask user if they want to customize their terminal name
DEFAULT_NAME="${escapeShellDouble(config.username)}"
read -r -p "Enter display name [default: $DEFAULT_NAME]: " CUSTOM_NAME
CUSTOM_NAME="\${CUSTOM_NAME:-$DEFAULT_NAME}"

echo "[*] Installing required packages (zsh, git, C++ compiler)..."
install_deps() {
  case "$PLATFORM" in
    termux)
      need=()
      for p in zsh git clang; do command -v "$p" >/dev/null 2>&1 || need+=("$p"); done
      if [ \${#need[@]} -gt 0 ]; then
        pkg install -y "\${need[@]}" || { pkg update -y && pkg install -y "\${need[@]}"; }
      fi
      ;;
    linux|kali)
      if command -v apt-get >/dev/null 2>&1; then
        sudo apt-get update -y >/dev/null 2>&1 || true
        sudo apt-get install -y zsh git g++ || true
      elif command -v pacman >/dev/null 2>&1; then
        sudo pacman -Sy --noconfirm zsh git gcc || true
      elif command -v dnf >/dev/null 2>&1; then
        sudo dnf install -y zsh git gcc-c++ || true
      fi
      ;;
    macos)
      command -v brew >/dev/null 2>&1 && brew install zsh git || true
      ;;
  esac
}
install_deps

mkdir -p "$TF_CONFIG_DIR" "$TF_BIN_DIR" "$HOME/.zsh"

# Install zsh-syntax-highlighting plugin
if [ ! -d "$HOME/.zsh/zsh-syntax-highlighting" ] && command -v git >/dev/null 2>&1; then
  git clone --depth 1 -q https://github.com/zsh-users/zsh-syntax-highlighting "$HOME/.zsh/zsh-syntax-highlighting" 2>/dev/null || true
fi

# Compile C++ FX renderer (with automatic pure-bash fallback)
CXX="$(command -v clang++ 2>/dev/null || command -v g++ 2>/dev/null || command -v c++ 2>/dev/null || true)"
if [ -n "$CXX" ] && [ -f "$REPO_DIR/src/fx.cpp" ]; then
  echo "[*] Compiling C++ fast renderer with $CXX..."
  "$CXX" -O3 -std=c++17 -s "$REPO_DIR/src/fx.cpp" -o "$TF_BIN_DIR/termforge_fx" 2>/dev/null || \
    "$CXX" -O3 -std=c++17 "$REPO_DIR/src/fx.cpp" -o "$TF_BIN_DIR/termforge_fx" 2>/dev/null || true
fi

if [ ! -x "$TF_BIN_DIR/termforge_fx" ]; then
  echo "[*] Compiler unavailable — installing zero-dependency bash fallback."
  cp "$REPO_DIR/src/fx_fallback.sh" "$TF_BIN_DIR/termforge_fx"
  chmod +x "$TF_BIN_DIR/termforge_fx"
fi

# Copy configs & runtime
cp "$REPO_DIR/config/user.conf" "$TF_CONFIG_DIR/user.conf"
cp "$REPO_DIR/config/themes.conf" "$TF_CONFIG_DIR/themes.conf"
cp "$REPO_DIR/zsh/terminal.zsh" "$TF_CONFIG_DIR/terminal.zsh"

# Apply customized username & platform
awk -v name="$CUSTOM_NAME" 'BEGIN{gsub(/\\/,"\\\\",name); gsub(/"/,"\\\"",name)} /^USERNAME=/{print "USERNAME=\"" name "\""; next} {print}' "$TF_CONFIG_DIR/user.conf" > "$TF_CONFIG_DIR/user.conf.tmp" 2>/dev/null && mv "$TF_CONFIG_DIR/user.conf.tmp" "$TF_CONFIG_DIR/user.conf" || true
printf '\\nTERMFORGE_PLATFORM="%s"\\n' "$PLATFORM" >> "$TF_CONFIG_DIR/user.conf"

# Backup old .zshrc safely (once)
if [ -f "$HOME/.zshrc" ] && [ ! -f "$HOME/.zshrc.termforge.backup" ]; then
  cp "$HOME/.zshrc" "$HOME/.zshrc.termforge.backup"
fi

cat > "$HOME/.zshrc" <<'ZSHBOOT'
export PATH="$HOME/.local/bin:$PATH"
[ -f "\${XDG_CONFIG_HOME:-$HOME/.config}/termforge/terminal.zsh" ] && source "\${XDG_CONFIG_HOME:-$HOME/.config}/termforge/terminal.zsh"
ZSHBOOT

# Seed initial history so suggestions appear immediately
if [ ! -s "$HOME/.zsh_history" ]; then
  cat > "$HOME/.zsh_history" <<'HIST'
ls -la
themes
sysinfo
battery
git status
python3 --version
clear
HIST
fi

# Termux AMOLED black configuration
if [ "$PLATFORM" = "termux" ]; then
  : > "$PREFIX/etc/motd" 2>/dev/null || true
  touch "$HOME/.hushlogin"
  mkdir -p "$HOME/.termux"
  cat > "$HOME/.termux/colors.properties" <<'PROPS'
background=#000000
foreground=#e6e6e6
cursor=#00e5ff
PROPS
  if ! grep -q '^use-black-ui=' "$HOME/.termux/termux.properties" 2>/dev/null; then
    echo "use-black-ui=true" >> "$HOME/.termux/termux.properties"
  fi
  command -v termux-reload-settings >/dev/null 2>&1 && termux-reload-settings || true
fi

chsh -s "$(command -v zsh)" 2>/dev/null || true

echo
echo "[+] Installation complete for $PLATFORM!"
echo "    Restart your terminal or run: exec zsh"
echo "    Shortcuts: h (hacker) · d (dev) · n (normal) · themes (list all ${enabledCount})"
${config.showWatermark && config.watermark ? `printf '    %s\\n' '${escapeShellSingle(config.watermark)}'` : ''}
`;
}

function generateInstallPs1(config: TerminalConfig): string {
  const enabled = getEnabledThemes(config);
  const defaultTheme = getThemeById(config.defaultThemeId);
  const flatBanner = buildFlatBanner(config.username);
  const isoBanner = build3DIsoBanner(config.username);

  const flatPs = flatBanner.map((l) => `    '${escapePsSingle(l)}'`).join(",\n");
  const isoPs = isoBanner.map((l) => `    '${escapePsSingle(l)}'`).join(",\n");

  const themeTable = enabled
    .map(
      (t) =>
        `    '${t.code}' = @{ Name='${escapePsSingle(t.name)}'; Primary='${t.primary}'; Secondary='${t.secondary}'; Bg='${t.bg}'; Fg='${t.fg}' }`
    )
    .join('\n');

  const customPs = config.customFields
    .map((f) => `    Write-Host ('  {0,-10} {1}' -f '${escapePsSingle(f.label)}', '${escapePsSingle(f.value)}')`)
    .join('\n');

  return `# =====================================================================
#  TermForge Windows PowerShell & Windows Terminal Installer
#  Customized for: ${config.username}  |  ${enabled.length} Themes + 3D/1D FX
#  Run: powershell -ExecutionPolicy Bypass -File .\\install.ps1
# =====================================================================
$ErrorActionPreference = 'Stop'

Write-Host ""
Write-Host "╔══════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   TERMFORGE WINDOWS TERMINAL INSTALLER               ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$defaultUser = '${escapePsSingle(config.username)}'
$userInput = Read-Host "Enter display name [default: $defaultUser]"
if ([string]::IsNullOrWhiteSpace($userInput)) { $userInput = $defaultUser }

$profileDir = Split-Path -Parent $PROFILE
if (-not (Test-Path $profileDir)) { New-Item -ItemType Directory -Path $profileDir -Force | Out-Null }

if ((Test-Path $PROFILE) -and -not (Test-Path "$PROFILE.termforge.backup")) {
    Copy-Item $PROFILE "$PROFILE.termforge.backup"
}

$scriptContent = @"
# TermForge PowerShell Profile — $userInput
\$global:TfUser = '$userInput'
\$global:TfSymbol = '${escapePsSingle(config.promptSymbol)}'
\$global:TfWatermark = '${escapePsSingle(config.showWatermark ? config.watermark : '')}'
\$global:TfCurrentTheme = '${defaultTheme.code}'

\$global:TfThemes = @{
${themeTable}
}

\$global:TfArtIso = @(
${isoPs}
)

\$global:TfArtFlat = @(
${flatPs}
)

function Get-TfBattery {
    try {
        \$b = Get-CimInstance Win32_Battery -ErrorAction Stop | Select-Object -First 1
        if (\$null -eq \$b) { return 'Desktop / No Battery' }
        \$pct = [math]::Max(0, [math]::Min(100, [int]\$b.EstimatedChargeRemaining))
        \$filled = [math]::Floor(\$pct / 10)
        \$bar = ('█' * \$filled) + ('░' * (10 - \$filled))
        \$st = if (\$b.BatteryStatus -eq 2) { 'Charging' } else { 'Discharging' }
        return "[\$bar] \$pct% (\$st)"
    } catch { return 'Unavailable' }
}

function Show-TfInfo {
    \$os = (Get-CimInstance Win32_OperatingSystem)
    \$ramUsed = [math]::Round((\$os.TotalVisibleMemorySize - \$os.FreePhysicalMemory) / 1024)
    \$ramTot = [math]::Round(\$os.TotalVisibleMemorySize / 1024)
    \$drive = Get-PSDrive C -ErrorAction SilentlyContinue
    Write-Host ''
    Write-Host ('  {0,-10} {1}' -f 'user', \$global:TfUser) -ForegroundColor Cyan
    ${config.infoModules.battery ? "Write-Host ('  {0,-10} {1}' -f 'battery', (Get-TfBattery)) -ForegroundColor Green" : ''}
    ${config.infoModules.os ? "Write-Host ('  {0,-10} {1}' -f 'os', \$os.Caption)" : ''}
    ${config.infoModules.shell ? "Write-Host ('  {0,-10} {1}' -f 'shell', \"PowerShell \$(\$PSVersionTable.PSVersion)\")" : ''}
    ${config.infoModules.memory ? "Write-Host ('  {0,-10} {1}' -f 'memory', \"\$ramUsed MB / \$ramTot MB\")" : ''}
    ${config.infoModules.storage ? "if (\$drive) { \$used = [math]::Round(\$drive.Used/1GB,1); \$tot = [math]::Round((\$drive.Used+\$drive.Free)/1GB,1); Write-Host ('  {0,-10} {1}' -f 'storage', \"\$used GB / \$tot GB\") }" : ''}
${customPs}
    Write-Host ''
}

function Set-TfTheme([string]\$code = '${defaultTheme.code}') {
    if (-not \$global:TfThemes.ContainsKey(\$code)) { \$code = '${defaultTheme.code}' }
    \$global:TfCurrentTheme = \$code
    \$t = \$global:TfThemes[\$code]
    Clear-Host
    foreach (\$line in \$global:TfArtIso) {
        Write-Host \$line -ForegroundColor Cyan
    }
    Write-Host "  [ \$(\$t.Name) ]  shortcut: \$code  ·  type 'themes' for all ${enabled.length} styles" -ForegroundColor DarkCyan
    Write-Host ('  ▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█') -ForegroundColor Cyan
    Show-TfInfo
    if (\$global:TfWatermark) { Write-Host "  \$global:TfWatermark" -ForegroundColor DarkGray }
}

function themes {
    Write-Host ''
    Write-Host 'Installed TermForge Themes:' -ForegroundColor White
    foreach (\$k in \$global:TfThemes.Keys) {
        Write-Host ('  {0,-5} {1}' -f \$k, \$global:TfThemes[\$k].Name) -ForegroundColor Cyan
    }
    Write-Host ''
}

function sysinfo { Show-TfInfo }
function battery { Write-Host ('  battery  ' + (Get-TfBattery)) -ForegroundColor Green }
function h { Set-TfTheme 'h' }
function d { Set-TfTheme 'd' }
function n { Set-TfTheme 'n' }

function prompt {
    \$loc = (Get-Location).Path
    Write-Host "┌──(\$global:TfUser\$global:TfSymbol win11)-[\$loc]" -ForegroundColor Cyan
    return "└─❯ "
}

if (Get-Module -ListAvailable -Name PSReadLine) {
    Set-PSReadLineOption -Colors @{
        Command   = 'Green'
        Parameter = 'DarkYellow'
        String    = 'Yellow'
        Error     = 'Red'
    }
}

Set-TfTheme '${defaultTheme.code}'
"@

Set-Content -Path $PROFILE -Value $scriptContent -Encoding UTF8
Write-Host ""
Write-Host "[+] PowerShell profile installed at: $PROFILE" -ForegroundColor Green
Write-Host "[+] Restart Windows Terminal to enjoy your new theme!" -ForegroundColor Green
`;
}

function generateReadme(config: TerminalConfig): string {
  const enabled = getEnabledThemes(config);
  const themeRows = enabled
    .map(
      (t, i) =>
        `| ${i + 1} | \`${t.code}\` | **${t.name}** | ${t.promptStyle} | \`${t.bg}\` | \`${t.primary}\` | ${t.description} |`
    )
    .join('\n');

  const activeDevices = DEVICE_OPTIONS.filter((d) => config.targetDevices.includes(d.id));
  const deviceList = activeDevices
    .map((d) => `| **${d.num}** | ${d.name} | \`${d.pkgManager}\` | \`${d.batterySource}\` |`)
    .join('\n');

  const activeModules = Object.entries(config.infoModules)
    .filter(([, v]) => v)
    .map(([k]) => `\`${k}\``)
    .join(' · ');

  return `<p align="center">
  <img src="./assets/banner.svg" alt="${config.username} Universal Terminal Banner" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platforms-Termux%20%7C%20Linux%20%7C%20Kali%20%7C%20Windows%20%7C%20macOS-10b981?style=flat-square" alt="Platforms" />
  <img src="https://img.shields.io/badge/Themes-${enabled.length}%20Styles-00e5ff?style=flat-square" alt="Themes" />
  <img src="https://img.shields.io/badge/Engine-C%2B%2B17%20%2B%20Bash%20%2B%20PowerShell-a855f7?style=flat-square" alt="Engine" />
  <img src="https://img.shields.io/badge/License-MIT-94a3b8?style=flat-square" alt="License" />
</p>

<p align="center">
  <strong>${config.tagline}</strong>
</p>

---

## Animated Terminal Preview

<p align="center">
  <img src="./assets/demo.svg" alt="Animated Terminal Demo" width="100%" />
</p>

### 3D Banner & 1D Animation Engine

<p align="center">
  <img src="./assets/preview-3d.svg" alt="3D Isometric Banner and 1D Wave Preview" width="100%" />
</p>

---

## Quick Install (Clone & Run)

### Termux / Linux / Kali Linux / macOS

\`\`\`bash
git clone https://github.com/${config.githubUser}/${config.repoName}.git
cd ${config.repoName}
chmod +x install.sh
bash install.sh
\`\`\`

During setup, the installer asks you to select your platform:

| Option | Device / OS | Package Manager | Battery Source |
| :--- | :--- | :--- | :--- |
${deviceList}

It also lets you type **your own custom display name** (default: \`${config.username}\`), compiles the fast **C++17 \`fx\` renderer** (with automatic zero-dependency Bash fallback), backs up your existing \`.zshrc\`, and configures instant syntax highlighting + predictive ghost suggestions.

### Windows (PowerShell / Windows Terminal)

\`\`\`powershell
git clone https://github.com/${config.githubUser}/${config.repoName}.git
cd ${config.repoName}
powershell -ExecutionPolicy Bypass -File .\\install.ps1
\`\`\`

---

## Features

- **${enabled.length} Instant Terminal Themes** — Switch anytime with short commands (\`h\`, \`d\`, \`n\`, etc.) or browse using \`themes\`.
- **3D & 1D Animations** — Built-in isometric 3D bevel banner (\`${config.animation3D}\`), rotating wireframe 3D cube (\`cube\`), depth-layered matrix rain (\`matrix\`), and 1D plasma wave (\`${config.animation1D}\`).
- **Live System & Battery Card** — Active modules: ${activeModules || 'none'}.
- **Custom Fields** — Add unlimited custom key-value lines inside \`config/user.conf\`.
- **Live Syntax Highlighting** — Valid commands glow **green**, unknown commands **red**, flags/paths **orange**, and strings **gold**.
- **Ghost Command Prediction** — Predicts your next command from history; press \`Right Arrow\`, \`Tab\`, or \`Ctrl+Space\` to accept.
- **Zero-Delay C++ Core** — Single buffered write architecture for instant terminal startup (zero sleep lag), plus optional animation speeds.
- **AMOLED Black Mode** — Configures pure \`#000000\` Termux UI via \`colors.properties\` and \`termux.properties\`.

---

## Included Themes (${enabled.length})

| # | Shortcut | Theme Name | Prompt Layout | Background | Primary | Description |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
${themeRows}

---

## Built-In Commands

| Command | Action |
| :--- | :--- |
| \`themes\` | List all ${enabled.length} installed themes and shortcuts |
| \`theme <code>\` | Switch to any theme with full 3D/1D intro animation |
| \`h\` / \`d\` / \`n\` | Instant switch to Hacker / Developer / Normal modes |
| \`sysinfo\` | Refresh device card (battery, RAM, CPU, storage, custom lines) |
| \`battery\` | Display live ASCII battery gauge |
| \`cube\` | Launch the rotating 3D ASCII wireframe cube |
| \`matrix\` | Run depth-layered 3D matrix rain |
| \`devhelp\` | Show all developer aliases (\`mkcd\`, \`venv\`, \`serve\`, \`extract\`, \`reload\`) |

---

## Repository Structure

\`\`\`text
${config.repoName}/
├── README.md              # Animated GitHub documentation
├── install.sh             # Interactive 1/2/3/4/5 installer (Termux/Linux/Kali/macOS)
├── install.ps1            # Windows PowerShell & Windows Terminal installer
├── assets/
│   ├── banner.svg         # Animated 3D header banner for GitHub README
│   ├── demo.svg           # Animated terminal walkthrough SVG
│   └── preview-3d.svg     # Animated 3D banner & 1D plasma wave SVG
├── config/
│   ├── user.conf          # Username, animation, battery & custom info fields
│   └── themes.conf        # Declarative registry for all ${enabled.length} themes
├── src/
│   ├── fx.cpp             # C++17 fast 3D/1D renderer engine
│   └── fx_fallback.sh     # Zero-dependency Bash fallback
└── zsh/
    └── terminal.zsh       # Prompt engine, predictor, battery & helpers
\`\`\`

---

## Customize Your Fork

Edit \`~/.config/termforge/user.conf\` anytime to change:
- \`USERNAME\` — Your display name & banner identity
- \`PROMPT_SYMBOL\` — e.g. \`㉿\`, \`❯\`, \`@\`, \`λ\`, \`»\`
- \`ANIM_3D\` — \`iso-bevel\`, \`depth-shadow\`, \`wire-cube\`, \`matrix-3d\`, or \`none\`
- \`ANIM_1D\` — \`plasma-wave\`, \`glitch-sweep\`, \`progress-bar\`, \`typewriter\`, or \`none\`
- \`SHOW_BATTERY\`, \`SHOW_MEMORY\`, \`SHOW_STORAGE\`, \`SHOW_IP\`, etc.

Then run \`reload\` to apply instantly.

---

<p align="center">
  ${config.showWatermark && config.watermark ? `<strong>${config.watermark}</strong> · ` : ''}Built with TermForge Studio · MIT License
</p>
`;
}

function generateLicense(config: TerminalConfig): string {
  const year = new Date().getFullYear();
  return `MIT License

Copyright (c) ${year} ${config.username}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
}

export function generateRepositoryFiles(config: TerminalConfig): RepoFile[] {
  const theme = getThemeById(config.defaultThemeId);
  return [
    {
      path: 'README.md',
      language: 'markdown',
      description: 'Animated GitHub documentation with embedded SVGs and install matrix',
      content: generateReadme(config),
    },
    {
      path: 'install.sh',
      language: 'bash',
      description: 'Interactive 1/2/3/4/5 universal installer for Termux, Linux, Kali, and macOS',
      content: generateInstallSh(config),
    },
    {
      path: 'install.ps1',
      language: 'powershell',
      description: 'Windows PowerShell & Windows Terminal installer with battery gauge and themes',
      content: generateInstallPs1(config),
    },
    {
      path: 'src/fx.cpp',
      language: 'cpp',
      description: 'C++17 instant renderer with 3D isometric banner, PNG # ASCII art, rotating cube, matrix rain, and 1D wave',
      content: generateCppEngine(config),
    },
    {
      path: 'termforge.sh',
      language: 'bash',
      description: 'Standalone Bash script with your monochrome or TrueColor ASCII picture art',
      content: generateStandaloneSh(config),
    },
    {
      path: 'termforge.py',
      language: 'text',
      description: 'Standalone Python 3 script (zero deps) with # or TrueColor ASCII art, 3D cube, wave, and battery card',
      content: generatePythonScript(config),
    },
    {
      path: 'src/fx_fallback.sh',
      language: 'bash',
      description: 'Zero-dependency Bash fallback when no C++ compiler is available',
      content: generateBashFallback(config),
    },
    {
      path: 'zsh/terminal.zsh',
      language: 'bash',
      description: 'Main Zsh runtime with autosuggestions, syntax styling, battery %, and theme switcher',
      content: generateZshRuntime(config),
    },
    {
      path: 'config/user.conf',
      language: 'ini',
      description: 'User identity, animation modes, info toggles, and custom key-value fields',
      content: generateUserConf(config),
    },
    {
      path: 'config/themes.conf',
      language: 'ini',
      description: 'Declarative color and prompt registry for all enabled terminal themes',
      content: generateThemesConf(config),
    },
    {
      path: 'assets/banner.svg',
      language: 'svg',
      description: 'Animated SVG hero banner that plays directly inside GitHub README',
      content: generateBannerSvg(config, theme),
    },
    {
      path: 'assets/demo.svg',
      language: 'svg',
      description: 'Animated SVG terminal walkthrough showing device menu, syntax coloring & battery',
      content: generateDemoSvg(config, theme),
    },
    {
      path: 'assets/preview-3d.svg',
      language: 'svg',
      description: 'Animated SVG preview of the 3D banner and 1D scanning wave',
      content: generatePreview3DSvg(config, theme),
    },
    {
      path: 'LICENSE',
      language: 'text',
      description: 'MIT License attributed to your custom username',
      content: generateLicense(config),
    },
    {
      path: '.gitignore',
      language: 'text',
      description: 'Standard ignore rules for compiled binaries and local backups',
      content: `# Compiled renderer\ntermforge_fx\n*.o\n*.out\n\n# Local backups & OS files\n*.backup\n*.bak\n.DS_Store\nThumbs.db\n`,
    },
  ];
}
