const API_BASE_URL = window.location.hostname === 'localhost'
  ? 'http://localhost:5000/api'
  : 'http://backend:5000/api';

const sections = document.querySelectorAll('[data-section]');
const navItems = document.querySelectorAll('.nav-item');
const toast = document.getElementById('toast');

const modalRegistry = {
  service: document.getElementById('service-modal'),
  client: document.getElementById('client-modal'),
  booking: document.getElementById('booking-modal'),
};

const serviceForm = document.getElementById('service-form');
const clientForm = document.getElementById('client-form');
const bookingForm = document.getElementById('booking-form');
const registerForm = document.getElementById('register-form');
const loginForm = document.getElementById('login-form');

const servicesTableBody = document.querySelector('#services-table tbody');
const clientsTableBody = document.querySelector('#clients-table tbody');
const bookingsTableBody = document.querySelector('#bookings-table tbody');
const reportsGrid = document.getElementById('reports-grid');
const serviceSelect = bookingForm.querySelector('select[name="serviceId"]');
const clientSelect = bookingForm.querySelector('select[name="clientId"]');
const userInfo = document.getElementById('user-info');

let cachedServices = [];
let cachedClients = [];
let cachedBookings = [];
let activeUser = null;

const isoPlusDays = (days, hour, minute = 0) => {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  base.setDate(base.getDate() + days);
  base.setHours(hour, minute, 0, 0);
  return base.toISOString();
};

const offlineSeed = {
  services: [
    {
      id: 'svc-managed-cloud',
      name: 'Managed Cloud Infrastructure',
      category: 'Infrastructure',
      tier: 'Enterprise',
      slaHours: 2,
      status: 'Active',
      description: '24/7 managed cloud operations with proactive optimization.',
    },
    {
      id: 'svc-soc',
      name: 'Security Operations Center',
      category: 'Security',
      tier: 'Premium',
      slaHours: 4,
      status: 'Active',
      description: 'Continuous threat monitoring and incident response.',
    },
    {
      id: 'svc-servicedesk',
      name: 'Enterprise Service Desk',
      category: 'Support',
      tier: 'Standard',
      slaHours: 6,
      status: 'Active',
      description: 'Global support aligned to ITIL processes.',
    },
  ],
  clients: [
    {
      id: 'client-nova',
      company: 'Nova Dynamics Group',
      industry: 'FinTech',
      contactName: 'Aisha Raymond',
      contactEmail: 'aisha.raymond@novadynamics.com',
      status: 'Active',
      notes: 'Enterprise SLA with quarterly optimization workshops.',
    },
    {
      id: 'client-helix',
      company: 'Helix Manufacturing',
      industry: 'Industrial',
      contactName: 'Marco Lane',
      contactEmail: 'marco.lane@helixmfg.com',
      status: 'Onboarding',
      notes: 'Migrating from legacy service desk to unified platform.',
    },
  ],
  reports: [
    {
      title: 'Average SLA Attainment',
      value: '97.4%',
      description: 'Rolling 30-day average across managed services.',
    },
    {
      title: 'Open Change Requests',
      value: '14',
      description: 'Changes pending deployment approval this week.',
    },
    {
      title: 'Automation Coverage',
      value: '63%',
      description: 'Percentage of incidents resolved via runbook automation.',
    },
    {
      title: 'Client Satisfaction Index',
      value: '4.7/5',
      description: 'Survey score aggregated over the last 90 days.',
    },
  ],
};

offlineSeed.bookings = [
  {
    id: 'booking-cloud-1',
    serviceId: offlineSeed.services[0].id,
    serviceName: offlineSeed.services[0].name,
    clientId: offlineSeed.clients[0].id,
    clientName: offlineSeed.clients[0].company,
    team: 'CloudOps Squad Alpha',
    start: isoPlusDays(1, 9, 0),
    end: isoPlusDays(1, 12, 0),
    status: 'Scheduled',
    details: 'Monthly reliability review and capacity planning.',
  },
  {
    id: 'booking-soc-1',
    serviceId: offlineSeed.services[1].id,
    serviceName: offlineSeed.services[1].name,
    clientId: offlineSeed.clients[1].id,
    clientName: offlineSeed.clients[1].company,
    team: 'SecOps Onsite Pod',
    start: isoPlusDays(3, 10, 30),
    end: isoPlusDays(3, 14, 30),
    status: 'Scheduled',
    details: 'Security posture workshop and SIEM onboarding.',
  },
];

