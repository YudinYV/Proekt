const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Auto Salon API',
      version: '1.0.0',
      description: 'API для автосалона - каталог автомобилей, сервис и заказы'
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development server'
      }
    ]
  },
  apis: [__filename]
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Mock database
const cars = [
  { id: 1, model: 'Toyota Camry', year: 2023, transmission: 'Automatic', engine: '2.5L', mileage: 0, price: 25000 },
  { id: 2, model: 'Honda Civic', year: 2023, transmission: 'Manual', engine: '1.8L', mileage: 5000, price: 22000 },
  { id: 3, model: 'BMW X5', year: 2022, transmission: 'Automatic', engine: '3.0L', mileage: 12000, price: 55000 },
  { id: 4, model: 'Mercedes-Benz C-Class', year: 2023, transmission: 'Automatic', engine: '2.0L', mileage: 8000, price: 45000 },
  { id: 5, model: 'Audi A4', year: 2022, transmission: 'Automatic', engine: '2.0L', mileage: 15000, price: 42000 },
  { id: 6, model: 'Volkswagen Golf', year: 2023, transmission: 'Manual', engine: '1.4L', mileage: 3000, price: 28000 },
  { id: 7, model: 'Ford Mustang', year: 2022, transmission: 'Automatic', engine: '5.0L', mileage: 20000, price: 60000 },
  { id: 8, model: 'Mazda CX-5', year: 2023, transmission: 'Automatic', engine: '2.5L', mileage: 2000, price: 32000 }
];

const services = [
  { id: 1, name: 'Техническое обслуживание', price: 150, duration: '1-2 часа' },
  { id: 2, name: 'Замена масла', price: 50, duration: '30-45 минут' },
  { id: 3, name: 'Диагностика', price: 100, duration: '1 час' },
  { id: 4, name: 'Мойка', price: 30, duration: '30 минут' },
  { id: 5, name: 'Продажа запчастей', price: 50, duration: 'по договоренности' },
  { id: 6, name: 'Страховка', price: 200, duration: 'оформление' }
];

let bookings = [];
let orders = [];

// API Routes

/**
 * @swagger
 * /api/cars:
 *   get:
 *     summary: Получить список всех автомобилей
 *     tags: [Автомобили]
 *     responses:
 *       200:
 *         description: Список автомобилей
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: number
 *                   model:
 *                     type: string
 *                   year:
 *                     type: number
 *                   transmission:
 *                     type: string
 *                   engine:
 *                     type: string
 *                   mileage:
 *                     type: number
 *                   price:
 *                     type: number
 */
app.get('/api/cars', (req, res) => {
  res.json(cars);
});

/**
 * @swagger
 * /api/cars/{id}:
 *   get:
 *     summary: Получить информацию об автомобиле по ID
 *     tags: [Автомобили]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Информация об автомобиле
 *       404:
 *         description: Автомобиль не найден
 */
app.get('/api/cars/:id', (req, res) => {
  const car = cars.find(c => c.id === parseInt(req.params.id));
  if (!car) {
    return res.status(404).json({ error: 'Автомобиль не найден' });
  }
  res.json(car);
});

/**
 * @swagger
 * /api/services:
 *   get:
 *     summary: Получить список всех услуг
 *     tags: [Услуги]
 *     responses:
 *       200:
 *         description: Список услуг
 */
app.get('/api/services', (req, res) => {
  res.json(services);
});

/**
 * @swagger
 * /api/services/{id}:
 *   get:
 *     summary: Получить информацию об услуге по ID
 *     tags: [Услуги]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Информация об услуге
 *       404:
 *         description: Услуга не найдена
 */
app.get('/api/services/:id', (req, res) => {
  const service = services.find(s => s.id === parseInt(req.params.id));
  if (!service) {
    return res.status(404).json({ error: 'Услуга не найдена' });
  }
  res.json(service);
});

/**
 * @swagger
 * /api/bookings:
 *   post:
 *     summary: Создать бронирование услуги
 *     tags: [Бронирование]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *               carModel:
 *                 type: string
 *               licensePlate:
 *                 type: string
 *               serviceType:
 *                 type: string
 *               date:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Бронирование создано
 *       400:
 *         description: Ошибка валидации
 */
app.post('/api/bookings', (req, res) => {
  const { name, phone, email, carModel, licensePlate, serviceType, date, description } = req.body;
  
  if (!name || !phone || !email || !serviceType || !date) {
    return res.status(400).json({ error: 'Все поля обязательны' });
  }

  const booking = {
    id: bookings.length + 1,
    name,
    phone,
    email,
    carModel,
    licensePlate,
    serviceType,
    date,
    description,
    status: 'pending',
    createdAt: new Date()
  };

  bookings.push(booking);
  res.status(201).json({ success: true, booking });
});

/**
 * @swagger
 * /api/bookings:
 *   get:
 *     summary: Получить список всех бронирований
 *     tags: [Бронирование]
 *     responses:
 *       200:
 *         description: Список бронирований
 */
app.get('/api/bookings', (req, res) => {
  res.json(bookings);
});

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Создать заказ на покупку автомобиля
 *     tags: [Заказы]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               passportId:
 *                 type: string
 *               city:
 *                 type: string
 *               street:
 *                 type: string
 *               apartment:
 *                 type: string
 *               postalCode:
 *                 type: string
 *               deliveryMethod:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *               carId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Заказ создан
 */
app.post('/api/orders', (req, res) => {
  const { firstName, lastName, email, phone, passportId, city, street, apartment, postalCode, deliveryMethod, paymentMethod, carId } = req.body;
  
  if (!firstName || !lastName || !email || !phone || !city || !deliveryMethod || !paymentMethod) {
    return res.status(400).json({ error: 'Все поля обязательны' });
  }

  const car = cars.find(c => c.id === carId);
  const total = car ? car.price : 0;

  const order = {
    id: orders.length + 1,
    firstName,
    lastName,
    email,
    phone,
    passportId,
    city,
    street,
    apartment,
    postalCode,
    deliveryMethod,
    paymentMethod,
    carId,
    total,
    status: 'pending',
    createdAt: new Date()
  };

  orders.push(order);
  res.status(201).json({ success: true, order });
});

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Получить список всех заказов
 *     tags: [Заказы]
 *     responses:
 *       200:
 *         description: Список заказов
 */
app.get('/api/orders', (req, res) => {
  res.json(orders);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚗 Auto Salon API server running on http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
});
