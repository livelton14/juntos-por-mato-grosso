const phonePixKey = "+5566992584452";
const randomPixKey = "1cc8f238-9aa9-4348-8434-c690f635af10";
const amountDisplay = document.querySelector("#chosen-amount");
const amountInput = document.querySelector("#custom-amount");
const copyButton = document.querySelector("#copy-pix");
const copyFeedback = document.querySelector("#copy-feedback");
const keyFeedback = document.querySelector("#key-feedback");
const manualPixCode = document.querySelector("#manual-pix-code");
const qrCanvas = document.querySelector("#payment-qr");
const qrContext = qrCanvas.getContext("2d");
let selectedAmount = 5;
let lastSuggestedAmount = 5;

const campaignName = new URLSearchParams(window.location.search).get("campanha");
if (campaignName) {
  document.querySelector("#payment-campaign").textContent = `Sua contribuição para: ${campaignName}`;
}

function tlv(tag, value) {
  return `${tag}${String(value.length).padStart(2, "0")}${value}`;
}

function buildPixPayload(key, amount) {
  const merchantAccount = tlv("00", "br.gov.bcb.pix") + tlv("01", key);
  const payload = [
    tlv("00", "01"),
    tlv("01", "11"),
    tlv("26", merchantAccount),
    tlv("52", "0000"),
    tlv("53", "986"),
    tlv("54", amount.toFixed(2)),
    tlv("58", "BR"),
    tlv("59", "GOVERNO DE MATO GROSSO"),
    tlv("60", "CUIABA"),
    tlv("62", tlv("05", "***")),
    "6304"
  ].join("");

  let crc = 0xffff;
  for (const character of payload) {
    crc ^= character.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return `${payload}${crc.toString(16).toUpperCase().padStart(4, "0")}`;
}

function renderQrCode() {
  qrContext.clearRect(0, 0, qrCanvas.width, qrCanvas.height);
  if (selectedAmount === null) return;

  const qr = qrcode(0, "M");
  qr.addData(buildPixPayload(phonePixKey, selectedAmount), "Byte");
  qr.make();

  const quietZone = 4;
  const moduleSize = 4;
  const moduleCount = qr.getModuleCount();
  const canvasSize = (moduleCount + quietZone * 2) * moduleSize;
  qrCanvas.width = canvasSize;
  qrCanvas.height = canvasSize;
  qrContext.fillStyle = "#fff";
  qrContext.fillRect(0, 0, canvasSize, canvasSize);
  qrContext.fillStyle = "#000";

  for (let row = 0; row < moduleCount; row += 1) {
    for (let column = 0; column < moduleCount; column += 1) {
      if (qr.isDark(row, column)) {
        qrContext.fillRect(
          (column + quietZone) * moduleSize,
          (row + quietZone) * moduleSize,
          moduleSize,
          moduleSize
        );
      }
    }
  }
}

function showAmount(amount) {
  selectedAmount = amount;
  amountDisplay.textContent = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(amount);
  copyButton.disabled = false;
  renderQrCode();
}

function clearAmountSelection() {
  selectedAmount = null;
  amountDisplay.textContent = "Mínimo R$ 5,00";
  copyButton.disabled = true;
  renderQrCode();
}

document.querySelectorAll("[data-amount]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-amount]").forEach((item) => item.classList.remove("selected"));
    button.classList.add("selected");
    amountInput.value = "";
    amountInput.setCustomValidity("");
    lastSuggestedAmount = Number(button.dataset.amount);
    showAmount(lastSuggestedAmount);
  });
});

amountInput.addEventListener("input", () => {
  document.querySelectorAll("[data-amount]").forEach((item) => item.classList.remove("selected"));
  const amount = Number(amountInput.value);
  if (amountInput.value && amount < 5) {
    amountInput.setCustomValidity("A doação mínima é R$ 5,00.");
    amountInput.reportValidity();
    clearAmountSelection();
    return;
  }
  amountInput.setCustomValidity("");
  if (!amountInput.value) {
    const suggestedButton = document.querySelector(`[data-amount="${lastSuggestedAmount}"]`);
    if (suggestedButton) suggestedButton.classList.add("selected");
    showAmount(lastSuggestedAmount);
  } else if (Number.isFinite(amount) && amount >= 5) {
    showAmount(amount);
  }
});

async function copyText(value, feedback, successMessage, fallbackInput) {
  try {
    await navigator.clipboard.writeText(value);
    feedback.textContent = successMessage;
  } catch {
    feedback.textContent = "Não foi possível copiar automaticamente. Copie o texto exibido abaixo.";
    if (fallbackInput) {
      fallbackInput.value = value;
      document.querySelector("#pix-code-fallback").hidden = false;
      fallbackInput.focus();
      fallbackInput.select();
    }
  }
}

copyButton.addEventListener("click", () => {
  if (selectedAmount !== null) {
    const payload = buildPixPayload(randomPixKey, selectedAmount);
    copyText(payload, copyFeedback, "PIX copia e cola com a chave aleatória e o valor selecionado copiado.", manualPixCode);
  }
});

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", () => {
    copyText(button.dataset.copy, keyFeedback, "Chave PIX copiada.");
  });
});

showAmount(selectedAmount);
