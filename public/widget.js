
(function() {
  const config = window.chatWidgetConfig || {};
  const token = config.token;

  if (!token) {
    console.error("Chat Widget: Token not found. Please configure the widget script.");
    return;
  }

  // Create a container for the widget
  const widgetContainer = document.createElement('div');
  widgetContainer.id = 'agent-assist-widget-container';
  document.body.appendChild(widgetContainer);

  // Create an iframe
  const iframe = document.createElement('iframe');
  const origin = new URL(document.currentScript.src).origin;
  iframe.src = `${origin}/widget?token=${encodeURIComponent(token)}`;
  iframe.style.border = 'none';
  iframe.style.position = 'fixed';
  iframe.style.bottom = '0';
  iframe.style.right = '0';
  iframe.style.width = '400px'; // container width
  iframe.style.height = '500px'; // container height
  iframe.style.zIndex = '9999';
  
  widgetContainer.appendChild(iframe);
})();
