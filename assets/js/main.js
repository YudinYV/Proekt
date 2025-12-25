const API_BASE = 'http://localhost:3000/api';

// ==================== ПОЛУЧЕНИЕ ДАННЫХ ====================

async function fetchCars() {
  try {
    const response = await fetch(`${API_BASE}/cars`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка загрузки автомобилей:', error);
    return [];
  }
}

async function fetchCarById(id) {
  try {
    const response = await fetch(`${API_BASE}/cars/${id}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка загрузки автомобиля:', error);
    return null;
  }
}

async function fetchServices() {
  try {
    const response = await fetch(`${API_BASE}/services`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка загрузки услуг:', error);
    return [];
  }
}

// ==================== СОЗДАНИЕ БРОНИРОВАНИЯ ====================

async function createBooking(data) {
  try {
    const response = await fetch(`${API_BASE}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error('Ошибка при создании бронирования');
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Ошибка:', error);
    throw error;
  }
}

// ==================== СОЗДАНИЕ ЗАКАЗА ====================

async function createOrder(data) {
  try {
    const response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error('Ошибка при создании заказа');
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Ошибка:', error);
    throw error;
  }
}

// ==================== РЕНДЕРИНГ КАТАЛОГА ====================

async function renderCatalog() {
  const cars = await fetchCars();
  const catalogGrid = document.querySelector('.catalog-grid');
  
  if (!catalogGrid) return;

  catalogGrid.innerHTML = cars.map(car => `
    <div class="card">
      <div class="car-emoji">🚗</div>
      <h3>${car.model}</h3>
      <p><strong>Год:</strong> ${car.year}</p>
      <p><strong>КПП:</strong> ${car.transmission}</p>
      <p><strong>Объем:</strong> ${car.engine}</p>
      <p><strong>Пробег:</strong> ${car.mileage} км</p>
      <p class="price">$${car.price.toLocaleString()}</p>
      <a href="./car.html?id=${car.id}" class="btn btn-primary">Подробнее</a>
    </div>
  `).join('');
}

// ==================== РЕНДЕРИНГ СТРАНИЦЫ МАШИНЫ ====================

async function renderCarDetail() {
  const urlParams = new URLSearchParams(window.location.search);
  const carId = urlParams.get('id');

  if (!carId) {
    document.body.innerHTML = '<p>Автомобиль не найден</p>';
    return;
  }

  const car = await fetchCarById(carId);

  if (!car) {
    document.body.innerHTML = '<p>Ошибка загрузки данных</p>';
    return;
  }

  const carDetail = document.querySelector('.car-detail');
  if (carDetail) {
    carDetail.innerHTML = `
      <div class="car-image">
        <div class="emoji-large">🚗</div>
      </div>
      <div class="car-info">
        <h1>${car.model}</h1>
        <p class="price">$${car.price.toLocaleString()}</p>
        
        <table class="specs-table">
          <tr>
            <th>Характеристика</th>
            <th>Значение</th>
          </tr>
          <tr>
            <td>Год выпуска</td>
            <td>${car.year}</td>
          </tr>
          <tr>
            <td>Коробка передач</td>
            <td>${car.transmission}</td>
          </tr>
          <tr>
            <td>Объем двигателя</td>
            <td>${car.engine}</td>
          </tr>
          <tr>
            <td>Пробег</td>
            <td>${car.mileage} км</td>
          </tr>
        </table>

        <div class="features">
          <h3>✨ Особенности</h3>
          <ul>
            <li>✓ Отличное техническое состояние</li>
            <li>✓ Полная история обслуживания</li>
            <li>✓ Оригинальный пробег</li>
            <li>✓ Все документы в порядке</li>
          </ul>
        </div>

        <button class="btn btn-primary" onclick="buyNow(${car.id}, '${car.model}', ${car.price})">
          Купить ($${car.price.toLocaleString()})
        </button>
      </div>
    `;
  }
}

// ==================== ФУНКЦИЯ ПОКУПКИ ====================

function buyNow(carId, model, price) {
  // Сохраняем в localStorage и переходим на checkout
  localStorage.setItem('selectedCar', JSON.stringify({ id: carId, model, price }));
  window.location.href = '../order/checkout.html';
}

// ==================== ОБРАБОТКА ФОРМЫ БРОНИРОВАНИЯ ====================

document.addEventListener('DOMContentLoaded', function() {
  // Форма бронирования услуги
  const bookingForm = document.querySelector('form[action*="booking"]');
  if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const data = {
        name: document.querySelector('input[name="name"]')?.value,
        phone: document.querySelector('input[name="phone"]')?.value,
        email: document.querySelector('input[name="email"]')?.value,
        carModel: document.querySelector('input[name="carModel"]')?.value,
        licensePlate: document.querySelector('input[name="licensePlate"]')?.value,
        serviceType: document.querySelector('select[name="serviceType"]')?.value,
        date: document.querySelector('input[name="date"]')?.value,
        description: document.querySelector('textarea[name="description"]')?.value
      };

      try {
        const result = await createBooking(data);
        alert(`✅ Бронирование успешно создано! ID: ${result.booking.id}`);
        bookingForm.reset();
      } catch (error) {
        alert('❌ Ошибка при создании бронирования');
      }
    });
  }

  // Форма заказа
  const orderForm = document.querySelector('form[action*="order"]');
  if (orderForm) {
    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const selectedCar = JSON.parse(localStorage.getItem('selectedCar') || '{}');

      const data = {
        firstName: document.querySelector('input[name="firstName"]')?.value,
        lastName: document.querySelector('input[name="lastName"]')?.value,
        email: document.querySelector('input[name="email"]')?.value,
        phone: document.querySelector('input[name="phone"]')?.value,
        passportId: document.querySelector('input[name="passportId"]')?.value,
        city: document.querySelector('input[name="city"]')?.value,
        street: document.querySelector('input[name="street"]')?.value,
        apartment: document.querySelector('input[name="apartment"]')?.value,
        postalCode: document.querySelector('input[name="postalCode"]')?.value,
        deliveryMethod: document.querySelector('input[name="deliveryMethod"]:checked')?.value,
        paymentMethod: document.querySelector('input[name="paymentMethod"]:checked')?.value,
        carId: selectedCar.id || null
      };

      try {
        const result = await createOrder(data);
        alert(`✅ Заказ успешно создан! ID: ${result.order.id}\nСумма: $${result.order.total}`);
        localStorage.removeItem('selectedCar');
        orderForm.reset();
        setTimeout(() => window.location.href = '../', 2000);
      } catch (error) {
        alert('❌ Ошибка при создании заказа');
      }
    });
  }

  // Загрузка каталога
  if (document.querySelector('.catalog-grid')) {
    renderCatalog();
  }

  // Загрузка деталей машины
  if (document.querySelector('.car-detail')) {
    renderCarDetail();
  }
});
