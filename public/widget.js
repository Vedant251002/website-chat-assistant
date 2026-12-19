/* Website Chat Assistant: add one line to any website.
   <script src="https://YOUR-APP/widget.js" data-site-key="YOUR_KEY" async></script> */
(function () {
  var script = document.currentScript;
  if (!script || window.__chatAssistantLoaded) return;
  window.__chatAssistantLoaded = true;
  var origin = new URL(script.src).origin;
  var key = script.getAttribute("data-site-key") || "";
  var color = script.getAttribute("data-color") || "#0284c7";

  var button = document.createElement("button");
  button.setAttribute("aria-label", "Chat with us");
  button.innerHTML =
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  button.style.cssText =
    "position:fixed;right:20px;bottom:20px;width:60px;height:60px;border-radius:30px;border:0;cursor:pointer;z-index:2147483000;" +
    "box-shadow:0 8px 24px rgba(0,0,0,.2);display:flex;align-items:center;justify-content:center;background:" + color;

  var frame = document.createElement("iframe");
  frame.title = "Chat";
  frame.src = origin + "/embed?key=" + encodeURIComponent(key) + "&page=" + encodeURIComponent(location.href);
  var small = window.matchMedia("(max-width: 480px)").matches;
  frame.style.cssText =
    "position:fixed;z-index:2147483000;border:0;display:none;background:#060912;box-shadow:0 12px 40px rgba(0,0,0,.25);" +
    (small ? "inset:0;width:100%;height:100%;" : "right:20px;bottom:92px;width:380px;height:580px;max-height:calc(100vh - 110px);border-radius:16px;");

  var open = false;
  function toggle() {
    open = !open;
    frame.style.display = open ? "block" : "none";
    button.style.display = small && open ? "none" : "flex";
  }
  button.addEventListener("click", toggle);
  window.addEventListener("message", function (e) {
    if (e.origin === origin && e.data === "chat-assistant:close" && open) toggle();
  });
  document.body.appendChild(frame);
  document.body.appendChild(button);
})();
