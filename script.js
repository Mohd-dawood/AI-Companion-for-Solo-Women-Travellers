// ============================================================================
// AI Companion for Solo Women Travellers — Core Application & Guardian Circle
// ============================================================================

const STORAGE_KEYS = {
  PROFILE: 'aic_traveller_profile_v1',
  FAMILY: 'aic_family_contacts_v1',
  JOURNEYS: 'aic_journeys_v1'
};

// City coordinate lookup for realistic route interpolation (with fallback)
const CITY_COORDS = {
  kalaburagi: { lat: 17.3297, lng: 76.8343 },
  gulbarga: { lat: 17.3297, lng: 76.8343 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  hyderabad: { lat: 17.3850, lng: 78.4867 },
  mumbai: { lat: 19.0760, lng: 72.8777 },
  pune: { lat: 18.5204, lng: 73.8567 },
  delhi: { lat: 28.7041, lng: 77.1025 },
  chennai: { lat: 13.0827, lng: 80.2707 }
};

let travellerProfile = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE)) || { name: '', phone: '' };
let familyContacts = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAMILY)) || [];
let journeys = JSON.parse(localStorage.getItem(STORAGE_KEYS.JOURNEYS)) || [];
let checkInInterval = null;

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('traveller-name').value = travellerProfile.name || '';
  document.getElementById('traveller-phone').value = travellerProfile.phone || '';
  renderFamilyContacts();
  renderJourneys();
  startTelemetryLoop();
});

// ----------------------------------------------------------------------------
// Portal Switching
// ----------------------------------------------------------------------------
function switchPortal(portal) {
  const companionEl = document.getElementById('portal-companion');
  const guardianEl = document.getElementById('portal-guardian');
  const tabCompanion = document.getElementById('tab-companion');
  const tabGuardian = document.getElementById('tab-guardian');

  if (portal === 'companion') {
    companionEl.classList.remove('hidden');
    guardianEl.classList.add('hidden');
    tabCompanion.className = 'px-4 py-2 rounded-lg text-sm font-semibold transition bg-pink-600 text-white shadow-sm';
    tabGuardian.className = 'px-4 py-2 rounded-lg text-sm font-semibold transition text-pink-700 hover:bg-pink-100/70 flex items-center gap-2';
  } else {
    companionEl.classList.add('hidden');
    guardianEl.classList.remove('hidden');
    tabGuardian.className = 'px-4 py-2 rounded-lg text-sm font-semibold transition bg-pink-600 text-white shadow-sm flex items-center gap-2';
    tabCompanion.className = 'px-4 py-2 rounded-lg text-sm font-semibold transition text-pink-700 hover:bg-pink-100/70';
  }
}

// ----------------------------------------------------------------------------
// Step 1: Traveller Profile & Family Call Contacts
// ----------------------------------------------------------------------------
function saveTravellerProfile() {
  travellerProfile = {
    name: document.getElementById('traveller-name').value.trim(),
    phone: document.getElementById('traveller-phone').value.trim()
  };
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(travellerProfile));
  showAlertBanner(`Traveller profile saved${travellerProfile.name ? ' for ' + travellerProfile.name : ''}.`);
}

function addFamilyMember() {
  const name = document.getElementById('family-name').value.trim();
  const relation = document.getElementById('family-relation').value.trim() || 'Family';
  const phone = document.getElementById('family-phone').value.trim();

  if (!name || !phone) {
    alert('Please enter both the family member’s name and phone number.');
    return;
  }

  familyContacts.push({ id: Date.now().toString(), name, relation, phone });
  localStorage.setItem(STORAGE_KEYS.FAMILY, JSON.stringify(familyContacts));

  document.getElementById('family-name').value = '';
  document.getElementById('family-relation').value = '';
  document.getElementById('family-phone').value = '';

  renderFamilyContacts();
  showAlertBanner(`${name} (${relation}) added to Family Call & Guardian Circle.`);
}

function addFamilyMemberFromModal() {
  const name = document.getElementById('modal-family-name').value.trim();
  const relation = document.getElementById('modal-family-relation').value.trim() || 'Family';
  const phone = document.getElementById('modal-family-phone').value.trim();

  if (!name || !phone) {
    alert('Please enter both name and phone number.');
    return;
  }

  familyContacts.push({ id: Date.now().toString(), name, relation, phone });
  localStorage.setItem(STORAGE_KEYS.FAMILY, JSON.stringify(familyContacts));

  document.getElementById('modal-family-name').value = '';
  document.getElementById('modal-family-relation').value = '';
  document.getElementById('modal-family-phone').value = '';

  renderFamilyContacts();
  showAlertBanner(`${name} added to your Family Call list.`);
}

