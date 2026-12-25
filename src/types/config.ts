export type UiLanguage = 'hi' | 'en';
export type UiTheme = 'dark' | 'light';
export type AsciiCharset =
  | 'halfblock'
  | 'braille'
  | 'detailed'
  | 'blocks'
  | 'hash'
  | 'hex'
  | 'dots'
  | 'binary';

export type DeviceTarget = 'termux' | 'linux' | 'kali' | 'windows' | 'macos';

export type AnimationStyle3D = 'iso-bevel' | 'depth-shadow' | 'wire-cube' | 'matrix-3d' | 'none';
export type AnimationStyle1D = 'glitch-sweep' | 'plasma-wave' | 'progress-bar' | 'typewriter' | 'none';
export type AnimationSpeed = 'instant' | 'fast' | 'cinematic';

export type TerminalFontFamily = 'jetbrains' | 'fira' | 'ibm' | 'system';
export type TerminalCursorStyle = 'block' | 'beam' | 'underline';
export type TerminalChromeStyle = 'macos' | 'windows' | 'linux' | 'termux' | 'minimal';

export type ThemeCategory = 'all' | 'amoled' | 'cyber' | 'developer' | 'minimal';

export interface ThemePreset {
  id: string;
  code: string;
  name: string;
  category: Exclude<ThemeCategory, 'all'>;
  description: string;
  promptStyle: 'kali' | 'rounded' | 'minimal' | 'slash' | 'box';
  bg: string;
  fg: string;
  primary: string;
  secondary: string;
  accent: string;
  muted: string;
  danger: string;
  cursor: string;
  ansiPrimary: string;
  ansiSecondary: string;
  ansiAccent: string;
  ansiDanger: string;
  ansi256Prompt: number;
  ansi256Path: number;
  ansi256Arrow: number;
  artShades: [number, number, number, number, number];
  matrixDim: string;
  matrixBright: string;
  matrixHexDim: string;
  matrixHexBright: string;
  oscBg: string;
  oscFg: string;
  oscCursor: string;
}

export interface InfoModules {
  battery: boolean;
  device: boolean;
  os: boolean;
  kernel: boolean;
  shell: boolean;
  cpu: boolean;
  memory: boolean;
  storage: boolean;
  ip: boolean;
  uptime: boolean;
  datetime: boolean;
  tools: boolean;
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
}

export interface AsciiColorCell {
  ch: string;
  r: number;
  g: number;
  b: number;
  bgR?: number;
  bgG?: number;
  bgB?: number;
}

export interface TerminalConfig {
  // Identity
  username: string;
  githubUser: string;
  repoName: string;
  watermark: string;
  showWatermark: boolean;
  promptSymbol: string;
  greetingEnabled: boolean;
  tagline: string;

  // Theme & Appearance
  defaultThemeId: string;
  enabledThemeIds: string[];

  // Extra Window & Font Options
  fontFamily: TerminalFontFamily;
  fontSize: number;
  lineHeight: number;
  cursorStyle: TerminalCursorStyle;
  chromeStyle: TerminalChromeStyle;
  borderRadius: number;
  windowPadding: number;

  // Custom PNG / Drawing Canvas / Pasted Art -> HD & TrueColor ASCII Art
  customAsciiArt: string[];
  customAsciiColorRows: AsciiColorCell[][];
  asciiColorMode: boolean;
  asciiCharset: AsciiCharset;
  asciiWidth: number;
  asciiInvert: boolean;
  asciiBrightness: number;
  asciiContrast: number;
  asciiSharpness: number;
  asciiDither: boolean;
  asciiGrayscale: boolean;
  asciiFileName: string;
  asciiArtSource: 'canvas' | 'paste';

  // Animations (3D & 1D)
  animation3D: AnimationStyle3D;
  animation1D: AnimationStyle1D;
  animationSpeed: AnimationSpeed;
  matrixRows: number;
  scanlineEffect: boolean;

  // Device & Info
  defaultPreviewDevice: DeviceTarget;
  targetDevices: DeviceTarget[];
  infoModules: InfoModules;
  customFields: CustomField[];
  previewBatteryPercent: number;
  previewCharging: boolean;

  // Shell Extras
  enableSyntaxHighlight: boolean;
  enableAutosuggest: boolean;
  enableGitDirty: boolean;
  enableAmoledBlack: boolean;
}

export interface SavedPreset {
  id: string;
  name: string;
  createdAt: string;
  config: TerminalConfig;
}

export interface RepoFile {
  path: string;
  language: 'markdown' | 'bash' | 'powershell' | 'cpp' | 'ini' | 'svg' | 'text';
  description: string;
  content: string;
}

export interface TechItem {
  name: string;
  category: 'languages' | 'frontend' | 'backend' | 'cloud' | 'data' | 'security' | 'design';
  featured?: boolean;
  badgeColor: string;
  logo?: string;
}

export interface SocialLink {
  id: string;
  name: string;
  handle: string;
  url: string;
  kind: 'social' | 'contact' | 'support';
  accent: string;
  isEmail?: boolean;
}

export interface ProfileReadmeConfig {
  displayName: string;
  githubUsername: string;
  tagline: string;
  workingOn: string;
  collaborateOn: string;
  learning: string;
  askMeAbout: string;
  funFact: string;
  email: string;
  showStats: boolean;
  showStreak: boolean;
  showTopLangs: boolean;
  showVisitorCount: boolean;
  showCoffee: boolean;
  coffeeHandle: string;
  selectedTech: string[];
  selectedSocialIds: string[];
}
