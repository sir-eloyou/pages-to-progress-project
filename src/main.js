import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import './css/style.css';

import { loadPartial } from './js/utils.js';

async function loadPartials() {
  await loadPartial('#header', 'partials/header.html');
  await loadPartial('#footer', 'partials/footer.html');
}

import { initQuoteBanner } from "/src/js/components/quoteBanner.js";
import { initChallengeBadge } from "/src/js/components/challengeBadge.js";

await loadPartials();

initChallengeBadge({
  containerId: "challenge-badge-mount",
  durationDays: 365
});

initQuoteBanner({
  templateId: "quote-banner-template",
  containerId: "quote-banner-mount",
  apiUrl: "https://dummyjson.com/quotes/random"
});