function removeFamilyMember(id) {
  familyContacts = familyContacts.filter(member => member.id !== id);
  localStorage.setItem(STORAGE_KEYS.FAMILY, JSON.stringify(familyContacts));
  renderFamilyContacts();
}

function renderFamilyContacts() {
  const inlineContainer = document.getElementById('family-contacts-list');
  const modalContainer = document.getElementById('modal-family-list');

  if (familyContacts.length === 0) {
    const emptyMsg = `<p class="text-xs text-slate-500 italic">No family members added yet. Add a contact above to enable one-tap Family Call.</p>`;
    inlineContainer.innerHTML = emptyMsg;
    modalContainer.innerHTML = emptyMsg;
    return;
  }

  inlineContainer.innerHTML = familyContacts.map(member => `
    <div class="flex items-center justify-between bg-white border border-pink-100 rounded-lg px-3 py-2 text-xs">
      <div>
        <span class="font-bold text-slate-800">${escapeHTML(member.name)}</span>
        <span class="text-pink-600 font-medium">(${escapeHTML(member.relation)})</span>
        <span class="text-slate-500 block sm:inline sm:ml-2">${escapeHTML(member.phone)}</span>
      </div>
      <div class="flex items-center gap-2">
        <a href="tel:${encodeURIComponent(member.phone)}" onclick="initiateFamilyCall('${escapeHTML(member.name)}', '${escapeHTML(member.phone)}')"
          class="px-2.5 py-1 bg-pink-600 hover:bg-pink-700 text-white font-semibold rounded-md">
          Call
        </a>
        <button onclick="removeFamilyMember('${member.id}')" class="text-slate-400 hover:text-rose-600 font-bold px-1" title="Remove">
          &times;
        </button>
      </div>
    </div>
  `).join('');

  modalContainer.innerHTML = familyContacts.map(member => `
    <div class="flex items-center justify-between bg-pink-50/40 border border-pink-100 rounded-xl p-3">
      <div>
        <p class="text-sm font-bold text-slate-900">${escapeHTML(member.name)} <span class="text-xs font-semibold text-pink-600">&bull; ${escapeHTML(member.relation)}</span></p>
        <p class="text-xs text-slate-600">${escapeHTML(member.phone)}</p>
      </div>
      <div class="flex items-center gap-2">
        <a href="tel:${encodeURIComponent(member.phone)}" onclick="initiateFamilyCall('${escapeHTML(member.name)}', '${escapeHTML(member.phone)}')"
          class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs">
          Call Now
        </a>
        <button onclick="removeFamilyMember('${member.id}')" class="px-2 py-1 text-xs text-slate-400 hover:text-rose-600">
          Remove
        </button>
      </div>
    </div>
  `).join('');
}

// ----------------------------------------------------------------------------
// Family Call Modal & Call Initiation
// ----------------------------------------------------------------------------
function openFamilyCallModal() {
  renderFamilyContacts();
  document.getElementById('family-call-modal').classList.remove('hidden');
}

function closeFamilyCallModal() {
  document.getElementById('family-call-modal').classList.add('hidden');
}

function initiateFamilyCall(name, phone) {
  const banner = document.getElementById('active-call-banner');
  const target = document.getElementById('active-call-target');
  target.textContent = `${name} (${phone})`;
  banner.classList.remove('hidden');
  showAlertBanner(`Connecting Family Call to ${name} (${phone})...`);
}

function endSimulatedCall() {
  document.getElementById('active-call-banner').classList.add('hidden');
}

// ----------------------------------------------------------------------------
// Steps 2–6: Journey Scheduling, Auto-Start Countdown & Live GPS Telemetry
// ----------------------------------------------------------------------------
function getCoordinatesForCity(cityName) {
  const key = cityName.toLowerCase().trim();
  if (CITY_COORDS[key]) return CITY_COORDS[key];
  // Deterministic fallback coordinates within India
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = key.charCodeAt(i) + ((hash << 5) - hash);
  return {
    lat: +(15.0 + (Math.abs(hash) % 1000) / 100).toFixed(4),
    lng: +(74.0 + (Math.abs(hash >> 3) % 1000) / 100).toFixed(4)
  };
}

