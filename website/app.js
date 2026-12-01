/* fly — getfly.space
   Small, dependency-free interactions. Everything degrades to readable HTML. */

(function () {
  "use strict";

  /* ---------- Clipboard ---------- */

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
      } catch {
        /* ignore */
      }
      document.body.removeChild(area);
      return true;
    }
  }

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      await copyText(button.dataset.copy || "");
      const original = button.textContent;
      button.textContent = "Copied";
      window.setTimeout(() => {
        button.textContent = original;
      }, 1400);
    });
  });

  /* ---------- Direct / relayed path demo ---------- */

  const pathDemo = document.querySelector(".path-demo");
  if (pathDemo) {
    const choices = Array.from(pathDemo.querySelectorAll("[data-path-choice]"));
    const label = pathDemo.querySelector("[data-path-label]");
    const speed = pathDemo.querySelector("[data-path-speed]");
    const note = pathDemo.querySelector("[data-path-note]");
    const copy = {
      direct: {
        label: "Direct",
        speed: "Hole-punched",
        note: "Both computers found a direct path. The relay only made the introduction.",
      },
      relayed: {
        label: "Relayed",
        speed: "Encrypted relay",
        note: "A direct path was not possible. The relay forwards encrypted packets; it never sees the file.",
      },
    };

    choices.forEach((button) => {
      button.addEventListener("click", () => {
        const choice = button.dataset.pathChoice;
        if (!copy[choice]) return;
        pathDemo.dataset.path = choice;
        choices.forEach((other) => {
          other.setAttribute("aria-pressed", String(other === button));
        });
        if (label) label.textContent = copy[choice].label;
        if (speed) speed.textContent = copy[choice].speed;
        if (note) note.textContent = copy[choice].note;
      });
    });
  }

  /* ---------- Sample transfer demo ---------- */

  const demoPlay = document.querySelector("[data-demo-play]");
  if (demoPlay) {
    const fill = document.querySelector("[data-demo-fill]");
    const pct = document.querySelector("[data-demo-pct]");
    const bytes = document.querySelector("[data-demo-bytes]");
    const speed = document.querySelector("[data-demo-speed]");
    const label = demoPlay.querySelector("[data-demo-label]");
    const total = 2.4 * 1024 * 1024 * 1024;
    let frame = 0;

    const formatGB = (value) => `${(value / 1024 ** 3).toFixed(1)} GB`;

    const play = () => {
      if (frame) return;
      demoPlay.disabled = true;
      if (label) label.textContent = "Playing…";
      const started = performance.now();
      const duration = 4200;

      const step = () => {
        const elapsed = performance.now() - started;
        const progress = Math.min(1, elapsed / duration);
        const done = total * progress;
        const percent = Math.round(progress * 100);

        if (fill) fill.style.width = `${percent}%`;
        if (pct) pct.textContent = `${percent}%`;
        if (bytes) bytes.textContent = `${formatGB(done)} of 2.4 GB`;
        if (speed) {
          if (progress < 1) {
            const mbps = done / (1024 ** 2) / Math.max(elapsed / 1000, 0.001);
            const remaining = Math.max(1, Math.round((duration - elapsed) / 1000));
            speed.textContent = `${mbps.toFixed(1)} MB/s · ${remaining}s left`;
          } else {
            speed.textContent = "Complete";
          }
        }

        if (progress < 1) {
          frame = requestAnimationFrame(step);
        } else {
          frame = 0;
          demoPlay.disabled = false;
          demoPlay.setAttribute("aria-label", "Replay the sample transfer");
          if (label) label.textContent = "Replay";
        }
      };

      frame = requestAnimationFrame(step);
    };

    demoPlay.addEventListener("click", play);
  }

  /* ---------- Reveal on scroll ---------- */

  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if (reveals.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    reveals.forEach((element) => observer.observe(element));
  }

  /* ---------- Download manifest ---------- */

  const downloadLinks = document.querySelectorAll("[data-download]");
  if (downloadLinks.length) {
    fetch("/downloads.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data) return;
        const version = document.querySelector("[data-version]");
        if (version && data.version) version.textContent = data.version;

        const items = {
          installer: data.windows && data.windows.installer,
          msi: data.windows && data.windows.msi,
        };

        Object.entries(items).forEach(([key, item]) => {
          if (!item) return;
          document.querySelectorAll(`[data-download="${key}"]`).forEach((link) => {
            if (item.url) link.href = item.url;
          });
          document.querySelectorAll(`[data-size="${key}"]`).forEach((size) => {
            if (item.size) size.textContent = item.size;
          });
        });
      })
      .catch(() => {
        /* static links remain */
      });
  }

  /* ---------- Share link page ---------- */

  const validView = document.getElementById("valid-view");
  if (validView) {
    const invalidView = document.getElementById("invalid-view");
    const ticketCode = document.getElementById("ticket-code");
    const copyButton = document.getElementById("copy-btn");
    const openButton = document.getElementById("open-btn");
    const autoNote = document.getElementById("auto-note");
    const pasteInput = document.getElementById("paste-input");
    const pasteButton = document.getElementById("paste-btn");
    const pasteError = document.getElementById("paste-error");

    const normalize = (value) => (value || "").replace(/\s+/g, "");
    const looksLikeTicket = (value) => /^[a-zA-Z2-7]{20,}$/.test(value);
    const flyLink = (ticket) => `fly://receive?ticket=${ticket}`;
    const truncateMiddle = (value, head = 18, tail = 12) =>
      value.length <= head + tail + 1
        ? value
        : `${value.slice(0, head)}…${value.slice(-tail)}`;

    const ticketFromLocation = () => {
      const hash = normalize(window.location.hash.replace(/^#/, ""));
      if (hash) return hash;
      try {
        const params = new URLSearchParams(window.location.search);
        return normalize(params.get("ticket") || "");
      } catch {
        return "";
      }
    };

    const showValid = (ticket) => {
      validView.classList.remove("hidden");
      invalidView.classList.add("hidden");
      if (ticketCode) {
        ticketCode.textContent = truncateMiddle(ticket);
        ticketCode.title = ticket;
      }
      if (copyButton) {
        copyButton.addEventListener("click", async () => {
          await copyText(ticket);
          copyButton.textContent = "Copied";
          window.setTimeout(() => {
            copyButton.textContent = "Copy";
          }, 1400);
        });
      }

      const link = flyLink(ticket);
      if (openButton) openButton.href = link;

      window.setTimeout(() => {
        const frame = document.createElement("iframe");
        frame.style.display = "none";
        frame.src = link;
        document.body.appendChild(frame);
        window.setTimeout(() => {
          document.body.removeChild(frame);
          if (autoNote) {
            autoNote.textContent = "Nothing opened? Tap “Open in fly” above.";
          }
        }, 2500);
      }, 600);
    };

    const showInvalid = () => {
      validView.classList.add("hidden");
      invalidView.classList.remove("hidden");

      const submit = () => {
        const ticket = normalize(pasteInput ? pasteInput.value : "");
        if (!looksLikeTicket(ticket)) {
          if (pasteError) {
            pasteError.textContent =
              "That doesn't look like a fly ticket. Check for missing characters.";
            pasteError.classList.remove("hidden");
          }
          return;
        }
        window.location.href = flyLink(ticket);
      };

      if (pasteButton) pasteButton.addEventListener("click", submit);
      if (pasteInput) {
        pasteInput.addEventListener("keydown", (event) => {
          if (event.key === "Enter") submit();
        });
      }
    };

    const ticket = ticketFromLocation();
    if (looksLikeTicket(ticket)) {
      showValid(ticket);
    } else {
      showInvalid();
    }
  }
})();
