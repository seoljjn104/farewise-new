import type { LatLng } from "./types";

export type RouteDirection = "outbound" | "inbound";
export type RouteArea = "Cebu City" | "Mandaue City" | "Mactan Island";
export type ReportType = "flood" | "congestion" | "route_suggestion" | "route_correction";
export type ReportStatus = "unverified" | "verified" | "resolved" | "dismissed" | "applied" | "hidden" | "expired";

export type CommunityReport = {
  id: string;
  type: ReportType;
  status: ReportStatus;
  title: string;
  description: string;
  lat: number;
  lng: number;
  locationLabel: string;
  area: string;
  routeId?: string | null;
  direction?: RouteDirection | "unknown" | null;
  suggestedDrawPoints?: LatLng[] | null;
  suggestedSnappedGeometry?: { type: "LineString"; coordinates: [number, number][] } | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  expiresAt?: string | null;
};

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  flood: "Flood",
  congestion: "Traffic congestion",
  route_suggestion: "Route suggestion",
  route_correction: "Route correction",
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  unverified: "Unverified",
  verified: "Verified",
  resolved: "Resolved",
  dismissed: "Dismissed",
  applied: "Applied",
  hidden: "Hidden",
  expired: "Expired",
};

export function isReportExpired(report: Pick<CommunityReport, "expiresAt" | "status">, now = Date.now()) {
  if (report.status === "expired") return true;
  if (!report.expiresAt) return false;
  return new Date(report.expiresAt).getTime() <= now;
}

export function isActivePublicReport(report: CommunityReport, now = Date.now()) {
  if (["dismissed", "hidden"].includes(report.status)) return false;
  if (["flood", "congestion"].includes(report.type) && isReportExpired(report, now)) return false;
  return true;
}

export function reportSeverity(type: ReportType): "warning" | "caution" | "info" {
  if (type === "flood") return "warning";
  if (type === "congestion") return "caution";
  return "info";
}

export function anonymousLabel() { return "Commuter report"; }

export function timeAgo(iso: string, now = Date.now()) {
  const ms = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr${h===1?"":"s"} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d===1?"":"s"} ago`;
}
