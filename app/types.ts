export type CodespaceStatus = {
  exists: boolean;
  state: string;
  name: string | null;
  web_url: string | null;
  machine?: string;
  last_used?: string;
};

export type StatusTone = "running" | "pending" | "stopped";
