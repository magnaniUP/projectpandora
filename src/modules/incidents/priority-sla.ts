import {
  IncidentImpact,
  IncidentPriority,
  IncidentSlaStatus,
  IncidentStatus,
  IncidentUrgency,
} from "@/types/database";

export const DEFAULT_PRIORITY_MATRIX: Record<
  IncidentImpact,
  Record<IncidentUrgency, IncidentPriority>
> = {
  high: { high: "P1", medium: "P2", low: "P3" },
  medium: { high: "P2", medium: "P3", low: "P4" },
  low: { high: "P3", medium: "P4", low: "P4" },
};

export function calculatePriorityFromMatrix(
  impact: IncidentImpact,
  urgency: IncidentUrgency,
  customEntries?: Array<{
    impact: IncidentImpact;
    urgency: IncidentUrgency;
    priority: IncidentPriority;
  }>
): IncidentPriority {
  const custom = customEntries?.find(
    (e) => e.impact === impact && e.urgency === urgency
  );
  if (custom) return custom.priority;
  return DEFAULT_PRIORITY_MATRIX[impact][urgency];
}

export interface SlaCalendarConfig {
  calendarType: "24x7" | "business_hours";
  businessStartHour: number;
  businessEndHour: number;
  businessDays: number[]; // 0=Sun..6=Sat
}

export const DEFAULT_SLA_BY_PRIORITY: Record<
  IncidentPriority,
  { firstResponseMinutes: number; resolutionMinutes: number }
> = {
  P1: { firstResponseMinutes: 15, resolutionMinutes: 240 },
  P2: { firstResponseMinutes: 60, resolutionMinutes: 480 },
  P3: { firstResponseMinutes: 240, resolutionMinutes: 1440 },
  P4: { firstResponseMinutes: 480, resolutionMinutes: 2880 },
};

/**
 * Calcula a data limite somando minutos úteis ou corridos (24x7) sem simulação de relógio.
 */
export function addSlaMinutes(
  startDate: Date,
  minutes: number,
  calendar: SlaCalendarConfig
): Date {
  if (calendar.calendarType === "24x7") {
    return new Date(startDate.getTime() + minutes * 60 * 1000);
  }

  const startH = Math.max(0, Math.min(23, calendar.businessStartHour));
  const endH = Math.max(startH + 1, Math.min(24, calendar.businessEndHour));
  const daysSet = new Set(
    calendar.businessDays.length > 0 ? calendar.businessDays : [1, 2, 3, 4, 5]
  );

  let remaining = minutes;
  const cursor = new Date(startDate.getTime());

  // Avança minuto a minuto em blocos por dia útil (seguro até vários dias)
  let guard = 0;
  while (remaining > 0 && guard < 365) {
    guard++;
    const dayOfWeek = cursor.getDay();
    if (!daysSet.has(dayOfWeek)) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(startH, 0, 0, 0);
      continue;
    }

    const dayStart = new Date(cursor);
    dayStart.setHours(startH, 0, 0, 0);
    const dayEnd = new Date(cursor);
    dayEnd.setHours(endH, 0, 0, 0);

    if (cursor < dayStart) {
      cursor.setTime(dayStart.getTime());
    }
    if (cursor >= dayEnd) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(startH, 0, 0, 0);
      continue;
    }

    const availMins = Math.floor((dayEnd.getTime() - cursor.getTime()) / 60000);
    if (remaining <= availMins) {
      return new Date(cursor.getTime() + remaining * 60000);
    }

    remaining -= availMins;
    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(startH, 0, 0, 0);
  }

  return cursor;
}

export const SLA_PAUSED_STATUSES: IncidentStatus[] = ["pending", "on_hold"];

export function evaluateLiveSlaStatus(input: {
  status: IncidentStatus;
  openedAt: string;
  resolutionDueAt: string | null;
  resolvedAt: string | null;
  pausedSeconds: number;
  slaPausedAt: string | null;
  now?: Date;
}): {
  slaStatus: IncidentSlaStatus;
  elapsedMinutes: number;
  remainingMinutes: number | null;
} {
  const now = input.now ?? new Date();
  const openedTs = new Date(input.openedAt).getTime();

  const currentPauseExtra =
    input.slaPausedAt && SLA_PAUSED_STATUSES.includes(input.status)
      ? Math.max(0, Math.floor((now.getTime() - new Date(input.slaPausedAt).getTime()) / 1000))
      : 0;
  const totalPausedMs = (input.pausedSeconds + currentPauseExtra) * 1000;

  if (
    input.status === "resolved" ||
    input.status === "closed" ||
    input.status === "cancelled"
  ) {
    const endTs = input.resolvedAt ? new Date(input.resolvedAt).getTime() : now.getTime();
    const elapsedMinutes = Math.max(0, Math.round((endTs - openedTs - totalPausedMs) / 60000));
    if (!input.resolutionDueAt) {
      return { slaStatus: "completed", elapsedMinutes, remainingMinutes: 0 };
    }
    const effectiveDueTs = new Date(input.resolutionDueAt).getTime() + totalPausedMs;
    return {
      slaStatus: endTs > effectiveDueTs ? "breached" : "completed",
      elapsedMinutes,
      remainingMinutes: Math.round((effectiveDueTs - endTs) / 60000),
    };
  }

  const elapsedMinutes = Math.max(
    0,
    Math.round((now.getTime() - openedTs - totalPausedMs) / 60000)
  );

  if (SLA_PAUSED_STATUSES.includes(input.status)) {
    const remainingMinutes = input.resolutionDueAt
      ? Math.round(
          (new Date(input.resolutionDueAt).getTime() + totalPausedMs - now.getTime()) /
            60000
        )
      : null;
    return { slaStatus: "paused", elapsedMinutes, remainingMinutes };
  }

  if (!input.resolutionDueAt) {
    return { slaStatus: "within_sla", elapsedMinutes, remainingMinutes: null };
  }

  const effectiveDueTs = new Date(input.resolutionDueAt).getTime() + totalPausedMs;
  const remainingMinutes = Math.round((effectiveDueTs - now.getTime()) / 60000);
  const totalWindowMs = Math.max(1, effectiveDueTs - openedTs);
  const pctRemaining = (effectiveDueTs - now.getTime()) / totalWindowMs;

  if (remainingMinutes < 0) {
    return { slaStatus: "breached", elapsedMinutes, remainingMinutes };
  }
  if (pctRemaining <= 0.25) {
    return { slaStatus: "at_risk", elapsedMinutes, remainingMinutes };
  }
  return { slaStatus: "within_sla", elapsedMinutes, remainingMinutes };
}
