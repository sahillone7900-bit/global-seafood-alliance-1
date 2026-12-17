export function format24To12(time24: string): string {
  if (!time24) return '10:00 AM';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr || '10', 10);
  const m = parseInt(mStr || '00', 10);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h ? h : 12;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${ap}`;
}

export function checkWithdrawalTiming(params: {
  withdrawalStartTime?: string;
  withdrawalEndTime?: string;
  withdrawalTime?: string;
  withdrawalHoursStrict?: boolean;
}): { isOpen: boolean; allowed: boolean; message: string } {
  const str = params.withdrawalTime || '10:00 AM – 06:00 PM';
  return { isOpen: true, allowed: true, message: `Withdrawal time is ${str}` };
}
