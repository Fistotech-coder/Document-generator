const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];

const TENS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
];

function convertTwoDigits(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
}

function convertThreeDigits(n) {
  if (n === 0) return '';
  if (n < 100) return convertTwoDigits(n);
  return ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convertTwoDigits(n % 100) : '');
}

export function numberToIndianWords(amount) {
  const num = Math.round(Number(amount) || 0);
  if (num === 0) return 'Rupees Zero Only';
  if (num < 0) return 'Rupees Minus ' + numberToIndianWords(Math.abs(num)).replace(/^Rupees\s/, '');

  let n = num;
  const parts = [];

  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  if (crore > 0) parts.push(convertTwoDigits(crore) + ' Crore');

  const lakh = Math.floor(n / 100000);
  n %= 100000;
  if (lakh > 0) parts.push(convertTwoDigits(lakh) + ' Lakh');

  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (thousand > 0) parts.push(convertTwoDigits(thousand) + ' Thousand');

  if (n > 0) parts.push(convertThreeDigits(n));

  return 'Rupees ' + parts.join(' ').trim() + ' Only';
}

export function calculateExperience(startDate, endDate) {
  if (!startDate || !endDate) return '0 Months';
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return '0 Months';

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'Year' : 'Years'}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? 'Month' : 'Months'}`);
  if (days > 0 && years === 0) parts.push(`${days} ${days === 1 ? 'Day' : 'Days'}`);

  return parts.length > 0 ? parts.join(' ') : '0 Days';
}

export function calculateIncrement(currentSalary, revisedSalary) {
  const curr = Number(currentSalary) || 0;
  const rev = Number(revisedSalary) || 0;
  const incrementAmount = Math.max(0, rev - curr);
  const incrementPercentage = curr > 0 ? ((incrementAmount / curr) * 100).toFixed(2) : '0.00';
  const revisedAnnualCTC = rev * 12;

  return {
    incrementAmount,
    incrementPercentage,
    revisedAnnualCTC,
  };
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

