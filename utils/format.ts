export const naira = (v: number | string) => `₦${Number(v).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
export const dateOf = (iso: string) => new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