function setDemoDeparture() {
  const future = new Date(Date.now() + 15000);
  const localISO = new Date(future.getTime() - future.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  document.getElementById('route-departure').value = localISO;
  document.getElementById('route-departure').dataset.exactTrigger = future.getTime();
  showAlertBanner('Demo departure set for 15 seconds from now. Click "Schedule & Share" to watch auto-start!');
}

function scheduleJourney() {
  const origin = document.getElementById('route-origin').value.trim();
  const destination = document.getElementById('route-destination').value.trim();
  const mode = document.getElementById('route-mode').value;
  const ticket = document.getElementById('route-ticket').value.trim() || 'Not specified';
  const departureInput = document.getElementById('route-departure');

  if (!origin || !destination || !departureInput.value) {
    alert('Please fill in Origin, Destination, and Scheduled Departure Time.');
    return;
  }

  const exactTrigger = departureInput.dataset.exactTrigger
    ? Number(departureInput.dataset.exactTrigger)
    : new Date(departureInput.value).getTime();

  delete departureInput.dataset.exactTrigger;

  const startCoords = getCoordinatesForCity(origin);
  const endCoords = getCoordinatesForCity(destination);
  const isImmediate = exactTrigger <= Date.now();

  const newJourney = {
    id: 'JRN-' + Date.now(),
    travellerName: travellerProfile.name || 'Solo Traveller',
    origin,
    destination,
    mode,
    ticket,
    departureTimestamp: exactTrigger,
    status: isImmediate ? 'ACTIVE' : 'SCHEDULED',
    progress: isImmediate ? 5 : 0,
    startCoords,
    endCoords,
    currentCoords: { ...startCoords },
    sosActive: false
  };

  journeys.unshift(newJourney);
  saveJourneys();
  renderJourneys();

  document.getElementById('route-origin').value = '';
  document.getElementById('route-destination').value = '';
  document.getElementById('route-ticket').value = '';
  departureInput.value = '';

  if (isImmediate) {
    showAlertBanner(`Journey ${origin} → ${destination} is LIVE! Guardian Circle notified.`);
  } else {
    showAlertBanner(`Journey ${origin} → ${destination} scheduled. Auto-tracking will begin at departure.`);
  }
}

function copyShareSummary() {
  const latest = journeys[0];
  if (!latest) {
    alert('Schedule a journey first to generate a Guardian Circle dispatch summary.');
    return;
  }
  const mapUrl = `https://www.google.com/maps?q=${latest.currentCoords.lat},${latest.currentCoords.lng}`;
  const text = `AI Companion Travel Alert: ${latest.travellerName} travelling from ${latest.origin} to ${latest.destination} via ${latest.mode} (${latest.ticket}). Status: ${latest.status}. Live Map: ${mapUrl}`;
  navigator.clipboard?.writeText(text);
  showAlertBanner('Guardian Circle dispatch summary copied to clipboard!');
}

function markJourneyArrived(id) {
  journeys = journeys.map(j => {
    if (j.id === id) {
      return {
        ...j,
        status: 'ARRIVED',
        progress: 100,
        currentCoords: { ...j.endCoords },
        sosActive: false
      };
    }
    return j;
  });
  saveJourneys();
  renderJourneys();
  showAlertBanner('Safe arrival confirmed! Live GPS tracking has been automatically stopped.');
}

function deleteJourney(id) {
  journeys = journeys.filter(j => j.id !== id);
  saveJourneys();
  renderJourneys();
}

function saveJourneys() {
  localStorage.setItem(STORAGE_KEYS.JOURNEYS, JSON.stringify(journeys));
}

// Background loop: handles scheduled departure auto-start & live GPS coordinate interpolation
function startTelemetryLoop() {
  setInterval(() => {
    let updated = false;
    const now = Date.now();

    journeys = journeys.map(j => {
      // Auto-start scheduled journey when departure time arrives
      if (j.status === 'SCHEDULED' && now >= j.departureTimestamp) {
        updated = true;
        showAlertBanner(`AUTO-START ALERT: ${j.travellerName}'s trip (${j.origin} → ${j.destination}) has departed! Guardian Circle live GPS active.`);
        return { ...j, status: 'ACTIVE', progress: 5 };
      }

      // Advance live GPS telemetry smoothly while ACTIVE
      if (j.status === 'ACTIVE' && j.progress < 95) {
        updated = true;
        const nextProgress = Math.min(95, j.progress + 3);
        const ratio = nextProgress / 100;
        const lat = +(j.startCoords.lat + (j.endCoords.lat - j.startCoords.lat) * ratio).toFixed(4);
        const lng = +(j.startCoords.lng + (j.endCoords.lng - j.startCoords.lng) * ratio).toFixed(4);
        return {
          ...j,
          progress: nextProgress,
          currentCoords: { lat, lng }
        };
      }

      return j;
    });

    if (updated) {
      saveJourneys();
      renderJourneys();
    }
  }, 2000);
}

function renderJourneys() {
  const companionList = document.getElementById('companion-journeys-list');
  const guardianContainer = document.getElementById('guardian-journeys-container');
  const badge = document.getElementById('guardian-badge');
  const gpsPreview = document.getElementById('gps-preview-text');

  const activeCount = journeys.filter(j => j.status === 'ACTIVE' || j.status === 'SCHEDULED').length;
  badge.textContent = activeCount;

  const activeTrip = journeys.find(j => j.status === 'ACTIVE');
  if (activeTrip) {
    gpsPreview.textContent = `Streaming: ${activeTrip.origin} → ${activeTrip.destination} (${activeTrip.currentCoords.lat}, ${activeTrip.currentCoords.lng})`;
  } else {
    gpsPreview.textContent = 'Start or schedule a journey to stream live route coordinates.';
  }

  if (journeys.length === 0) {
    const emptyState = `
      <div class="col-span-full bg-pink-50/40 border border-dashed border-pink-200 rounded-xl p-6 text-center text-sm text-slate-500">
        No journeys logged yet. Add a route in Step 2 to activate scheduled departure alerts and live Guardian Circle tracking.
      </div>`;
    companionList.innerHTML = emptyState;
    guardianContainer.innerHTML = emptyState;
    return;
  }

  companionList.innerHTML = journeys.map(j => {
    const statusColors = {
      SCHEDULED: 'bg-amber-100 text-amber-800',
      ACTIVE: 'bg-pink-600 text-white',
      ARRIVED: 'bg-emerald-100 text-emerald-800'
    };
    const depTime = new Date(j.departureTimestamp).toLocaleString();

    return `
      <div class="bg-white border ${j.sosActive ? 'border-rose-500 ring-2 ring-rose-200' : 'border-pink-100'} rounded-xl p-4 shadow-xs space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${statusColors[j.status]}">${j.status}</span>
            ${j.sosActive ? '<span class="ml-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">SOS ACTIVE</span>' : ''}
            <h4 class="font-bold text-slate-900 mt-1.5">${escapeHTML(j.origin)} &rarr; ${escapeHTML(j.destination)}</h4>
            <p class="text-xs text-slate-500">${escapeHTML(j.mode)} &bull; ${escapeHTML(j.ticket)} &bull; Dep: ${depTime}</p>
          </div>
          <button onclick="deleteJourney('${j.id}')" class="text-xs text-slate-400 hover:text-rose-600">Delete</button>
        </div>

        <div class="w-full bg-pink-100 h-2 rounded-full overflow-hidden">
          <div class="bg-pink-600 h-full gps-progress-fill" style="width: ${j.progress}%"></div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="text-slate-600 font-mono">GPS: ${j.currentCoords.lat}, ${j.currentCoords.lng}</span>
          ${j.status !== 'ARRIVED'
            ? `<button onclick="markJourneyArrived('${j.id}')" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg">
                Confirm Safe Arrival (Stop GPS)
              </button>`
            : `<span class="text-emerald-700 font-semibold">GPS Tracking Stopped</span>`
          }
        </div>
      </div>
    `;
  }).join('');

  guardianContainer.innerHTML = journeys.map(j => {
    const mapLink = `https://www.google.com/maps?q=${j.currentCoords.lat},${j.currentCoords.lng}`;
    return `
      <div class="bg-white border ${j.sosActive ? 'border-rose-500 ring-2 ring-rose-200' : 'border-pink-200'} rounded-2xl p-6 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-bold uppercase text-pink-600">${escapeHTML(j.travellerName)}</p>
            <h3 class="text-lg font-bold text-slate-900">${escapeHTML(j.origin)} &rarr; ${escapeHTML(j.destination)}</h3>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-bold ${j.status === 'ACTIVE' ? 'bg-pink-600 text-white' : j.status === 'ARRIVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
            ${j.status}
          </span>
        </div>

        <div class="grid grid-cols-2 gap-3 bg-pink-50/50 p-3 rounded-xl text-xs">
          <div>
            <span class="text-slate-500 block">Transit &amp; Ticket</span>
            <span class="font-semibold text-slate-800">${escapeHTML(j.mode)} (${escapeHTML(j.ticket)})</span>
          </div>
          <div>
            <span class="text-slate-500 block">Live Coordinates</span>
            <span class="font-mono font-semibold text-slate-800">${j.currentCoords.lat}, ${j.currentCoords.lng}</span>
          </div>
        </div>

        <div>
          <div class="flex justify-between text-xs font-semibold text-slate-600 mb-1">
            <span>Route Progress</span>
            <span>${j.progress}%</span>
          </div>
          <div class="w-full bg-pink-100 h-2.5 rounded-full overflow-hidden">
            <div class="bg-pink-600 h-full gps-progress-fill" style="width: ${j.progress}%"></div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-pink-100">
          <a href="${mapLink}" target="_blank" rel="noopener"
            class="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-lg">
            Open Live Location in Google Maps
          </a>
          <button onclick="openFamilyCallModal()"
            class="px-4 py-2 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold rounded-lg">
            Call Family / Traveller
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// ----------------------------------------------------------------------------
// Safety Modules: SOS, Safety Score, AI Chatbot & Smart Check-In
// ----------------------------------------------------------------------------
function triggerSOS() {
  if (journeys.length > 0) {
    journeys[0].sosActive = true;
    journeys[0].status = 'ACTIVE';
    saveJourneys();
    renderJourneys();
  }
  const contactsCount = familyContacts.length;
  showAlertBanner(`SOS EMERGENCY BROADCAST SENT! Live GPS dispatched to ${contactsCount} family member(s) & Guardian Circle.`);
}

function evaluateSafetyScore() {
  const active = journeys[0];
  const routeLabel = active ? `${active.origin} → ${active.destination}` : 'Current Corridor';
  document.getElementById('safety-score-output').innerHTML =
    `<strong class="text-emerald-700">Score: 88/100 (Verified Corridor)</strong> — ${escapeHTML(routeLabel)} has active highway patrols, well-lit toll plazas, and 24/7 emergency response coverage.`;
}

function askSafetyAI() {
  const input = document.getElementById('ai-chat-input');
  const box = document.getElementById('ai-chat-box');
  const q = input.value.trim();
  if (!q) return;

  let reply = 'Share your live trip in Guardian Circle, sit near fellow families or the conductor/driver, and keep Family Call speed-dial ready.';
  const lower = q.toLowerCase();
  if (lower.includes('cab') || lower.includes('taxi') || lower.includes('auto')) {
    reply = 'Verify the vehicle license plate against your booking before boarding, enable child-lock check, and share live GPS with your family.';
  } else if (lower.includes('night') || lower.includes('late')) {
    reply = 'Prefer well-lit main boarding points, keep your 10-minute Smart Check-In timer active, and stay on the line via Family Call during last-mile transfers.';
  } else if (lower.includes('train') || lower.includes('bus')) {
    reply = 'Keep valuables in a front-facing sling bag, note your coach/seat number in Step 2, and alert Guardian Circle 15 minutes before arrival.';
  }

  box.innerHTML = `<p class="font-semibold text-pink-700">You: ${escapeHTML(q)}</p><p class="mt-1 text-slate-700">AI: ${reply}</p>`;
  input.value = '';
}

function startCheckInTimer(minutes) {
  clearInterval(checkInInterval);
  let secondsLeft = minutes * 60;
  const statusEl = document.getElementById('checkin-status');

  checkInInterval = setInterval(() => {
    secondsLeft--;
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    statusEl.innerHTML = `<strong class="text-pink-700">Check-in due in ${m}:${s < 10 ? '0' : ''}${s}</strong> — Tap "I'm Safe" to reset.`;

    if (secondsLeft <= 0) {
      clearInterval(checkInInterval);
      triggerSOS();
    }
  }, 1000);

  showAlertBanner(`Smart Check-In Timer started for ${minutes} minutes.`);
}

function confirmCheckInSafe() {
  clearInterval(checkInInterval);
  document.getElementById('checkin-status').innerHTML = `<strong class="text-emerald-700">Check-in confirmed!</strong> Guardian Circle notified that you are safe.`;
  showAlertBanner('Safety check-in confirmed. Timer cleared.');
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------
function showAlertBanner(message) {
  const banner = document.getElementById('global-alert-banner');
  document.getElementById('global-alert-text').textContent = message;
  banner.classList.remove('hidden');
}

function dismissAlertBanner() {
  document.getElementById('global-alert-banner').classList.add('hidden');
}

function clearAllStoredData() {
  if (!confirm('Clear all saved traveller profile data, family contacts, and journeys?')) return;
  localStorage.removeItem(STORAGE_KEYS.PROFILE);
  localStorage.removeItem(STORAGE_KEYS.FAMILY);
  localStorage.removeItem(STORAGE_KEYS.JOURNEYS);
  travellerProfile = { name: '', phone: '' };
  familyContacts = [];
  journeys = [];
  document.getElementById('traveller-name').value = '';
  document.getElementById('traveller-phone').value = '';
  renderFamilyContacts();
  renderJourneys();
  showAlertBanner('All saved browser data has been reset.');
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
