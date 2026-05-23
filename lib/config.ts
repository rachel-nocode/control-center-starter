/**
 * App branding — customize via .env.local or ask your AI agent to update these.
 *
 * NEXT_PUBLIC_* vars are safe to expose to the browser (no API keys here).
 */
export const appConfig = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "MASTER CONTROL",
  appShort: process.env.NEXT_PUBLIC_APP_SHORT ?? "MC",
  callsign: process.env.NEXT_PUBLIC_CALLSIGN ?? "PILOT-1",
  nodeId: process.env.NEXT_PUBLIC_NODE_ID ?? "MC-001",
  footerId: process.env.NEXT_PUBLIC_FOOTER_ID ?? "COMMAND_CENTER",
  tagline: process.env.NEXT_PUBLIC_TAGLINE ?? "PERSONAL COMMAND CENTER",
} as const;

export const BANNER = `███╗   ███╗ █████╗ ███████╗████████╗███████╗██████╗      ██████╗ ██████╗ ███╗   ██╗████████╗██████╗  ██████╗ ██╗
████╗ ████║██╔══██╗██╔════╝╚══██╔══╝██╔════╝██╔══██╗    ██╔════╝██╔═══██╗████╗  ██║╚══██╔══╝██╔══██╗██╔═══██╗██║
██╔████╔██║███████║███████╗   ██║   █████╗  ██████╔╝    ██║     ██║   ██║██╔██╗ ██║   ██║   ██████╔╝██║   ██║██║
██║╚██╔╝██║██╔══██║╚════██║   ██║   ██╔══╝  ██╔══██╗    ██║     ██║   ██║██║╚██╗██║   ██║   ██╔══██╗██║   ██║██║
██║ ╚═╝ ██║██║  ██║███████║   ██║   ███████╗██║  ██║    ╚██████╗╚██████╔╝██║ ╚████║   ██║   ██║  ██║╚██████╔╝███████╗
╚═╝     ╚═╝╚═╝  ╚═╝╚══════╝   ╚═╝   ╚══════╝╚═╝  ╚═╝     ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝`;

export const ROCKET = `    /\\
   /  \\
   |==|
   |MC|
   |  |
  /|##|\\
 / |##| \\
   /  \\
  '''''`;
