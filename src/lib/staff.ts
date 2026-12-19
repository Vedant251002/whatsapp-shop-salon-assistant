/** Name shown when someone acts from the dashboard. */
export function staffName(): string {
  return process.env.DASHBOARD_STAFF_NAME ?? "Front desk";
}
