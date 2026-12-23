import { generateShareMessage } from "./constants";

/**
 * Robust clipboard copy with fallback for all browsers and mobile devices.
 */
export const copyTextToClipboard = async (text) => {
  if (typeof text !== "string") {
    text = String(text || "");
  }

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // Fallback below
    }
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-999999px";
    ta.style.top = "-999999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const successful = document.execCommand("copy");
    ta.remove();
    return successful;
  } catch (_) {
    return false;
  }
};

/**
 * Escapes HTML characters for safe rendering in Swal modal.
 */
const escapeHtml = (str) => {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

/**
 * Displays professional GitHub-style share link modal with blue clickable link,
 * Copy Link button, Copy Share Message button, and native/WhatsApp sharing.
 */
export const showShareSuccessModal = async ({
  swal,
  shareableLink,
  expiryTime,
  languageName,
  finalTitle,
}) => {
  const shareMessage = generateShareMessage(shareableLink, languageName);
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`;
  const hasNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return swal.fire({
    icon: "success",
    title: "Share Link Generated!",
    html: `
      <p class="mb-2 text-sm text-gray-600 dark:text-gray-300">Your code is accessible via the link below (click link to open):</p>
      
      <!-- Blue Clickable Link Container -->
      <div class="bg-gray-100 dark:bg-neutral-800 text-neutral-800 dark:text-white p-3 rounded-lg text-sm font-mono break-all text-left border border-gray-300 dark:border-neutral-700 mb-3 shadow-inner">
        <a 
          href="${shareableLink}" 
          target="_blank" 
          rel="noopener noreferrer" 
          class="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline font-semibold flex items-center justify-between gap-1 group" 
          title="Click to open link in browser"
        >
          <span class="break-all">${shareableLink}</span>
          <span class="inline-block text-xs bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded font-sans shrink-0 ml-1 group-hover:bg-blue-200 dark:group-hover:bg-blue-800 transition">Open ↗</span>
        </a>
      </div>

      <!-- Formatted Share Message Preview -->
      <div class="mb-3 text-left bg-gray-50 dark:bg-neutral-900/60 p-3 rounded-lg border border-gray-200 dark:border-neutral-700/60 text-xs text-gray-700 dark:text-gray-300 whitespace-pre-line font-mono select-all">
${escapeHtml(shareMessage)}
      </div>

      <!-- Action Buttons: Copy Link & Copy Share Message -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        <button 
          id="btnCopyLinkModal" 
          type="button" 
          class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-medium text-xs transition duration-150 cursor-pointer shadow-sm focus:outline-none"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
          </svg>
          <span id="txtCopyLinkModal">Copy Link</span>
        </button>

        <button 
          id="btnCopyMsgModal" 
          type="button" 
          class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-medium text-xs transition duration-150 cursor-pointer shadow-sm focus:outline-none"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span id="txtCopyMsgModal">Copy Share Message</span>
        </button>
      </div>

      <!-- Social & Native Share Buttons -->
      <div class="grid grid-cols-1 ${hasNativeShare ? "sm:grid-cols-2" : ""} gap-2 mb-3">
        <a 
          href="${whatsappUrl}" 
          target="_blank" 
          rel="noopener noreferrer" 
          class="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#25D366] hover:bg-[#20ba5a] active:scale-95 text-white font-medium text-xs transition shadow-sm cursor-pointer no-underline"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="currentColor" viewBox="0 0 16 16">
            <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.099-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/>
          </svg>
          Share on WhatsApp
        </a>

        ${
          hasNativeShare
            ? `<button 
                id="btnNativeShareModal" 
                type="button" 
                class="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-medium text-xs transition shadow-sm cursor-pointer focus:outline-none"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="18" cy="5" r="3"/>
                  <circle cx="6" cy="12" r="3"/>
                  <circle cx="18" cy="19" r="3"/>
                  <line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/>
                  <line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>
                </svg>
                Share via...
              </button>`
            : ""
        }
      </div>

      <p class="text-xs text-gray-500">${expiryTime ? `Expires in ${expiryTime} minutes.` : 'Permanent public link.'}</p>
    `,
    showCancelButton: true,
    showDenyButton: true,
    confirmButtonText: "Done",
    denyButtonText: "Open in Browser",
    cancelButtonText: "Close",
    confirmButtonColor: "#10b981",
    denyButtonColor: "#3b82f6",
    cancelButtonColor: "#6b7280",
    allowOutsideClick: false,
    didOpen: () => {
      const popup = swal.getPopup();
      if (!popup) return;

      const btnCopyLink = popup.querySelector("#btnCopyLinkModal");
      const txtCopyLink = popup.querySelector("#txtCopyLinkModal");
      const btnCopyMsg = popup.querySelector("#btnCopyMsgModal");
      const txtCopyMsg = popup.querySelector("#txtCopyMsgModal");
      const btnNativeShare = popup.querySelector("#btnNativeShareModal");

      if (btnCopyLink) {
        btnCopyLink.addEventListener("click", async () => {
          await copyTextToClipboard(shareableLink);
          if (txtCopyLink) txtCopyLink.textContent = "✓ Link Copied!";
          btnCopyLink.classList.remove("bg-blue-600", "hover:bg-blue-700");
          btnCopyLink.classList.add("bg-emerald-600", "hover:bg-emerald-700");
          setTimeout(() => {
            if (txtCopyLink) txtCopyLink.textContent = "Copy Link";
            btnCopyLink.classList.remove("bg-emerald-600", "hover:bg-emerald-700");
            btnCopyLink.classList.add("bg-blue-600", "hover:bg-blue-700");
          }, 2000);
        });
      }

      if (btnCopyMsg) {
        btnCopyMsg.addEventListener("click", async () => {
          await copyTextToClipboard(shareMessage);
          if (txtCopyMsg) txtCopyMsg.textContent = "✓ Message Copied!";
          btnCopyMsg.classList.remove("bg-indigo-600", "hover:bg-indigo-700");
          btnCopyMsg.classList.add("bg-emerald-600", "hover:bg-emerald-700");
          setTimeout(() => {
            if (txtCopyMsg) txtCopyMsg.textContent = "Copy Share Message";
            btnCopyMsg.classList.remove("bg-emerald-600", "hover:bg-emerald-700");
            btnCopyMsg.classList.add("bg-indigo-600", "hover:bg-indigo-700");
          }, 2000);
        });
      }

      if (btnNativeShare) {
        btnNativeShare.addEventListener("click", async () => {
          try {
            await navigator.share({
              title: finalTitle || "Check out my code from ONLINE IDE!",
              text: shareMessage,
              url: shareableLink,
            });
          } catch (_) {
            // User cancelled or share dismissed
          }
        });
      }
    },
  }).then((result) => {
    if (result.isDenied) {
      window.open(shareableLink, "_blank", "noopener,noreferrer");
    }
    return result;
  });
};
