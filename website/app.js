/* fly | getfly.space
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

  /* ---------- Hero demo ---------- */

  const heroDemo = document.querySelector("[data-hero-demo]");
  if (heroDemo) {
    const steps = Array.from(heroDemo.querySelectorAll("[data-hero-step]"));
    const navItems = Array.from(heroDemo.querySelectorAll("[data-hero-nav]"));
    const toast = heroDemo.querySelector("[data-hero-toast]");
    const copyButton = heroDemo.querySelector("[data-hero-copy]");
    const startButton = heroDemo.querySelector("[data-hero-start]");
    const fill = heroDemo.querySelector("[data-hero-fill]");
    const pct = heroDemo.querySelector("[data-hero-pct]");
    const bytes = heroDemo.querySelector("[data-hero-bytes]");
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let timer = 0;
    let frame = 0;

    const showStep = (name) => {
      steps.forEach((step) => {
        step.classList.toggle("is-active", step.dataset.heroStep === name);
      });
      const nav = name === "send" ? "send" : "receive";
      navItems.forEach((item) => {
        item.classList.toggle("active", item.dataset.heroNav === nav);
      });
    };

    const setCopied = (copied) => {
      if (copyButton) {
        copyButton.textContent = copied ? "Copied" : "Copy share link";
      }
      if (toast) toast.classList.toggle("is-visible", copied);
    };

    const setProgress = (progress) => {
      const percent = Math.round(progress * 100);
      if (fill) fill.style.width = `${percent}%`;
      if (pct) pct.textContent = `${percent}%`;
      if (bytes) bytes.textContent = `${(2.4 * progress).toFixed(1)} GB of 2.4 GB`;
    };

    const run = () => {
      showStep("send");
      setCopied(false);
      setProgress(0);

      timer = window.setTimeout(() => {
        setCopied(true);

        timer = window.setTimeout(() => {
          setCopied(false);
          showStep("receive");

          timer = window.setTimeout(() => {
            if (startButton) startButton.classList.add("is-pressed");

            timer = window.setTimeout(() => {
              if (startButton) startButton.classList.remove("is-pressed");
              showStep("receiving");

              const started = performance.now();
              const duration = 4200;

              const animate = (now) => {
                const progress = Math.min(1, (now - started) / duration);
                setProgress(progress);

                if (progress < 1) {
                  frame = requestAnimationFrame(animate);
                } else {
                  frame = 0;
                  showStep("done");
                  timer = window.setTimeout(run, 3200);
                }
              };

              frame = requestAnimationFrame(animate);
            }, 700);
          }, 1800);
        }, 1500);
      }, 2600);
    };

    const heroOverride = new URLSearchParams(window.location.search).get("hero");

    if (
      heroOverride &&
      ["send", "receive", "receiving", "done"].includes(heroOverride)
    ) {
      showStep(heroOverride);
      if (heroOverride === "receiving") setProgress(0.58);
      if (heroOverride === "done") setProgress(1);
    } else if (reduceMotion) {
      showStep("done");
    } else {
      run();
    }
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

  const downloadCard = document.querySelector("[data-download-card]");
  const osDownloadLinks = document.querySelectorAll("[data-os-download]");
  const osMeta = document.querySelectorAll("[data-os-meta]");
  const checksumList = document.querySelector("[data-checksums]");
  const msStoreBadge = document.querySelector("[data-ms-store]");

  if (msStoreBadge) {
    msStoreBadge.addEventListener("click", (event) => {
      const fallback = msStoreBadge.dataset.storeFallback;
      if (!/Windows/i.test(navigator.userAgent)) {
        event.preventDefault();
        window.open(fallback, "_blank", "noopener");
        return;
      }
      event.preventDefault();
      const started = Date.now();
      window.location.href = msStoreBadge.getAttribute("href");
      window.setTimeout(() => {
        if (document.visibilityState === "visible" && Date.now() - started < 1800) {
          window.location.href = fallback;
        }
      }, 1400);
    });
  }

  const detectOS = () => {
    try {
      const override = new URLSearchParams(window.location.search).get("os");
      if (override && ["windows", "macos", "linux"].includes(override)) {
        return override;
      }
    } catch {
      /* ignore */
    }

    const uaData = navigator.userAgentData;
    if (uaData && uaData.platform) {
      const platform = uaData.platform.toLowerCase();
      if (platform.includes("windows")) return "windows";
      if (platform.includes("mac")) return "macos";
      if (platform.includes("linux")) return "linux";
    }

    const platform = (navigator.platform || "").toLowerCase();
    const agent = (navigator.userAgent || "").toLowerCase();
    if (platform.includes("win") || agent.includes("windows")) return "windows";
    if (platform.includes("mac") || agent.includes("mac os")) return "macos";
    if (platform.includes("linux") || agent.includes("linux")) return "linux";
    return "windows";
  };

  const capitalize = (value) =>
    value ? value.charAt(0).toUpperCase() + value.slice(1) : "";

  const primaryDownload = (platform) => {
    if (!platform || !platform.downloads) return null;
    return (
      platform.downloads[platform.primary] ||
      Object.values(platform.downloads)[0] ||
      null
    );
  };

  const setDownloadLink = (link, item, label) => {
    if (!link) return;
    const available = Boolean(item && item.available !== false && item.url);
    link.textContent = label || (item && item.label) || "Download";
    if (available) {
      link.href = item.url;
      if (item.sha256) {
        link.setAttribute("download", "");
      } else {
        link.removeAttribute("download");
      }
      link.removeAttribute("aria-disabled");
      link.classList.remove("is-disabled");
    } else {
      link.href = "#";
      link.setAttribute("aria-disabled", "true");
      link.classList.add("is-disabled");
    }
  };

  const renderDownloadCard = (data, os) => {
    if (!downloadCard) return;
    const platform = data.platforms[os];
    if (!platform) return;

    const storeBadge = downloadCard.querySelector("[data-ms-store]");
    const storeAlt = downloadCard.querySelector("[data-store-alt]");
    if (storeBadge) storeBadge.hidden = os !== "windows";
    if (storeAlt) storeAlt.hidden = os !== "windows";

    downloadCard.querySelectorAll("[data-os-tab]").forEach((tab) => {
      const active = tab.dataset.osTab === os;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    const title = downloadCard.querySelector("[data-os-title]");
    if (title) title.textContent = `fly for ${platform.label}`;

    const channel = downloadCard.querySelector("[data-os-channel]");
    if (channel) {
      channel.textContent = capitalize(platform.channel);
      channel.classList.toggle("alpha", platform.channel === "alpha");
    }

    const arch = downloadCard.querySelector("[data-os-arch]");
    if (arch) arch.textContent = platform.arch;

    const actions = downloadCard.querySelector("[data-os-actions]");
    if (actions) {
      actions.replaceChildren();
      actions.classList.toggle("is-grid", os === "linux");
      const entries = Object.entries(platform.downloads || {});
      entries.sort(([a], [b]) =>
        a === platform.primary ? -1 : b === platform.primary ? 1 : 0,
      );
      entries.forEach(([key, item], index) => {
        const link = document.createElement("a");
        link.className = index === 0 ? "btn btn-lg" : "btn btn-ghost btn-lg";
        const label = item.available === false ? "Build pending" : item.label || key;
        setDownloadLink(link, item, label);
        if (item.available !== false && item.url) {
          link.href = `/download/file?os=${os}&artifact=${key}&version=${data.version}`;
          link.setAttribute("data-umami-event", "download");
          link.setAttribute("data-umami-event-os", os);
          link.setAttribute("data-umami-event-artifact", key);
          link.setAttribute("data-umami-event-version", data.version || "");
        }
        actions.appendChild(link);
      });
    }

    const requirements = downloadCard.querySelector("[data-os-requirements]");
    if (requirements) {
      requirements.textContent = `${platform.requirements} · ${capitalize(platform.channel)}`;
    }

    const other = downloadCard.querySelector("[data-os-other]");
    if (other) {
      other.replaceChildren();
      const others = Object.entries(data.platforms).filter(([key]) => key !== os);
      if (others.length) {
        other.append("Also for ");
        others.forEach(([key, value], index) => {
          if (index > 0) {
            other.append(index === others.length - 1 ? " and " : ", ");
          }
          const link = document.createElement("a");
          link.href = `?os=${key}#download`;
          link.dataset.osSwitch = key;
          link.textContent = `${value.label} (${capitalize(value.channel)})`;
          other.appendChild(link);
        });
        other.append(".");
      }
    }
  };

  const renderChecksums = (data) => {
    if (!checksumList) return;
    checksumList.replaceChildren();
    Object.entries(data.platforms || {}).forEach(([key, platform]) => {
      Object.entries(platform.downloads || {}).forEach(([artifact, item]) => {
        if (!item.sha256) return;
        const row = document.createElement("div");
        row.className = "checksum-row";
        const name = document.createElement("code");
        name.textContent = item.file || `${key}-${artifact}`;
        const hash = document.createElement("code");
        hash.textContent = item.sha256;
        row.append(name, hash);
        checksumList.appendChild(row);
      });
    });
  };

  const applyDownloads = (data) => {
    if (!data || !data.platforms) return;
    const detected = detectOS();
    const selected = data.platforms[detected]
      ? detected
      : Object.keys(data.platforms)[0];
    const platform = data.platforms[detected] || data.platforms[selected];
    if (!platform) return;

    document.querySelectorAll("[data-version]").forEach((element) => {
      if (data.version) element.textContent = data.version;
    });

    const primary = primaryDownload(platform);
    const windowsChoice = detected === "windows";
    const linuxChoice = detected === "linux";
    osDownloadLinks.forEach((link) => {
      if (windowsChoice) {
        link.href = "/download";
        link.textContent = "Download";
        link.removeAttribute("download");
        link.removeAttribute("aria-disabled");
        link.classList.remove("is-disabled");
      } else if (linuxChoice) {
        link.href = "/download?os=linux";
        link.textContent = "Download for Linux";
        link.removeAttribute("download");
        link.removeAttribute("aria-disabled");
        link.classList.remove("is-disabled");
      } else {
        setDownloadLink(link, primary, `Download for ${platform.label}`);
      }
    });

    osMeta.forEach((element) => {
      element.textContent =
        platform.meta || `${platform.requirements} · ${capitalize(platform.channel)}`;
    });

    const linux = data.platforms.linux;
    if (linux && linux.downloads) {
      const appimage = linux.downloads.appimage;
      const deb = linux.downloads.deb;
      const rpm = linux.downloads.rpm;
      const arch = linux.downloads.arch;
      if (appimage && appimage.file) {
        document.querySelectorAll("[data-linux-file]").forEach((element) => {
          element.textContent = appimage.file;
        });
      }
      if (deb && deb.file) {
        document.querySelectorAll("[data-linux-deb]").forEach((element) => {
          element.textContent = deb.file;
        });
      }
      if (rpm && rpm.file) {
        document.querySelectorAll("[data-linux-rpm]").forEach((element) => {
          element.textContent = rpm.file;
        });
      }
      if (arch && arch.file) {
        document.querySelectorAll("[data-linux-arch]").forEach((element) => {
          element.textContent = arch.file;
        });
      }
    }

    renderDownloadCard(data, selected);
    renderChecksums(data);

    if (downloadCard) {
      downloadCard.querySelectorAll("[data-os-tab]").forEach((tab) => {
        tab.addEventListener("click", () => {
          const os = tab.dataset.osTab;
          if (data.platforms[os]) renderDownloadCard(data, os);
        });
        tab.addEventListener("keydown", (event) => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
          event.preventDefault();
          const tabs = Array.from(
            downloadCard.querySelectorAll("[data-os-tab]"),
          );
          const index = tabs.indexOf(tab);
          const next =
            tabs[
              (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) %
                tabs.length
            ];
          next.focus();
          next.click();
        });
      });

      downloadCard.addEventListener("click", (event) => {
        const switchLink = event.target.closest("[data-os-switch]");
        if (!switchLink) return;
        event.preventDefault();
        const os = switchLink.dataset.osSwitch;
        if (data.platforms[os]) renderDownloadCard(data, os);
      });
    }
  };

  if (osDownloadLinks.length || downloadCard || checksumList) {
    fetch("/downloads.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data) applyDownloads(data);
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
