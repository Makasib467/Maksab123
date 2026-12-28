// maksab-whatsapp.js
// مكسب | Maksab (v4) - أدوات تأكيد شام كاش عبر واتساب ونسخ رقم الطلب

const MAKSAB_WHATSAPP_CONFIG = {
  adminPhone: "963941725705",         // الرقم الاحتياطي / العام (بدون + أو أصفار بادئة)
  depositAdminPhone: "963941725705",  // رقم واتساب المخصص لطلبات الإيداع
  withdrawAdminPhone: "963941725707", // رقم واتساب المخصص لطلبات السحب
  brandName: "مكسب | Maksab",
  defaultContainerId: "shamcash-wa-box",
  note: "الاعتماد النهائي أو الرفض وتحديث الرصيد يتم من لوحة الإدارة فقط."
};

function sanitizePhoneNumber(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function isConfiguredPhone(phone) {
  const raw = String(phone || "").trim();
  const digits = sanitizePhoneNumber(raw);
  return Boolean(digits) && !raw.toUpperCase().includes("X");
}

function getTargetPhone(type, customPhone) {
  if (customPhone && isConfiguredPhone(customPhone)) {
    return sanitizePhoneNumber(customPhone);
  }
  const byType =
    type === "deposit"
      ? MAKSAB_WHATSAPP_CONFIG.depositAdminPhone
      : MAKSAB_WHATSAPP_CONFIG.withdrawAdminPhone;

  if (isConfiguredPhone(byType)) {
    return sanitizePhoneNumber(byType);
  }
  return sanitizePhoneNumber(MAKSAB_WHATSAPP_CONFIG.adminPhone);
}

function getChannelLabel(type, targetPhone) {
  const roleLabel = type === "deposit" ? "رقم الإيداع المعتمد" : "رقم السحب المعتمد";
  if (targetPhone && isConfiguredPhone(targetPhone)) {
    return `قناة ${roleLabel}: ${targetPhone}`;
  }
  return `موجّه إلى ${roleLabel} (يرجى ضبط الرقم في الإعدادات)`;
}

function buildShamCashWhatsAppLink({ type, txId, amountSyp, account, phone }) {
  const adminPhone = getTargetPhone(type, phone);
  const safeTxId = String(txId || "").trim();
  const safeAmount = String(amountSyp ?? "").trim();
  const safeAccount = String(account || "").trim();

  const lines =
    type === "deposit"
      ? [
          `مرحباً دعم ${MAKSAB_WHATSAPP_CONFIG.brandName}، أود تأكيد طلب إيداع عبر شام كاش:`,
          `• رقم الطلب: ${safeTxId}`,
          `• المبلغ: ${safeAmount} ل.س`,
          `• الحساب/المرسل منه: ${safeAccount}`,
          "سأرفق صورة الإيصال هنا، وبانتظار الاعتماد من لوحة الإدارة."
        ]
      : [
          `مرحباً دعم ${MAKSAB_WHATSAPP_CONFIG.brandName}، أود متابعة طلب السحب عبر شام كاش:`,
          `• رقم الطلب: ${safeTxId}`,
          `• المبلغ: ${safeAmount} ل.س`,
          `• محفظة الاستلام: ${safeAccount}`,
          "ملاحظة: الطلب حالياً قيد المراجعة في النظام والاعتماد النهائي يتم من الإدارة."
        ];

  return `https://wa.me/${adminPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

async function copyOrderId(txId, onDone) {
  const value = String(txId || "").trim();
  if (!value) {
    if (typeof onDone === "function") onDone(false);
    return false;
  }

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(value);
    } else {
      const temp = document.createElement("textarea");
      temp.value = value;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.top = "-9999px";
      temp.style.left = "-9999px";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
    }
    if (typeof onDone === "function") onDone(true);
    return true;
  } catch (err) {
    if (typeof onDone === "function") onDone(false);
    return false;
  }
}

function renderShamCashConfirmBox(container, payload) {
  const target =
    typeof container === "string" ? document.getElementById(container) : container;
  if (!target || !payload) return;

  const { type = "deposit", txId = "", amountSyp = "", account = "", phone } = payload;
  const targetPhone = getTargetPhone(type, phone);
  const waUrl = buildShamCashWhatsAppLink({ type, txId, amountSyp, account, phone });

  target.innerHTML = "";
  target.dir = "rtl";

  const box = document.createElement("div");
  box.style.cssText = [
    "border:1px solid #e5e7eb",
    "border-radius:12px",
    "padding:12px",
    "margin-top:10px",
    "background:#ffffff",
    "display:flex",
    "flex-direction:column",
    "gap:8px",
    "font-family:inherit"
  ].join(";");

  const title = document.createElement("div");
  title.style.cssText = "font-weight:700;font-size:14px;color:#111827;";
  title.textContent = `رقم الطلب: ${txId}`;

  const channelLine = document.createElement("div");
  channelLine.style.cssText = "font-size:12px;color:#065f46;font-weight:600;line-height:1.4;";
  channelLine.textContent = getChannelLabel(type, targetPhone);

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;align-items:center;";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.textContent = "نسخ الرقم";
  copyBtn.style.cssText = [
    "padding:8px 12px",
    "border-radius:8px",
    "border:1px solid #d1d5db",
    "background:#f9fafb",
    "color:#111827",
    "cursor:pointer",
    "font-weight:600",
    "font-size:13px"
  ].join(";");

  copyBtn.addEventListener("click", () => {
    const prev = copyBtn.textContent;
    copyOrderId(txId, (ok) => {
      copyBtn.textContent = ok ? "تم النسخ" : "تعذر النسخ";
      setTimeout(() => {
        copyBtn.textContent = prev;
      }, 1800);
    });
  });

  const waLink = document.createElement("a");
  waLink.href = waUrl;
  waLink.target = "_blank";
  waLink.rel = "noopener noreferrer";
  waLink.textContent =
    type === "deposit" ? "إرسال الإيصال عبر واتساب" : "تأكيد / متابعة عبر واتساب";
  waLink.style.cssText = [
    "padding:8px 12px",
    "border-radius:8px",
    "background:#16a34a",
    "color:#ffffff",
    "text-decoration:none",
    "font-weight:600",
    "font-size:13px",
    "display:inline-flex",
    "align-items:center"
  ].join(";");

  const note = document.createElement("div");
  note.style.cssText = "font-size:12px;color:#6b7280;line-height:1.5;";
  note.textContent = MAKSAB_WHATSAPP_CONFIG.note;

  actions.appendChild(copyBtn);
  actions.appendChild(waLink);
  box.appendChild(title);
  box.appendChild(channelLine);
  box.appendChild(actions);
  box.appendChild(note);
  target.appendChild(box);
}

function showShamCashWhatsAppConfirm(payload, containerId) {
  const id = containerId || MAKSAB_WHATSAPP_CONFIG.defaultContainerId;
  renderShamCashConfirmBox(id, payload);
}

window.MAKSAB_WHATSAPP_CONFIG = MAKSAB_WHATSAPP_CONFIG;
window.buildShamCashWhatsAppLink = buildShamCashWhatsAppLink;
window.copyOrderId = copyOrderId;
window.renderShamCashConfirmBox = renderShamCashConfirmBox;
window.showShamCashWhatsAppConfirm = showShamCashWhatsAppConfirm;
