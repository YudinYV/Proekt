const API_BASE = window.location.origin.startsWith('http')
  ? `${window.location.origin}/api`
  : 'http://localhost:3000/api';

const STORAGE_KEYS = {
  aiSessionId: 'autoSalonAiSessionId',
  selectedCar: 'selectedCar'
};

const appState = {
  aiSessionPromise: null,
  currentCar: null
};

function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString('en-US')}`;
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(0)}%`;
}

function formatDate(value) {
  if (!value) return 'не указано';
  return new Date(value).toLocaleDateString('ru-RU');
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderStars(rating) {
  const rounded = Math.round(Number(rating || 0));
  const filled = '★'.repeat(Math.max(0, Math.min(5, rounded)));
  const empty = '☆'.repeat(Math.max(0, 5 - rounded));
  return `<span class="stars">${filled}${empty}</span>`;
}

function readSelectedCar() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.selectedCar) || 'null');
  } catch (error) {
    return null;
  }
}

function writeSelectedCar(value) {
  localStorage.setItem(STORAGE_KEYS.selectedCar, JSON.stringify(value));
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const errorMessage = typeof payload === 'string'
      ? payload
      : payload.error || 'Ошибка при обращении к API';
    throw new Error(errorMessage);
  }

  return payload;
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value);
    }
  });

  const query = search.toString();
  return query ? `?${query}` : '';
}

async function fetchCars(params = {}) {
  return apiRequest(`/cars${buildQuery(params)}`);
}

async function fetchCarById(id) {
  return apiRequest(`/cars/${id}`);
}

async function fetchDashboardOverview() {
  return apiRequest('/ai/dashboard/overview');
}

async function fetchLiveRecommendations(carId, sessionId, limit = 3) {
  return apiRequest(`/ai/recommendations/live${buildQuery({ carId, sessionId, limit })}`);
}

async function fetchReviews(carId) {
  return apiRequest(`/ai/reviews${buildQuery({ carId })}`);
}

async function fetchReviewStats(carId) {
  return apiRequest(`/ai/reviews/stats/sentiment${buildQuery({ carId })}`);
}