const offlineDashboard = {
  services: {
    count: offlineSeed.services.length,
    trend: { text: '+8% vs last month', type: 'positive' },
  },
  clients: {
    count: offlineSeed.clients.length,
    trend: { text: '+2 strategic accounts', type: 'positive' },
  },
  bookings: {
    count: offlineSeed.bookings.length,
    trend: { text: 'Steady pipeline', type: 'neutral' },
  },
  sla: {
    score: '97.4%',
    trend: { text: 'Above target', type: 'positive' },
  },
  healthChart: {
    values: [94, 96, 95, 97, 98, 99, 97],
    color: '#3d8bff',
  },
  ticketForecast: {
    values: [320, 340, 310, 295],
    color: '#3cd39f',
  },
  timeline: offlineSeed.bookings.map((booking) => ({
    start: booking.start,
    title: booking.serviceName,
    client: booking.clientName,
    team: booking.team,
    status: booking.status,
  })),
};

const clearForm = (targetForm) => {
  targetForm.reset();
  const idField = targetForm.querySelector('input[name="id"]');
  if (idField) {
    idField.value = '';
  }
};

const closeModal = (modal) => {
  modal.classList.add('hidden');
};

const openModal = (modal) => {
  modal.classList.remove('hidden');
};

const showToast = (message, tone = 'info') => {
  toast.textContent = message;
  toast.classList.add('visible');
  toast.dataset.tone = tone;
  setTimeout(() => toast.classList.remove('visible'), 3200);
};

const setFeedback = (type, message, status) => {
  const el = document.querySelector(`[data-feedback="${type}"]`);
  el.textContent = message;
  el.classList.remove('success', 'error');
  if (status) {
    el.classList.add(status);
  }
};

const highlightNav = (target) => {
  navItems.forEach((item) => {
    item.classList.toggle('active', item.dataset.target === target);
  });
};

const switchSection = (target) => {
  sections.forEach((section) => {
    section.classList.toggle('hidden', section.id !== target);
  });
  highlightNav(target);
};

