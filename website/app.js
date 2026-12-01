/* fly · getfly.space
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

  /* ---------- Hero path demo ---------- */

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

  /* ---------- How it works: sticky stage follows the statement ---------- */

  const howStage = document.querySelector(".how-stage");
  const statements = Array.from(document.querySelectorAll(".how-statement"));
  if (howStage && statements.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const step = entry.target.dataset.step;
          if (!step) return;
          howStage.dataset.active = step;
          statements.forEach((statement) => {
            statement.classList.toggle("is-active", statement === entry.target);
          });
        });
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 },
    );
    statements.forEach((statement) => observer.observe(statement));
  }

  /* ---------- Feature notes highlight the matching control ---------- */

  const featuresPanel = document.querySelector(".features-panel");
  if (featuresPanel) {
    document.querySelectorAll(".feature-note").forEach((note) => {
      const target = note.dataset.target;
      if (!target) return;
      const enter = () => {
        featuresPanel.dataset.focus = target;
      };
      const leave = () => {
        delete featuresPanel.dataset.focus;
      };
      note.addEventListener("mouseenter", enter);
      note.addEventListener("mouseleave", leave);
      note.addEventListener("focus", enter);
      note.addEventListener("blur", leave);
    });

    const stopButton = featuresPanel.querySelector("[data-stop]");
    if (stopButton) {
      stopButton.addEventListener("click", () => {
        featuresPanel.classList.add("ui-stopped");
        stopButton.textContent = "Sharing stopped";
        stopButton.disabled = true;
      });
    }
  }

  /* ---------- Showcase: the centred panel is the lit one ---------- */

  const showcaseRow = document.querySelector(".showcase-row");
  const showcasePanels = Array.from(document.querySelectorAll(".showcase-panel"));
  const showcaseCaption = document.querySelector(".showcase-caption");
  if (showcaseRow && showcasePanels.length && showcaseCaption) {
    const captionTitle = showcaseCaption.querySelector("h3");
    const captionCopy = showcaseCaption.querySelector("p");

    const setActive = (panel) => {
      showcasePanels.forEach((other) => {
        other.classList.toggle("is-active", other === panel);
      });
      if (captionTitle) captionTitle.textContent = panel.dataset.title || "";
      if (captionCopy) captionCopy.textContent = panel.dataset.copy || "";
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target);
      },
      { root: showcaseRow, threshold: [0.5, 0.75, 1] },
    );
    showcasePanels.forEach((panel) => observer.observe(panel));
    setActive(showcasePanels[0]);
  }

  /* ---------- FAQ: one answer at a time ---------- */

  const faqQuestions = Array.from(document.querySelectorAll(".faq-q"));
  const faqPane = document.querySelector(".faq-pane");
  if (faqQuestions.length && faqPane) {
    const answerP = faqPane.querySelector("p");

    const select = (index) => {
      faqQuestions.forEach((question, i) => {
        question.setAttribute("aria-expanded", String(i === index));
        const mobile = question.nextElementSibling;
        if (mobile && mobile.classList.contains("faq-answer-mobile")) {
          mobile.classList.toggle("hidden", i !== index);
        }
      });

      const answer = faqQuestions[index].nextElementSibling;
      const text = answer ? answer.textContent.trim() : "";
      if (!text || !answerP) return;

      faqPane.classList.add("is-switching");
      window.setTimeout(() => {
        answerP.textContent = text;
        faqPane.classList.remove("is-switching");
      }, 120);
    };

    faqQuestions.forEach((question, index) => {
      question.addEventListener("click", () => select(index));
      question.addEventListener("mouseenter", () => select(index));
      question.addEventListener("focus", () => select(index));
    });

    select(0);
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

  /* ---------- Download page: read the release manifest ---------- */

  const downloadOptions = document.querySelector(".download-options");
  if (downloadOptions) {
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
          const link = document.querySelector(`[data-download="${key}"]`);
          const size = document.querySelector(`[data-size="${key}"]`);
          if (link && item.url) link.href = item.url;
          if (size && item.size) size.textContent = `${item.size} · Windows x64`;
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