async function createReview(data) {
  return apiRequest('/ai/reviews', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function fetchChatResponse(message, sessionId, currentCarId) {
  return apiRequest('/ai/chat/respond', {
    method: 'POST',
    body: JSON.stringify({
      message,
      sessionId,
      currentCarId
    })
  });
}

async function fetchServicePrediction(date, serviceType) {
  return apiRequest(`/ai/service-predictions/recommendation${buildQuery({ date, serviceType })}`);
}

async function createBooking(data) {
  return apiRequest('/bookings', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function createOrder(data) {
  return apiRequest('/orders', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function markRecommendationClicked(recommendationId) {
  return apiRequest(`/ai/recommendations/${recommendationId}/click`, {
    method: 'POST',
    body: JSON.stringify({})
  });
}

async function getOrCreateAiSession() {
  if (!appState.aiSessionPromise) {
    appState.aiSessionPromise = (async () => {
      const savedId = Number(localStorage.getItem(STORAGE_KEYS.aiSessionId));
      if (savedId) {
        return savedId;
      }

      const result = await apiRequest('/ai/sessions', {
        method: 'POST',
        body: JSON.stringify({
          deviceInfo: {
            browser: navigator.userAgent,
            language: navigator.language,
            platform: navigator.platform
          }
        })
      });

      localStorage.setItem(STORAGE_KEYS.aiSessionId, String(result.session.id));
      return result.session.id;
    })();
  }

  return appState.aiSessionPromise;
}

async function trackAiEvent({ carId, eventType, timeSpentSeconds = 0, pageUrl = window.location.pathname + window.location.search }) {
  try {
    const sessionId = await getOrCreateAiSession();
    await apiRequest('/ai/events/click', {
      method: 'POST',
      body: JSON.stringify({
        sessionId,
        carId,
        eventType,
        pageUrl,
        timeSpentSeconds
      })
    });
  } catch (error) {
    console.error('Не удалось записать AI-событие:', error);
  }
}

function getCarEmoji(bodyType) {
  const map = {
    Sedan: '🚘',
    SUV: '🚙',
    Hatchback: '🚗',
    Coupe: '🏎️'
  };
  return map[bodyType] || '🚗';
}

function buildCarCard(car) {
  const discountBadge = car.dynamicPricing?.active
    ? `<span class="tag tag-sale">-${formatPercent(car.discountPercent)}</span>`
    : '';

  const demandBadge = car.aiSummary?.demandLabel
    ? `<span class="tag tag-soft">${escapeHtml(car.aiSummary.demandLabel)}</span>`
    : '';

  const rating = car.aiSummary?.reviewCount
    ? `<div class="mini-meta">${renderStars(car.aiSummary.averageRating)} <span>${car.aiSummary.averageRating.toFixed(1)} (${car.aiSummary.reviewCount})</span></div>`
    : '<div class="mini-meta">Новый автомобиль в каталоге</div>';

  return `
    <article class="card car-showcase-card">
      <div class="card-content">
        <div class="card-badge-row">
          ${discountBadge}
          ${demandBadge}
        </div>
        <div class="car-icon-panel">${getCarEmoji(car.bodyType)}</div>
        <h3 class="card-title">${escapeHtml(car.model)}</h3>
        <p class="card-text">${escapeHtml(car.description || '')}</p>
        <div class="mini-specs">
          <span>${escapeHtml(car.bodyType)}</span>
          <span>${escapeHtml(car.engine)}</span>
          <span>${escapeHtml(car.transmission)}</span>
        </div>
        <div class="price-stack">
          <strong>${formatCurrency(car.price)}</strong>
          ${car.dynamicPricing?.active ? `<span class="old-price">${formatCurrency(car.basePrice)}</span>` : ''}
        </div>
        ${rating}
        <div class="card-footer">
          <a href="/catalog/car.html?id=${car.id}" class="btn btn-primary">Подробнее</a>
        </div>
      </div>
    </article>
  `;
}

function buildRecommendationCard(item) {
  return `
    <article class="mini-ai-card">
      <div class="mini-ai-header">
        <span class="mini-ai-score">${Math.round(item.score * 100)}% match</span>
        ${item.car.dynamicPricing?.active ? `<span class="tag tag-sale">-${formatPercent(item.car.discountPercent)}</span>` : ''}
      </div>
      <div class="mini-ai-icon">${getCarEmoji(item.car.bodyType)}</div>
      <h3>${escapeHtml(item.car.model)}</h3>
      <p>${escapeHtml(item.car.description)}</p>
      <ul class="reason-list">
        ${item.reasons.map(reason => `<li>${escapeHtml(reason)}</li>`).join('')}
      </ul>
      <div class="price-stack compact">
        <strong>${formatCurrency(item.car.price)}</strong>
        ${item.car.dynamicPricing?.active ? `<span class="old-price">${formatCurrency(item.car.basePrice)}</span>` : ''}
      </div>
      <a href="/catalog/car.html?id=${item.car.id}" class="btn btn-secondary recommendation-link" data-rec-id="${item.id}" data-car-id="${item.car.id}">
        Открыть
      </a>
    </article>
  `;
}

function buildReviewCard(review) {
  return `
    <article class="review-card">
      <div class="review-card-header">
        <div>
          <h4>${escapeHtml(review.title || 'Новый отзыв')}</h4>
          <div class="mini-meta">${renderStars(review.rating)} <span>${review.rating}/5</span></div>
        </div>
        <span class="tag ${review.sentiment === 'positive' ? 'tag-success' : review.sentiment === 'negative' ? 'tag-danger' : 'tag-soft'}">
          ${review.sentiment === 'positive' ? 'Позитивный' : review.sentiment === 'negative' ? 'Негативный' : 'Нейтральный'}
        </span>
      </div>
      <p>${escapeHtml(review.text)}</p>
      <div class="review-card-footer">
        <span>${formatDate(review.createdAt)}</span>
        <span>Тональность: ${Number(review.sentimentScore || 0).toFixed(2)}</span>
      </div>
    </article>
  `;
}

function appendChatMessage(container, role, text, recommendations = []) {
  const wrapper = document.createElement('div');
  wrapper.className = `chat-message ${role}`;

  const recommendationsHtml = recommendations.length
    ? `<div class="chat-recommendations">${recommendations.map(car => `<a href="/catalog/car.html?id=${car.id}" class="chat-chip">${escapeHtml(car.model)}</a>`).join('')}</div>`
    : '';

  wrapper.innerHTML = `
    <div class="chat-bubble">
      <p>${escapeHtml(text)}</p>
      ${recommendationsHtml}
    </div>
  `;

  container.appendChild(wrapper);
  container.scrollTop = container.scrollHeight;
}

function renderServicePredictionCard(prediction) {
  return `
    <div class="ai-side-card">
      <h3>Прогноз загрузки сервиса</h3>
      <div class="metric-list">
        <div><span>Дата</span><strong>${escapeHtml(prediction.forecastedDate)}</strong></div>
        <div><span>Загрузка</span><strong>${formatPercent(prediction.predictedUtilization)}</strong></div>
        <div><span>Ожидание</span><strong>${prediction.estimatedWaitMinutes} мин</strong></div>
        <div><span>Лучший слот</span><strong>${escapeHtml(prediction.recommendedTimeSlot)}</strong></div>
      </div>
      <p class="muted">${escapeHtml(prediction.statusLabel)}. Пиковые часы: ${prediction.peakHours.join(', ')}.</p>
    </div>
  `;
}

function showFormMessage(container, type, message) {
  if (!container) return;
  container.innerHTML = `<div class="alert alert-${type}">${escapeHtml(message)}</div>`;
}

async function renderCatalog() {
  const container = document.querySelector('[data-catalog-grid]');
  if (!container) return;

  const limit = Number(container.dataset.limit || 0) || undefined;
  const cars = await fetchCars(limit ? { limit } : {});
  container.innerHTML = cars.map(buildCarCard).join('');
}

async function renderHomeAiOverview() {
  const metricsContainer = document.getElementById('aiOverview');
  const dealsContainer = document.getElementById('aiHighlights');

  if (!metricsContainer && !dealsContainer) {
    return;
  }

  try {
    const overview = await fetchDashboardOverview();

    if (metricsContainer) {
      metricsContainer.innerHTML = `
        <article class="metric-card">
          <span class="metric-label">CTR рекомендаций</span>
          <strong class="metric-value">${overview.recommendations.ctrPercent}%</strong>
        </article>
        <article class="metric-card">
          <span class="metric-label">Отзывов проанализировано</span>
          <strong class="metric-value">${overview.reviews.total}</strong>
        </article>
        <article class="metric-card">
          <span class="metric-label">Активных ценовых правил</span>
          <strong class="metric-value">${overview.activePricingRules}</strong>
        </article>
        <article class="metric-card">
          <span class="metric-label">Чат-сообщений обработано</span>
          <strong class="metric-value">${overview.chatMessages}</strong>
        </article>
      `;
    }

    if (dealsContainer) {
      dealsContainer.innerHTML = overview.activeDeals.map(deal => `
        <article class="card ai-highlight-card">
          <div class="card-content">
            <span class="tag tag-sale">-${formatPercent(deal.discountPercent)}</span>
            <h3 class="card-title">${escapeHtml(deal.model)}</h3>
            <p class="card-text">ИИ-модуль динамического ценообразования уже применил выгоду к этой модели.</p>
            <div class="price-stack">
              <strong>${formatCurrency(deal.price)}</strong>
              <span class="old-price">${formatCurrency(deal.basePrice)}</span>
            </div>
            <a href="/catalog/car.html?id=${deal.id}" class="btn btn-secondary">Посмотреть модель</a>
          </div>
        </article>
      `).join('');
    }
  } catch (error) {
    console.error('Ошибка загрузки AI-обзора:', error);
  }
}

async function renderCarDetail() {
  const container = document.querySelector('[data-car-detail]');
  if (!container) return;

  const carId = new URLSearchParams(window.location.search).get('id');
  if (!carId) {
    container.innerHTML = '<div class="empty-state">Автомобиль не найден.</div>';
    return;
  }

  try {
    const sessionId = await getOrCreateAiSession();
    const [insights, recommendationsPayload, reviews, reviewStats] = await Promise.all([
      fetchCarById(carId),
      fetchLiveRecommendations(carId, sessionId, 3),
      fetchReviews(carId),
      fetchReviewStats(carId)
    ]);

    appState.currentCar = insights.car;

    container.innerHTML = `
      <div class="detail-layout">
        <section class="hero-card">
          <div class="hero-visual">
            <div class="hero-emoji">${getCarEmoji(insights.car.bodyType)}</div>
            <div class="hero-badges">
              <span class="tag tag-soft">${escapeHtml(insights.car.bodyType)}</span>
              <span class="tag tag-soft">${escapeHtml(insights.car.drivetrain)}</span>
              ${insights.pricing.active ? `<span class="tag tag-sale">-${formatPercent(insights.car.discountPercent)}</span>` : ''}
            </div>
          </div>
          <div class="hero-copy">
            <a href="/catalog/index.html" class="back-link">← Вернуться в каталог</a>
            <h1>${escapeHtml(insights.car.model)}</h1>
            <p class="hero-description">${escapeHtml(insights.car.description)}</p>
            <div class="price-stack hero-price">
              <strong>${formatCurrency(insights.car.price)}</strong>
              ${insights.pricing.active ? `<span class="old-price">${formatCurrency(insights.car.basePrice)}</span>` : ''}
            </div>
            <div class="inline-specs">
              <span>${escapeHtml(insights.car.year)} год</span>
              <span>${escapeHtml(insights.car.engine)}</span>
              <span>${escapeHtml(insights.car.transmission)}</span>
              <span>${escapeHtml(insights.car.fuelType)}</span>
            </div>
            <div class="action-row">
              <button class="btn btn-primary" id="buyCarButton">Купить сейчас</button>
              <a href="/service/book.html" class="btn btn-secondary">Сервис и тест-драйв</a>
            </div>
          </div>
        </section>

        <section class="ai-insights-grid">
          <article class="ai-side-card">
            <h3>Ценовая рекомендация</h3>
            <p class="metric-value">${insights.pricing.active ? formatCurrency(insights.pricing.currentPrice) : formatCurrency(insights.car.basePrice)}</p>
            <p class="muted">${escapeHtml(insights.pricing.reasonText)}</p>
          </article>
          <article class="ai-side-card">
            <h3>Спрос по прогнозу</h3>
            <p class="metric-value">${escapeHtml(insights.inventory?.demandLabel || 'Стабильный')}</p>
            <p class="muted">${escapeHtml(insights.inventory?.stockLabel || 'Наличие уточняется')}</p>
          </article>
          <article class="ai-side-card">
            <h3>Настроение покупателей</h3>
            <p class="metric-value">${reviewStats.totalReviews ? reviewStats.averageRating.toFixed(1) : 'Новый'}</p>
            <p class="muted">${reviewStats.totalReviews ? `Средняя тональность ${reviewStats.averageSentimentScore}` : 'Отзывы появятся после первых заказов'}</p>
          </article>
        </section>

        <section class="ai-section-card">
          <div class="section-heading-row">
            <div>
              <h2>ИИ-подбор похожих автомобилей</h2>
              <p>Подбор учитывает кузов, бюджет, историю сессии и отзывы.</p>
            </div>
          </div>
          <div class="recommendation-grid">
            ${recommendationsPayload.recommendations.map(buildRecommendationCard).join('')}
          </div>
        </section>

        <section class="dual-panel">
          <div class="ai-section-card">
            <div class="section-heading-row">
              <div>
                <h2>Отзывы и анализ тональности</h2>
                <p>${reviewStats.totalReviews} отзывов, средний рейтинг ${reviewStats.totalReviews ? reviewStats.averageRating.toFixed(1) : '0.0'}</p>
              </div>
              <div class="mini-meta">${renderStars(reviewStats.averageRating)}</div>
            </div>
            <div class="review-list">
              ${reviews.length ? reviews.map(buildReviewCard).join('') : '<div class="empty-state">Пока отзывов нет. Оставьте первый.</div>'}
            </div>
          </div>

          <div class="ai-section-card">
            <h2>Оставить отзыв</h2>
            <p>Система сама определит тональность и добавит отзыв в аналитику.</p>
            <div id="reviewMessage"></div>
            <form id="reviewForm" class="stacked-form">
              <div class="form-group">
                <label for="reviewTitle">Заголовок</label>
                <input id="reviewTitle" name="title" type="text" placeholder="Например: Отличный городской седан">
              </div>
              <div class="form-group">
                <label for="reviewRating">Оценка</label>
                <select id="reviewRating" name="rating" required>
                  <option value="5">5</option>
                  <option value="4">4</option>
                  <option value="3">3</option>
                  <option value="2">2</option>
                  <option value="1">1</option>
                </select>
              </div>
              <div class="form-group">
                <label for="reviewText">Текст отзыва</label>
                <textarea id="reviewText" name="text" required placeholder="Расскажите, чем понравилась или не понравилась машина"></textarea>
              </div>
              <button class="btn btn-primary" type="submit">Отправить отзыв</button>
            </form>
          </div>
        </section>

        <section class="ai-section-card">
          <div class="section-heading-row">
            <div>
              <h2>ИИ-консультант</h2>
              <p>Спросите про сравнение, цену, сервис или подбор альтернатив.</p>
            </div>
          </div>
          <div class="chat-shell">
            <div class="chat-messages" id="chatMessages"></div>
            <div class="quick-actions">
              <button class="quick-action" data-chat-prompt="Сравни эту модель с похожими вариантами">Сравнить</button>
              <button class="quick-action" data-chat-prompt="Есть ли сейчас скидка на эту модель?">Скидка</button>
              <button class="quick-action" data-chat-prompt="Подойдет ли эта машина для семьи?">Для семьи</button>
            </div>
            <form id="chatForm" class="chat-form">
              <input type="text" id="chatInput" placeholder="Например: подбери похожий седан до 30000" required>
              <button class="btn btn-secondary" type="submit">Спросить</button>
            </form>
          </div>
        </section>
      </div>
    `;

    appendChatMessage(
      document.getElementById('chatMessages'),
      'assistant',
      `Я уже проанализировал ${insights.car.model}. Могу сравнить его с альтернативами, подсказать по скидке или сервису.`,
      recommendationsPayload.recommendations.map(item => item.car)
    );

    document.getElementById('buyCarButton')?.addEventListener('click', async () => {
      writeSelectedCar({
        id: insights.car.id,
        model: insights.car.model,
        price: insights.car.price
      });
      await trackAiEvent({ carId: insights.car.id, eventType: 'add_to_cart' });
      window.location.href = '/order/checkout.html';
    });

    document.querySelectorAll('.recommendation-link').forEach(link => {
      link.addEventListener('click', async (event) => {
        event.preventDefault();
        const recommendationId = Number(link.dataset.recId);
        const nextCarId = Number(link.dataset.carId);

        try {
          await markRecommendationClicked(recommendationId);
          await trackAiEvent({ carId: nextCarId, eventType: 'click' });
        } catch (error) {
          console.error('Не удалось отметить клик по рекомендации:', error);
        }

        window.location.href = link.href;
      });
    });

    document.getElementById('reviewForm')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const formData = new FormData(form);

      try {
        await createReview({
          carId: insights.car.id,
          title: formData.get('title'),
          rating: Number(formData.get('rating')),
          text: formData.get('text')
        });

        await renderCarDetail();
        showFormMessage(document.getElementById('reviewMessage'), 'success', 'Отзыв сохранен и добавлен в AI-аналитику.');
      } catch (error) {
        showFormMessage(document.getElementById('reviewMessage'), 'danger', error.message);
      }
    });

    document.querySelectorAll('[data-chat-prompt]').forEach(button => {
      button.addEventListener('click', () => {
        const input = document.getElementById('chatInput');
        input.value = button.dataset.chatPrompt;
        input.focus();
      });
    });

    document.getElementById('chatForm')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const input = document.getElementById('chatInput');
      const messages = document.getElementById('chatMessages');
      const message = input.value.trim();

      if (!message) return;

      appendChatMessage(messages, 'user', message);
      input.value = '';

      try {
        const answer = await fetchChatResponse(message, sessionId, insights.car.id);
        appendChatMessage(messages, 'assistant', answer.response, answer.recommendations || []);
      } catch (error) {
        appendChatMessage(messages, 'assistant', `Не удалось получить ответ: ${error.message}`);
      }
    });

    await trackAiEvent({ carId: insights.car.id, eventType: 'view' });
  } catch (error) {
    console.error(error);
    container.innerHTML = `<div class="empty-state">Не удалось загрузить карточку автомобиля: ${escapeHtml(error.message)}</div>`;
  }
}

async function renderServicePage() {
  const form = document.getElementById('bookingForm');
  const sidePanel = document.getElementById('serviceAiPanel');
  if (!form || !sidePanel) return;

  try {
    const services = await apiRequest('/services');
    const select = form.querySelector('select[name="serviceType"]');
    if (select) {
      select.innerHTML = services.map(service => `<option value="${escapeHtml(service.name)}">${escapeHtml(service.name)}</option>`).join('');
    }
  } catch (error) {
    console.error('Не удалось загрузить список услуг:', error);
  }

  const dateInput = form.querySelector('input[name="date"]');
  if (dateInput) {
    dateInput.min = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16);
  }

  const refreshPrediction = async () => {
    const date = form.querySelector('input[name="date"]')?.value;
    const serviceType = form.querySelector('select[name="serviceType"]')?.value;

    if (!date || !serviceType) {
      sidePanel.innerHTML = `
        <div class="ai-side-card">
          <h3>ИИ-рекомендация</h3>
          <p>Выберите дату и тип услуги, чтобы получить прогноз загрузки сервиса и лучший слот.</p>
        </div>
      `;
      return;
    }

    try {
      const prediction = await fetchServicePrediction(date, serviceType);
      sidePanel.innerHTML = renderServicePredictionCard(prediction);
    } catch (error) {
      sidePanel.innerHTML = `<div class="alert alert-danger">${escapeHtml(error.message)}</div>`;
    }
  };

  form.addEventListener('change', refreshPrediction);
  await refreshPrediction();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    try {
      const result = await createBooking({
        name: formData.get('name'),
        phone: formData.get('phone'),
        email: formData.get('email'),
        carModel: formData.get('carModel'),
        licensePlate: formData.get('licensePlate'),
        serviceType: formData.get('serviceType'),
        date: formData.get('date'),
        description: formData.get('description')
      });

      showFormMessage(document.getElementById('bookingMessage'), 'success', `Запись создана. ID брони: ${result.booking.id}.`);
      sidePanel.innerHTML = renderServicePredictionCard(result.prediction);
      form.reset();
    } catch (error) {
      showFormMessage(document.getElementById('bookingMessage'), 'danger', error.message);
    }
  });
}

