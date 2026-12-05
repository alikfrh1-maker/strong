runAfterLoad(function() {
  const targetTools = ["heat", "cool", "fire", "freeze", "shock"];
  const customPower = new Map();

  function parsePowerValue(raw) {
    if (raw === null || raw === undefined) return null;
    const text = String(raw).trim().toLowerCase();
    if (!text) return null;
    if (text === "-inf" || text === "-infinity" || text === "-∞" || text === "inf-") return -Infinity;
    if (text === "inf" || text === "+inf" || text === "infinity" || text === "+infinity" || text === "+∞" || text === "∞") return Infinity;
    const num = Number(text);
    return Number.isFinite(num) ? num : null;
  }

  function formatPowerValue(val) {
    if (val === -Infinity) return "-∞";
    if (val === Infinity) return "+∞";
    return String(val);
  }

  function applyPowerToElement(elemName, power) {
    const elem = elements[elemName];
    if (!elem) return;
    if (typeof elem.baseTemp === "undefined" && typeof elem.temp !== "undefined") {
      elem.baseTemp = elem.temp;
    }
    if (typeof elem.baseTempChange === "undefined" && typeof elem.tempChange !== "undefined") {
      elem.baseTempChange = elem.tempChange;
    }
    if (power === Infinity) {
      elem.temp = 1e308;
      elem.tempChange = 1e308;
    } else if (power === -Infinity) {
      elem.temp = -1e308;
      elem.tempChange = -1e308;
    } else {
      elem.temp = power;
      elem.tempChange = power;
    }
  }

  function updateToolBadge(elemName, power) {
    const btn = document.getElementById("elementButton-" + elemName);
    if (!btn) return;
    let badge = btn.querySelector(".custom-power-badge");
    if (power === undefined || power === null) {
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "custom-power-badge";
      badge.style.position = "absolute";
      badge.style.bottom = "2px";
      badge.style.right = "2px";
      badge.style.fontSize = "10px";
      badge.style.padding = "1px 3px";
      badge.style.borderRadius = "3px";
      badge.style.background = "rgba(0,0,0,0.75)";
      badge.style.color = power < 0 ? "#7fd8ff" : "#ffb36b";
      badge.style.pointerEvents = "none";
      btn.style.position = "relative";
      btn.appendChild(badge);
    }
    badge.textContent = formatPowerValue(power);
    badge.style.color = power < 0 ? "#7fd8ff" : "#ffb36b";
  }

  function promptPower(elemName) {
    const current = customPower.has(elemName) ? formatPowerValue(customPower.get(elemName)) : "";
    const input = prompt(
      "Set tool power (" + elemName + ")\n" +
      "Negative (-) for cold, positive (+) for hot\n" +
      "Enter -∞ or -inf for negative infinity, +∞ or inf for positive infinity\n" +
      "Leave empty to remove custom power",
      current
    );
    if (input === null) return;
    if (input.trim() === "") {
      customPower.delete(elemName);
      updateToolBadge(elemName, null);
      return;
    }
    const parsed = parsePowerValue(input);
    if (parsed === null) {
      alert("Invalid value. Enter a number, -∞, or +∞.");
      return;
    }
    customPower.set(elemName, parsed);
    applyPowerToElement(elemName, parsed);
    updateToolBadge(elemName, parsed);
  }

  function bindRightClicks() {
    for (const name of targetTools) {
      const btn = document.getElementById("elementButton-" + name);
      if (btn && !btn.dataset.powerBound) {
        btn.dataset.powerBound = "1";
        btn.addEventListener("contextmenu", function(e) {
          e.preventDefault();
          e.stopPropagation();
          promptPower(name);
        }, true);
      }
    }
  }

  bindRightClicks();
  setInterval(bindRightClicks, 1000);

  const origSelectElement = window.selectElement;
  if (typeof origSelectElement === "function") {
    window.selectElement = function(elemName, ...args) {
      if (customPower.has(elemName)) {
        applyPowerToElement(elemName, customPower.get(elemName));
      }
      return origSelectElement.call(this, elemName, ...args);
    };
  }

  const origTick = window.tick;
  if (typeof origTick === "function") {
    window.tick = function(...args) {
      const active = window.currentElement;
      if (active && customPower.has(active)) {
        applyPowerToElement(active, customPower.get(active));
      }
      return origTick.apply(this, args);
    };
  }
});
