(() => {
  const PAID_TASKS = [
    {
      id: "vip1_daily",
      title: "مهمة VIP 1 اليومية",
      tierLabel: "VIP 1",
      vipUnlockSyp: 1500,
      rewardSyp: 700,
      url: "https://example.com/task-vip1",
      proofHint: "أدخل اسم حسابك أو رقم التفاعل بعد إتمام المهمة."
    },
    {
      id: "vip2_daily",
      title: "مهمة VIP 2 اليومية",
      tierLabel: "VIP 2",
      vipUnlockSyp: 5000,
      rewardSyp: 2400,
      url: "https://example.com/task-vip2",
      proofHint: "أدخل رابط التفاعل أو اسم الحساب المنفّذ للمهمة."
    },
    {
      id: "vip3_daily",
      title: "مهمة VIP 3 اليومية",
      tierLabel: "VIP 3",
      vipUnlockSyp: 9000,
      rewardSyp: 4500,
      url: "https://example.com/task-vip3",
      proofHint: "أدخل مرجع التنفيذ أو اسم الحساب مع تأكيد الإتمام."
    }
  ];

  const openedTasks = new Map();
  let activeTask = null;

  function getCycleKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getDeviceId() {
    const key = "maksab_device_id_v4";
    let id = localStorage.getItem(key);
    if (!id) {
      id = "dev_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
      localStorage.setItem(key, id);
    }
    return id;
  }

  function getUserContext() {
    const state = window.maksabState || window.currentUser || null;
    if (!state) return null;
    const userDocId = state.docId || state.userDocId || state.id || "";
    const userName = state.name || state.userName || userDocId;
    const totalDepositedSyp = Number(state.totalDepositedSyp || 0);
    if (!userDocId) return null;
    return { userDocId, userName, totalDepositedSyp };
  }

  async function loadSubmissionsMap(userDocId, cycleKey) {
    const db = window.db || (window.firebase && firebase.firestore ? firebase.firestore() : null);
    const map = new Map();
    if (!db || !userDocId) return map;

    const snap = await db
      .collection("task_submissions")
      .where("userDocId", "==", userDocId)
      .where("cycleKey", "==", cycleKey)
      .get();

    snap.forEach((doc) => {
      const data = doc.data();
      if (data.taskId) map.set(data.taskId, { id: doc.id, ...data });
    });
    return map;
  }

  function openProofModal(task) {
    activeTask = task;
    const modal = document.getElementById("proofModal");
    const title = document.getElementById("proofModalTitle");
    const hint = document.getElementById("proofModalHint");
    const input = document.getElementById("proofInput");
    if (!modal || !title || !hint || !input) return;

    title.textContent = `إثبات ${task.title} (${task.rewardSyp.toLocaleString("ar-SY")} ل.س)`;
    hint.textContent = task.proofHint;
    input.value = "";
    modal.classList.remove("hidden");
    input.focus();
  }

  function closeProofModal() {
    activeTask = null;
    const modal = document.getElementById("proofModal");
    if (modal) modal.classList.add("hidden");
  }

  async function submitProof() {
    const db = window.db || (window.firebase && firebase.firestore ? firebase.firestore() : null);
    const user = getUserContext();
    const input = document.getElementById("proofInput");
    const proofText = (input?.value || "").trim();

    if (!db) return alert("قاعدة بيانات Firestore غير مهيأة.");
    if (!user) return alert("سجّل الدخول أولاً لإرسال الإثبات.");
    if (!activeTask) return;

    if (user.totalDepositedSyp < activeTask.vipUnlockSyp) {
      return alert(`هذه المهمة تتطلب إيداعاً معتمداً لا يقل عن ${activeTask.vipUnlockSyp.toLocaleString("ar-SY")} ل.س.`);
    }

    const cycleKey = getCycleKey();
    const openKey = `${user.userDocId}_${activeTask.id}_${cycleKey}`;
    if (!openedTasks.has(openKey)) {
      return alert("افتح رابط المهمة أولاً قبل إرسال الإثبات.");
    }

    if (proofText.length < 3) {
      return alert("يرجى إدخال إثبات واضح (3 أحرف على الأقل).");
    }

    const submissionId = `${user.userDocId}_${activeTask.id}_${cycleKey}`;
    const docRef = db.collection("task_submissions").doc(submissionId);

    try {
      await db.runTransaction(async (t) => {
        const existing = await t.get(docRef);
        if (existing.exists) {
          throw new Error("تم إرسال طلب لهذه المهمة في دورة اليوم مسبقاً.");
        }
        t.set(docRef, {
          submissionKey: submissionId,
          userDocId: user.userDocId,
          userName: user.userName,
          deviceId: getDeviceId(),
          taskId: activeTask.id,
          taskTitle: activeTask.title,
          tierLabel: activeTask.tierLabel,
          requiredDepositSyp: activeTask.vipUnlockSyp,
          rewardSyp: activeTask.rewardSyp,
          cycleKey,
          proofText,
          openedAt: openedTasks.get(openKey),
          status: "pending",
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });

      closeProofModal();
      alert("تم إرسال إثبات المهمة للمراجعة. لن تُضاف المكافأة إلا بعد اعتماد الإدارة.");
      await renderPaidTasks();
    } catch (err) {
      alert(err?.message || "تعذر إرسال الإثبات.");
    }
  }

  async function renderPaidTasks() {
    const container = document.getElementById("paidTasksList");
    if (!container) return;

    const user = getUserContext();
    const cycleKey = getCycleKey();
    const dep = user ? user.totalDepositedSyp : 0;
    const subMap = user ? await loadSubmissionsMap(user.userDocId, cycleKey) : new Map();

    container.innerHTML = PAID_TASKS.map((task) => {
      const unlocked = Boolean(user) && dep >= task.vipUnlockSyp;
      const existing = subMap.get(task.id);
      const status = existing?.status || null;
      const openKey = user ? `${user.userDocId}_${task.id}_${cycleKey}` : "";
      const wasOpened = openKey && openedTasks.has(openKey);

      let statusBadge = unlocked ? "متاحة اليوم" : `مقفلة (يتطلب ${task.vipUnlockSyp.toLocaleString("ar-SY")} ل.س)`;
      if (status === "pending") statusBadge = "قيد المراجعة";
      if (status === "approved") statusBadge = "معتمدة لليوم";
      if (status === "rejected") statusBadge = "مرفوضة — راجع الإدارة";

      return `
        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin-bottom:10px;background:#fff">
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong>${task.title}</strong>
            <span style="font-size:12px;font-weight:700">${statusBadge}</span>
          </div>
          <div style="font-size:12.5px;color:#475569;margin:6px 0">
            الشرط: إيداع ≥ ${task.vipUnlockSyp.toLocaleString("ar-SY")} ل.س • المكافأة: ${task.rewardSyp.toLocaleString("ar-SY")} ل.س • الدورة: ${cycleKey}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" data-open-task="${task.id}" ${!unlocked || status === "approved" ? "disabled" : ""} style="padding:8px 12px;border-radius:9px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer">
              فتح المهمة
            </button>
            <button type="button" data-proof-task="${task.id}" ${!unlocked || !wasOpened || status === "pending" || status === "approved" ? "disabled" : ""} style="padding:8px 12px;border-radius:9px;border:0;background:#ea580c;color:#fff;font-weight:700;cursor:pointer">
              إرسال إثبات
            </button>
          </div>
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-open-task]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const task = PAID_TASKS.find((t) => t.id === btn.dataset.openTask);
        const u = getUserContext();
        if (!task || !u) return;
        const key = `${u.userDocId}_${task.id}_${getCycleKey()}`;
        openedTasks.set(key, new Date().toISOString());
        window.open(task.url, "_blank", "noopener,noreferrer");
        renderPaidTasks();
      });
    });

    container.querySelectorAll("[data-proof-task]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const task = PAID_TASKS.find((t) => t.id === btn.dataset.proofTask);
        if (task) openProofModal(task);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("cancelProofBtn")?.addEventListener("click", closeProofModal);
    document.getElementById("submitProofBtn")?.addEventListener("click", submitProof);
    renderPaidTasks();
  });

  window.maksabRenderPaidTasks = renderPaidTasks;
})();
