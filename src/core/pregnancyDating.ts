import { addDays, daysBetween, longDate } from './dateUtil';

export const FULL_TERM_DAYS = 280;

export interface Dating {
  dueDate: Date;
  assumption: string;
}

export function dueFromLmp(lmp: Date): Dating {
  return {
    dueDate: addDays(lmp, FULL_TERM_DAYS),
    assumption: `Assumes a first day of last period of ${longDate(lmp)} and ovulation around mid-cycle. Dating can be revised by an ultrasound or clinician.`,
  };
}

export function dueFromUltrasound(scanDate: Date, gaDays: number): Dating {
  return {
    dueDate: addDays(scanDate, FULL_TERM_DAYS - gaDays),
    assumption: `Uses the gestational age reported at the ultrasound on ${longDate(scanDate)}. Your clinician may revise this.`,
  };
}

export function dueFromClinician(due: Date): Dating {
  return {
    dueDate: due,
    assumption: 'Due date provided by your clinician.',
  };
}

export function gestationalAge(dueDate: Date, asOf: Date): { weeks: number; days: number } {
  const total = Math.max(0, FULL_TERM_DAYS - daysBetween(asOf, dueDate));
  return { weeks: Math.floor(total / 7), days: total % 7 };
}

export function trimesterOf(weeks: number): string {
  if (weeks < 14) return 'First trimester';
  if (weeks < 28) return 'Second trimester';
  return 'Third trimester';
}
