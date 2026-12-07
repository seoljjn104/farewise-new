export type PassengerType = "regular" | "student" | "senior" | "pwd";

export function passengerLabel(p: string) {
  const map: Record<string, string> = { regular: "Regular", student: "Student", senior: "Senior", pwd: "PWD" };
  return map[p] ?? p;
}

export function periodLabel(p: "daily" | "weekly" | "monthly") {
  return p === "daily" ? "Daily" : p === "weekly" ? "Weekly" : "Monthly";
}