const formatDateTime = (value) => new Date(value).toLocaleString([], {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const formatRange = (start, end) => `${formatDateTime(start)} – ${formatDateTime(end)}`;

const renderServices = () => {
  servicesTableBody.innerHTML = '';
  cachedServices.forEach((service) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${service.name}</td>
      <td>${service.category}</td>
      <td>${service.tier}</td>
      <td>${service.slaHours}</td>
      <td>${service.status}</td>
      <td class="actions">
        <button class="secondary" data-action="edit-service" data-id="${service.id}">Edit</button>
        <button class="ghost" data-action="delete-service" data-id="${service.id}">Delete</button>
      </td>
    `;
    servicesTableBody.appendChild(row);
  });
};

const renderClients = () => {
  clientsTableBody.innerHTML = '';
  cachedClients.forEach((client) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${client.company}</td>
      <td>${client.industry}</td>
      <td>${client.contactName}</td>
      <td>${client.contactEmail}</td>
      <td>${client.status}</td>
      <td class="actions">
        <button class="secondary" data-action="edit-client" data-id="${client.id}">Edit</button>
        <button class="ghost" data-action="delete-client" data-id="${client.id}">Delete</button>
      </td>
    `;
    clientsTableBody.appendChild(row);
  });
};

const renderBookings = () => {
  bookingsTableBody.innerHTML = '';
  const timelineList = document.getElementById('timeline-list');
  timelineList.innerHTML = '';

  cachedBookings.forEach((booking) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${booking.serviceName}</td>
      <td>${booking.clientName}</td>
      <td>${booking.team}</td>
      <td>${formatRange(booking.start, booking.end)}</td>
      <td>${booking.status}</td>
      <td class="actions">
        <button class="secondary" data-action="edit-booking" data-id="${booking.id}">Edit</button>
        <button class="ghost" data-action="delete-booking" data-id="${booking.id}">Delete</button>
      </td>
    `;
    bookingsTableBody.appendChild(row);

    const timelineItem = document.createElement('li');
    timelineItem.className = 'timeline-item';
    timelineItem.innerHTML = `
      <span class="slot">${new Date(booking.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      <span class="summary">
        <strong>${booking.serviceName}</strong>
        <span>${booking.clientName} · ${booking.team}</span>
      </span>
      <span class="badge">${booking.status}</span>
    `;
    timelineList.appendChild(timelineItem);
  });
};

const updateBookingSelects = () => {
  serviceSelect.innerHTML = cachedServices
    .map((service) => `<option value="${service.id}">${service.name}</option>`)
    .join('');
  clientSelect.innerHTML = cachedClients
    .map((client) => `<option value="${client.id}">${client.company}</option>`)
    .join('');
};

const renderReports = (reports) => {
  reportsGrid.innerHTML = '';
  reports.forEach((report) => {
    const card = document.createElement('article');
    card.className = 'report-card';
    card.innerHTML = `
      <h4>${report.title}</h4>
      <p class="report-stat">${report.value}</p>
      <p class="report-meta">${report.description}</p>
    `;
    reportsGrid.appendChild(card);
  });
};

const drawChart = (ctx, dataset) => {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const { values, color } = dataset;
  if (!values || values.length === 0) {
    return;
  }
  const max = Math.max(...values) * 1.2;
  const padding = 32;
  const width = ctx.canvas.width - padding * 2;
  const height = ctx.canvas.height - padding * 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(padding, padding, width, height);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  values.forEach((value, index) => {
    const x = padding + (index / Math.max(values.length - 1, 1)) * width;
    const y = padding + height - (value / max) * height;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();
  ctx.fillStyle = color;
  values.forEach((value, index) => {
    const x = padding + (index / Math.max(values.length - 1, 1)) * width;
    const y = padding + height - (value / max) * height;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
};

const updateStat = (id, value, trend) => {
  const valueEl = document.getElementById(id);
  const trendEl = document.getElementById(`${id}-trend`);
  valueEl.textContent = value;
  if (trend) {
    trendEl.textContent = trend.text;
    trendEl.classList.toggle('positive', trend.type === 'positive');
  }
};

const renderDashboardView = (snapshot) => {
  if (!snapshot) {
    return;
  }
  updateStat('stat-services', snapshot.services.count, snapshot.services.trend);
  updateStat('stat-clients', snapshot.clients.count, snapshot.clients.trend);
  updateStat('stat-bookings', snapshot.bookings.count, snapshot.bookings.trend);
  updateStat('stat-sla', snapshot.sla.score, snapshot.sla.trend);

  const healthCtx = document.getElementById('service-health-chart').getContext('2d');
  const forecastCtx = document.getElementById('ticket-forecast-chart').getContext('2d');
  drawChart(healthCtx, snapshot.healthChart);
  drawChart(forecastCtx, snapshot.ticketForecast);

  const timelineList = document.getElementById('timeline-list');
  timelineList.innerHTML = '';
  (snapshot.timeline || []).forEach((item) => {
    const li = document.createElement('li');
    li.className = 'timeline-item';
    li.innerHTML = `
      <span class="slot">${new Date(item.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      <span class="summary">
        <strong>${item.title}</strong>
        <span>${item.client} · ${item.team}</span>
      </span>
      <span class="badge">${item.status}</span>
    `;
    timelineList.appendChild(li);
  });
};

const renderAuthState = () => {
  if (activeUser) {
    userInfo.innerHTML = `
      <span class="user-role">${activeUser.role}</span>
      <span class="user-email">${activeUser.email}</span>
    `;
  } else {
    userInfo.innerHTML = `
      <span class="user-role">Guest</span>
      <span class="user-email">Sign in to personalize</span>
    `;
  }
};

const request = async (url, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const response = await fetch(`${API_BASE_URL}${url}`, { ...options, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || 'Request failed');
  }
  return response.json();
};

const loadDashboard = async () => {
  const data = await request('/dashboard');
  renderDashboardView(data);
};

const loadServices = async () => {
  cachedServices = await request('/services');
  renderServices();
  updateBookingSelects();
};

const loadClients = async () => {
  cachedClients = await request('/clients');
  renderClients();
  updateBookingSelects();
};

const loadBookings = async () => {
  cachedBookings = await request('/bookings');
  renderBookings();
};

const loadReports = async () => {
  const reports = await request('/reports');
  renderReports(reports);
};

const loadOfflineDemo = () => {
  cachedServices = offlineSeed.services.map((service) => ({ ...service }));
  cachedClients = offlineSeed.clients.map((client) => ({ ...client }));
  cachedBookings = offlineSeed.bookings.map((booking) => ({ ...booking }));
  renderServices();
  renderClients();
  renderBookings();
  updateBookingSelects();
  renderReports(offlineSeed.reports);
  renderDashboardView(offlineDashboard);
};

navItems.forEach((button) => {
  button.addEventListener('click', () => switchSection(button.dataset.target));
});

Object.values(modalRegistry).forEach((modal) => {
  modal.addEventListener('click', (event) => {
    if (event.target.dataset.close !== undefined || event.target === modal) {
      closeModal(modal);
    }
  });
});

const bindAction = (table, editCallback, deleteCallback) => {
  table.addEventListener('click', async (event) => {
    const { action, id } = event.target.dataset;
    if (!action) return;

    if (action.startsWith('edit')) {
      editCallback(id);
    } else if (action.startsWith('delete')) {
      await deleteCallback(id);
    }
  });
};

bindAction(servicesTableBody.parentElement, (id) => {
  const service = cachedServices.find((entry) => entry.id === id);
  if (!service) return;
  document.getElementById('service-modal-title').textContent = 'Edit Service';
  openModal(modalRegistry.service);
  Object.entries(service).forEach(([key, value]) => {
    if (serviceForm.elements[key]) {
      serviceForm.elements[key].value = value;
    }
  });
}, async (id) => {
  await request(`/services/${id}`, { method: 'DELETE' });
  showToast('Service removed');
  await loadServices();
});

bindAction(clientsTableBody.parentElement, (id) => {
  const client = cachedClients.find((entry) => entry.id === id);
  if (!client) return;
  document.getElementById('client-modal-title').textContent = 'Edit Client';
  openModal(modalRegistry.client);
  Object.entries(client).forEach(([key, value]) => {
    if (clientForm.elements[key]) {
      clientForm.elements[key].value = value;
    }
  });
}, async (id) => {
  await request(`/clients/${id}`, { method: 'DELETE' });
  showToast('Client removed');
  await loadClients();
});

bindAction(bookingsTableBody.parentElement, (id) => {
  const booking = cachedBookings.find((entry) => entry.id === id);
  if (!booking) return;
  document.getElementById('booking-modal-title').textContent = 'Update Booking';
  openModal(modalRegistry.booking);
  Object.entries(booking).forEach(([key, value]) => {
    if (bookingForm.elements[key]) {
      bookingForm.elements[key].value = value;
    }
  });
}, async (id) => {
  await request(`/bookings/${id}`, { method: 'DELETE' });
  showToast('Booking removed');
  await loadBookings();
});

serviceForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(serviceForm));
  const method = formData.id ? 'PUT' : 'POST';
  const endpoint = formData.id ? `/services/${formData.id}` : '/services';
  await request(endpoint, { method, body: JSON.stringify(formData) });
  showToast('Service saved', 'success');
  closeModal(modalRegistry.service);
  clearForm(serviceForm);
  await loadServices();
});

clientForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(clientForm));
  const method = formData.id ? 'PUT' : 'POST';
  const endpoint = formData.id ? `/clients/${formData.id}` : '/clients';
  await request(endpoint, { method, body: JSON.stringify(formData) });
  showToast('Client saved', 'success');
  closeModal(modalRegistry.client);
  clearForm(clientForm);
  await loadClients();
});

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = Object.fromEntries(new FormData(bookingForm));
  const method = formData.id ? 'PUT' : 'POST';
  const endpoint = formData.id ? `/bookings/${formData.id}` : '/bookings';
  await request(endpoint, { method, body: JSON.stringify(formData) });
  showToast('Booking saved', 'success');
  closeModal(modalRegistry.booking);
  clearForm(bookingForm);
  await loadBookings();
  await loadDashboard();
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(registerForm));
  try {
    const response = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setFeedback('register', response.message, 'success');
    clearForm(registerForm);
  } catch (error) {
    setFeedback('register', error.message, 'error');
  }
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(loginForm));
  try {
    const response = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    activeUser = response.user;
    renderAuthState();
    setFeedback('login', response.message, 'success');
    clearForm(loginForm);
    showToast(`Welcome back, ${activeUser.name}`);
  } catch (error) {
    setFeedback('login', error.message, 'error');
  }
});

const attachModalTriggers = () => {
  document.getElementById('open-service-modal').addEventListener('click', () => {
    document.getElementById('service-modal-title').textContent = 'New Service';
    clearForm(serviceForm);
    openModal(modalRegistry.service);
  });

  document.getElementById('open-client-modal').addEventListener('click', () => {
    document.getElementById('client-modal-title').textContent = 'Add Client';
    clearForm(clientForm);
    openModal(modalRegistry.client);
  });

  document.getElementById('open-booking-modal').addEventListener('click', () => {
    document.getElementById('booking-modal-title').textContent = 'Schedule Activity';
    clearForm(bookingForm);
    updateBookingSelects();
    openModal(modalRegistry.booking);
  });
};

const boot = async () => {
  attachModalTriggers();
  switchSection('dashboard');
  renderAuthState();
  try {
    await Promise.all([
      loadDashboard(),
      loadServices(),
      loadClients(),
      loadBookings(),
      loadReports(),
    ]);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Falling back to offline data', error);
    showToast('Live API unreachable. Loaded demo data instead.', 'error');
    loadOfflineDemo();
  }
};

boot();
