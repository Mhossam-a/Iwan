// Iwan: off switch only. No timers, no observers, no server calls.
// ?iwan=off turns the theme off in this browser, ?iwan=on turns it back on.
(function () {
	try {
		var KEY = "iwan-off";
		var param = new URLSearchParams(window.location.search).get("iwan");
		if (param === "off") localStorage.setItem(KEY, "1");
		if (param === "on") localStorage.removeItem(KEY);
		if (localStorage.getItem(KEY) === "1") {
			document.documentElement.setAttribute("data-iwan-off", "");
		} else {
			document.documentElement.setAttribute("data-iwan", "0.2.0");
		}
	} catch (e) {
		// Storage blocked: keep Desk as it is and say why in the console.
		if (window.console) console.warn("[iwan] off switch unavailable:", e);
	}
})();
