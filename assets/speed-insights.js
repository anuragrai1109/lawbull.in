/* Vercel Speed Insights for LawBull static site
   This script initializes Speed Insights to track Web Vitals performance metrics.
   Deployment on Vercel is required for the metrics to be collected and displayed. */
(function () {
  // Initialize Speed Insights queue
  window.si = window.si || function () {
    (window.siq = window.siq || []).push(arguments);
  };

  // Track route changes for single-page navigation (if using hash routing)
  var lastPath = location.pathname + location.hash;
  
  function checkRouteChange() {
    var currentPath = location.pathname + location.hash;
    if (currentPath !== lastPath) {
      lastPath = currentPath;
      // Report route change to Speed Insights
      if (window.si) {
        window.si('beforeSend', function(event) {
          event.url = currentPath;
          return event;
        });
      }
    }
  }

  // Listen for route changes
  window.addEventListener('hashchange', checkRouteChange);
  window.addEventListener('popstate', checkRouteChange);

  // The Speed Insights script will be automatically injected by Vercel when deployed.
  // This initialization ensures the queue is ready to receive events.
})();
