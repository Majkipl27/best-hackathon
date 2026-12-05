import type { StatusTone } from "@/components/status-badge";
import type { AnnouncementStatus, ConnectionStatus } from "@/lib/types";

export const ANNOUNCEMENT_TONE: Record<AnnouncementStatus, StatusTone> = {
  open: "waiting",
  matched: "active",
  done: "done",
  cancelled: "off",
};

export const CONNECTION_TONE: Record<ConnectionStatus, StatusTone> = {
  offered: "waiting",
  accepted: "active",
  declined: "off",
  done: "done",
  problem: "problem",
  cancelled: "off",
};
