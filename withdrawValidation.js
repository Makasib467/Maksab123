const WITHDRAW_CONFIG = {
  startHour: 9,        // 9:00 ص
  endHour: 20,       // 8:00 م
  timezone: "Asia/Damascus",
  minAmount: 0,
};

function getSystemHour(timeZone = WITHDRAW_CONFIG.timezone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  return Number(parts.find((p) => p.type === "hour")?.value ?? 0);
}

function validateWithdrawalRequest({
  amount,
  accountInfo,
  availableBalance,
  hasPendingWithdrawal,
}) {
  const hour = getSystemHour();
  const inWindow = hour >= WITHDRAW_CONFIG.startHour && hour < WITHDRAW_CONFIG.endHour;

  if (!inWindow) {
    return {
      ok: false,
      code: "WINDOW_CLOSED",
      message: "نافذة السحب مغلقة حالياً — تُفتح يومياً من 9:00 ص إلى 8:00 م",
    };
  }
  if (hasPendingWithdrawal) {
    return {
      ok: false,
      code: "PENDING_EXISTS",
      message: "لديك طلب سحب قيد المراجعة؛ يمكنك إرسال طلب جديد بعد إغلاقه",
    };
  }
  if (!accountInfo || !accountInfo.trim()) {
    return {
      ok: false,
      code: "MISSING_ACCOUNT",
      message: "يرجى إدخال بيانات حساب الاستلام",
    };
  }
  if (!(amount > 0) || amount < WITHDRAW_CONFIG.minAmount) {
    return {
      ok: false,
      code: "INVALID_AMOUNT",
      message: "المبلغ غير صالح",
    };
  }
  if (amount > availableBalance) {
    return {
      ok: false,
      code: "INSUFFICIENT_BALANCE",
      message: "الرصيد المتاح للسحب غير كافٍ",
    };
  }
  return { ok: true };
}

module.exports = {
  WITHDRAW_CONFIG,
  getSystemHour,
  validateWithdrawalRequest,
};