async function renderCheckoutPage() {
  const form = document.getElementById('orderForm');
  const summary = document.getElementById('orderSummary');
  const aiSummary = document.getElementById('checkoutAiSummary');
  if (!form || !summary || !aiSummary) return;

  const selectedCar = readSelectedCar();

  if (!selectedCar?.id) {
    summary.innerHTML = `
      <div class="empty-state">
        Сначала выберите автомобиль в каталоге.
        <div class="mt-1"><a href="/catalog/index.html" class="btn btn-primary">Открыть каталог</a></div>
      </div>
    `;
    aiSummary.innerHTML = '';
    return;
  }

  try {
    const insights = await fetchCarById(selectedCar.id);

    summary.innerHTML = `
      <div class="summary-item">
        <span>${escapeHtml(insights.car.model)}</span>
        <span>${formatCurrency(insights.car.price)}</span>
      </div>
      ${insights.pricing.active ? `
        <div class="summary-item">
          <span>Базовая цена</span>
          <span class="old-price">${formatCurrency(insights.car.basePrice)}</span>
        </div>
      ` : ''}
      <div class="summary-total">
        <span>Итого</span>
        <span>${formatCurrency(insights.car.price)}</span>
      </div>
    `;

    aiSummary.innerHTML = `
      <div class="ai-side-card">
        <h3>ИИ-подсказка перед покупкой</h3>
        <div class="metric-list">
          <div><span>Спрос</span><strong>${escapeHtml(insights.inventory?.demandLabel || 'Стабильный')}</strong></div>
          <div><span>Остаток</span><strong>${escapeHtml(insights.inventory?.stockLabel || 'В наличии')}</strong></div>
          <div><span>Отзывы</span><strong>${insights.reviewStats.totalReviews ? insights.reviewStats.averageRating.toFixed(1) : 'Новых пока нет'}</strong></div>
        </div>
        <p class="muted">${escapeHtml(insights.highlights.join(' • '))}</p>
      </div>
    `;
  } catch (error) {
    summary.innerHTML = `<div class="alert alert-danger">${escapeHtml(error.message)}</div>`;
    aiSummary.innerHTML = '';
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    try {
      const sessionId = await getOrCreateAiSession();
      const result = await createOrder({
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        passportId: formData.get('passportId'),
        city: formData.get('city'),
        street: formData.get('street'),
        apartment: formData.get('apartment'),
        postalCode: formData.get('postalCode'),
        deliveryMethod: formData.get('deliveryMethod'),
        paymentMethod: formData.get('paymentMethod'),
        carId: selectedCar.id,
        sessionId
      });

      showFormMessage(document.getElementById('orderMessage'), 'success', `Заказ оформлен. ID: ${result.order.id}.`);
      localStorage.removeItem(STORAGE_KEYS.selectedCar);
      form.reset();
      summary.innerHTML = '<div class="empty-state">Заказ оформлен. Можно вернуться в каталог.</div>';
      aiSummary.innerHTML = '<div class="alert alert-info">ИИ-аналитика обновится после следующего визита клиента.</div>';
    } catch (error) {
      showFormMessage(document.getElementById('orderMessage'), 'danger', error.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    if (
      document.querySelector('[data-car-detail]')
      || document.getElementById('bookingForm')
      || document.getElementById('orderForm')
    ) {
      await getOrCreateAiSession();
    }

    await Promise.all([
      renderCatalog(),
      renderHomeAiOverview(),
      renderCarDetail(),
      renderServicePage(),
      renderCheckoutPage()
    ]);
  } catch (error) {
    console.error('Ошибка инициализации интерфейса:', error);
  }
});
