const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Auto Salon AI API',
    version: '2.1.0',
    description: 'Единый API автосалона с каталогом, заказами, сервисом и ИИ-сценариями'
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: 'Local server'
    }
  ],
  tags: [
    { name: 'Catalog', description: 'Каталог автомобилей и услуг' },
    { name: 'Orders', description: 'Заказы и записи на сервис' },
    { name: 'AI', description: 'ИИ-сессии, рекомендации, чат и аналитика' },
    { name: 'System', description: 'Служебные маршруты' }
  ],
  components: {
    schemas: {
      CarSummary: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          model: { type: 'string', example: 'Toyota Camry' },
          brand: { type: 'string', example: 'Toyota' },
          year: { type: 'integer', example: 2023 },
          bodyType: { type: 'string', example: 'Sedan' },
          engine: { type: 'string', example: '2.5L' },
          transmission: { type: 'string', example: 'Automatic' },
          price: { type: 'number', example: 23750 },
          basePrice: { type: 'number', example: 25000 },
          discountPercent: { type: 'number', example: 5 },
          description: { type: 'string' }
        }
      },
      CarInsight: {
        type: 'object',
        properties: {
          car: { $ref: '#/components/schemas/CarSummary' },
          reviewStats: {
            type: 'object',
            properties: {
              totalReviews: { type: 'integer', example: 2 },
              averageRating: { type: 'number', example: 4.5 },
              averageSentimentScore: { type: 'number', example: 0.59 }
            }
          },
          pricing: {
            type: 'object',
            properties: {
              active: { type: 'boolean', example: true },
              currentPrice: { type: 'number', example: 23750 },
              reasonText: { type: 'string', example: 'Акция для популярных моделей' }
            }
          },
          inventory: {
            type: 'object',
            properties: {
              predictedDemand: { type: 'number', example: 5 },
              confidenceLevel: { type: 'number', example: 86 },
              demandLabel: { type: 'string', example: 'Высокий спрос' },
              stockLabel: { type: 'string', example: 'Ограниченный остаток' }
            }
          }
        }
      },
      Service: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Техническое обслуживание' },
          price: { type: 'number', example: 150 },
          duration: { type: 'string', example: '1-2 часа' }
        }
      },
      BookingRequest: {
        type: 'object',
        required: ['name', 'phone', 'email', 'serviceType', 'date'],
        properties: {
          name: { type: 'string', example: 'Иван Иванов' },
          phone: { type: 'string', example: '+79990000000' },
          email: { type: 'string', format: 'email', example: 'ivan@example.com' },
          carModel: { type: 'string', example: 'Toyota Camry' },
          licensePlate: { type: 'string', example: 'А123АА96' },
          serviceType: { type: 'string', example: 'Диагностика' },
          date: { type: 'string', format: 'date-time', example: '2026-04-10T11:00:00.000Z' },
          description: { type: 'string', example: 'Появился посторонний шум' }
        }
      },
      OrderRequest: {
        type: 'object',
        required: ['firstName', 'lastName', 'email', 'phone', 'city', 'street', 'postalCode', 'deliveryMethod', 'paymentMethod', 'carId'],
        properties: {
          firstName: { type: 'string', example: 'Иван' },
          lastName: { type: 'string', example: 'Иванов' },
          email: { type: 'string', format: 'email', example: 'ivan@example.com' },
          phone: { type: 'string', example: '+79990000000' },
          passportId: { type: 'string', example: '1234 567890' },
          city: { type: 'string', example: 'Екатеринбург' },
          street: { type: 'string', example: 'Ленина, 1' },
          apartment: { type: 'string', example: '12' },
          postalCode: { type: 'string', example: '620000' },
          deliveryMethod: { type: 'string', example: 'pickup' },
          paymentMethod: { type: 'string', example: 'card' },
          carId: { type: 'integer', example: 1 },
          sessionId: { type: 'integer', example: 1 }
        }
      },
      SessionRequest: {
        type: 'object',
        properties: {
          userId: { type: 'integer', nullable: true, example: 1 },
          deviceInfo: {
            type: 'object',
            additionalProperties: true,
            example: {
              browser: 'Chrome',
              platform: 'macOS'
            }
          }
        }
      },
      ClickEventRequest: {
        type: 'object',
        required: ['sessionId', 'carId', 'eventType'],
        properties: {
          sessionId: { type: 'integer', example: 1 },
          carId: { type: 'integer', example: 1 },
          eventType: { type: 'string', example: 'view' },
          pageUrl: { type: 'string', example: '/catalog/car.html?id=1' },
          timeSpentSeconds: { type: 'integer', example: 42 }
        }
      },
      ReviewRequest: {
        type: 'object',
        required: ['carId', 'rating', 'text'],
        properties: {
          carId: { type: 'integer', example: 1 },
          rating: { type: 'integer', example: 5 },
          title: { type: 'string', example: 'Очень комфортный седан' },
          text: { type: 'string', example: 'Машина тихая, экономичная и отлично подходит для города.' }
        }
      },
      ChatRequest: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string', example: 'подбери седан до 30000' },
          sessionId: { type: 'integer', example: 1 },
          currentCarId: { type: 'integer', example: 1 }
        }
      }
    }
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Проверка состояния API',
        responses: {
          200: {
            description: 'Сервер работает'
          }
        }
      }
    },
    '/api/cars': {
      get: {
        tags: ['Catalog'],
        summary: 'Получить список автомобилей',
        parameters: [
          { in: 'query', name: 'bodyType', schema: { type: 'string' } },
          { in: 'query', name: 'brand', schema: { type: 'string' } },
          { in: 'query', name: 'q', schema: { type: 'string' } },
          { in: 'query', name: 'maxPrice', schema: { type: 'number' } },
          { in: 'query', name: 'limit', schema: { type: 'integer' } }
        ],
        responses: {
          200: {
            description: 'Список автомобилей',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/CarSummary' }
                }
              }
            }
          }
        }
      }
    },
    '/api/cars/{id}': {
      get: {
        tags: ['Catalog'],
        summary: 'Получить расширенную карточку автомобиля',
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' }
          }
        ],
        responses: {
          200: {
            description: 'Расширенная карточка автомобиля',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CarInsight' }
              }
            }
          },
          404: {
            description: 'Автомобиль не найден'
          }
        }
      }
    },
    '/api/services': {
      get: {
        tags: ['Catalog'],
        summary: 'Получить список сервисных услуг',
        responses: {
          200: {
            description: 'Список услуг',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Service' }
                }
              }
            }
          }
        }
      }
    },
    '/api/bookings': {
      get: {
        tags: ['Orders'],
        summary: 'Получить список сервисных записей',
        responses: {
          200: {
            description: 'Список записей'
          }
        }
      },
      post: {
        tags: ['Orders'],
        summary: 'Создать запись на сервис',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/BookingRequest' }
            }
          }
        },
        responses: {
          201: {
            description: 'Запись создана'
          },
          400: {
            description: 'Ошибка валидации'
          }
        }
      }
    },
    '/api/orders': {
      get: {
        tags: ['Orders'],
        summary: 'Получить список заказов',
        responses: {
          200: {
            description: 'Список заказов'
          }
        }
      },
      post: {
        tags: ['Orders'],
        summary: 'Создать заказ на автомобиль',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/OrderRequest' }
            }
          }
        },
        responses: {
          201: {
            description: 'Заказ создан'
          },
          400: {
            description: 'Ошибка валидации'
          }
        }
      }
    },
    '/api/ai/sessions': {
      post: {
        tags: ['AI'],
        summary: 'Создать AI-сессию пользователя',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/SessionRequest' }
            }
          }
        },
        responses: {
          201: {
            description: 'Сессия создана'
          }
        }
      }
    },
    '/api/ai/sessions/{sessionId}': {
      get: {
        tags: ['AI'],
        summary: 'Получить AI-сессию по ID',
        parameters: [
          {
            in: 'path',
            name: 'sessionId',
            required: true,
            schema: { type: 'integer' }
          }
        ],
        responses: {
          200: {
            description: 'Данные сессии'
          },
          404: {
            description: 'Сессия не найдена'
          }
        }
      }
    },
    '/api/ai/events/click': {
      post: {
        tags: ['AI'],
        summary: 'Записать пользовательское событие',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ClickEventRequest' }
            }
          }
        },
        responses: {
          201: {
            description: 'Событие записано'
          }
        }
      }
    },
    '/api/ai/recommendations/live': {
      get: {
        tags: ['AI'],
        summary: 'Получить живые AI-рекомендации для автомобиля',
        parameters: [
          { in: 'query', name: 'carId', required: true, schema: { type: 'integer' } },
          { in: 'query', name: 'sessionId', schema: { type: 'integer' } },
          { in: 'query', name: 'limit', schema: { type: 'integer' } }
        ],
        responses: {
          200: {
            description: 'Подборка рекомендаций'
          }
        }
      }
    },
    '/api/ai/recommendations': {
      get: {
        tags: ['AI'],
        summary: 'Получить историю рекомендаций',
        parameters: [
          { in: 'query', name: 'baseCarId', schema: { type: 'integer' } },
          { in: 'query', name: 'sessionId', schema: { type: 'integer' } },
          { in: 'query', name: 'limit', schema: { type: 'integer' } }
        ],
        responses: {
          200: {
            description: 'История рекомендаций'
          }
        }
      }
    },
    '/api/ai/recommendations/{id}/click': {
      post: {
        tags: ['AI'],
        summary: 'Отметить клик по рекомендации',
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' }
          }
        ],
        responses: {
          200: {
            description: 'Клик зафиксирован'
          },
          404: {
            description: 'Рекомендация не найдена'
          }
        }
      }
    },
    '/api/ai/service-predictions/recommendation': {
      get: {
        tags: ['AI'],
        summary: 'Получить прогноз загрузки сервиса',
        parameters: [
          { in: 'query', name: 'date', schema: { type: 'string', format: 'date-time' } },
          { in: 'query', name: 'serviceType', schema: { type: 'string' } }
        ],
        responses: {
          200: {
            description: 'Прогноз по сервисной загрузке'
          }
        }
      }
    },
    '/api/ai/reviews': {
      get: {
        tags: ['AI'],
        summary: 'Получить отзывы и их AI-анализ',
        parameters: [
          { in: 'query', name: 'carId', schema: { type: 'integer' } },
          { in: 'query', name: 'sentiment', schema: { type: 'string' } }
        ],
        responses: {
          200: {
            description: 'Список отзывов'
          }
        }
      },
      post: {
        tags: ['AI'],
        summary: 'Добавить отзыв и автоматически рассчитать тональность',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ReviewRequest' }
            }
          }
        },
        responses: {
          201: {
            description: 'Отзыв сохранен'
          }
        }
      }
    },
    '/api/ai/chat/respond': {
      post: {
        tags: ['AI'],
        summary: 'Получить ответ AI-консультанта',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ChatRequest' }
            }
          }
        },
        responses: {
          200: {
            description: 'Ответ AI-консультанта'
          }
        }
      }
    },
    '/api/ai/dashboard/overview': {
      get: {
        tags: ['AI'],
        summary: 'Получить сводку по AI-метрикам',
        responses: {
          200: {
            description: 'Сводная аналитика'
          }
        }
      }
    }
  }
};

const swaggerOptions = {
  definition: swaggerDefinition,
  apis: []
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => {
  res.json(swaggerSpec);
});

const cars = [
  {
    id: 1,
    model: 'Toyota Camry',
    brand: 'Toyota',
    year: 2023,
    transmission: 'Automatic',
    engine: '2.5L',
    mileage: 0,
    basePrice: 25000,
    bodyType: 'Sedan',
    fuelType: 'Hybrid',
    drivetrain: 'FWD',
    seats: 5,
    color: 'Pearl White',
    stock: 3,
    description: 'Комфортный бизнес-седан с мягкой подвеской и низким расходом топлива.',
    features: ['Адаптивный круиз-контроль', 'Камера 360', 'Apple CarPlay', 'Подогрев сидений'],
    tags: ['business', 'family', 'comfort', 'economy']
  },
  {
    id: 2,
    model: 'Honda Civic',
    brand: 'Honda',
    year: 2023,
    transmission: 'Manual',
    engine: '1.8L',
    mileage: 5000,
    basePrice: 22000,
    bodyType: 'Sedan',
    fuelType: 'Petrol',
    drivetrain: 'FWD',
    seats: 5,
    color: 'Graphite Grey',
    stock: 4,
    description: 'Практичный седан для города с понятной управляемостью и отличной надежностью.',
    features: ['Экономичный двигатель', 'Двухзонный климат-контроль', 'Пакет систем безопасности Honda Sensing'],
    tags: ['city', 'economy', 'reliable', 'first-car']
  },
  {
    id: 3,
    model: 'BMW X5',
    brand: 'BMW',
    year: 2022,
    transmission: 'Automatic',
    engine: '3.0L',
    mileage: 12000,
    basePrice: 55000,
    bodyType: 'SUV',
    fuelType: 'Petrol',
    drivetrain: 'AWD',
    seats: 5,
    color: 'Black Sapphire',
    stock: 1,
    description: 'Премиальный SUV с уверенной динамикой, полным приводом и богатым оснащением.',
    features: ['Пневмоподвеска', 'Head-up display', 'Панорамная крыша', 'Премиум-аудиосистема'],
    tags: ['premium', 'awd', 'family', 'status']
  },
  {
    id: 4,
    model: 'Mercedes-Benz C-Class',
    brand: 'Mercedes-Benz',
    year: 2023,
    transmission: 'Automatic',
    engine: '2.0L',
    mileage: 8000,
    basePrice: 45000,
    bodyType: 'Sedan',
    fuelType: 'Petrol',
    drivetrain: 'RWD',
    seats: 5,
    color: 'Obsidian Black',
    stock: 2,
    description: 'Элегантный седан с тихим салоном, премиальными материалами и мягким ходом.',
    features: ['MBUX мультимедиа', 'Амбиентная подсветка', 'Пакет ассистентов водителя'],
    tags: ['premium', 'business', 'comfort', 'technology']
  },
  {
    id: 5,
    model: 'Audi A4',
    brand: 'Audi',
    year: 2022,
    transmission: 'Automatic',
    engine: '2.0L',
    mileage: 15000,
    basePrice: 42000,
    bodyType: 'Sedan',
    fuelType: 'Petrol',
    drivetrain: 'AWD',
    seats: 5,
    color: 'Glacier White',
    stock: 2,
    description: 'Технологичный седан с точной управляемостью и универсальным характером.',
    features: ['Virtual Cockpit', 'Полный привод quattro', 'Парковочный ассистент'],
    tags: ['premium', 'technology', 'awd', 'business']
  },
  {
    id: 6,
    model: 'Volkswagen Golf',
    brand: 'Volkswagen',
    year: 2023,
    transmission: 'Manual',
    engine: '1.4L',
    mileage: 3000,
    basePrice: 28000,
    bodyType: 'Hatchback',
    fuelType: 'Petrol',
    drivetrain: 'FWD',
    seats: 5,
    color: 'Moonstone Grey',
    stock: 3,
    description: 'Маневренный хэтчбек с хорошим балансом между динамикой и практичностью.',
    features: ['Цифровая приборная панель', 'Система удержания в полосе', 'Большой багажник для класса'],
    tags: ['city', 'economy', 'practical', 'youth']
  },
  {
    id: 7,
    model: 'Ford Mustang',
    brand: 'Ford',
    year: 2022,
    transmission: 'Automatic',
    engine: '5.0L',
    mileage: 20000,
    basePrice: 60000,
    bodyType: 'Coupe',
    fuelType: 'Petrol',
    drivetrain: 'RWD',
    seats: 4,
    color: 'Race Red',
    stock: 1,
    description: 'Эмоциональное купе для тех, кто хочет максимум драйва и яркий внешний вид.',
    features: ['V8 двигатель', 'Launch control', 'Спортивная подвеска', 'Recaro seats'],
    tags: ['sport', 'performance', 'status', 'weekend']
  },
  {
    id: 8,
    model: 'Mazda CX-5',
    brand: 'Mazda',
    year: 2023,
    transmission: 'Automatic',
    engine: '2.5L',
    mileage: 2000,
    basePrice: 32000,
    bodyType: 'SUV',
    fuelType: 'Petrol',
    drivetrain: 'AWD',
    seats: 5,
    color: 'Soul Red',
    stock: 4,
    description: 'Семейный кроссовер с продуманной эргономикой и высоким уровнем оснащения.',
    features: ['Полный привод', 'Адаптивная оптика', 'Электропривод багажника', 'CarPlay/Android Auto'],
    tags: ['family', 'comfort', 'awd', 'city']
  }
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

let userSessions = [
  {
    id: 1,
    userId: 1,
    sessionToken: 'tok_abc123',
    startTime: new Date('2026-03-25T10:00:00'),
    endTime: null,
    deviceInfo: { browser: 'Chrome', os: 'macOS' },
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0'
  }
];

let userClickEvents = [
  {
    id: 1,
    sessionId: 1,
    carId: 1,
    eventType: 'view',
    timestamp: new Date('2026-03-25T10:05:00'),
    pageUrl: '/catalog/car.html?id=1',
    timeSpentSeconds: 48
  },
  {
    id: 2,
    sessionId: 1,
    carId: 8,
    eventType: 'click',
    timestamp: new Date('2026-03-25T10:08:00'),
    pageUrl: '/catalog/car.html?id=1',
    timeSpentSeconds: 0
  }
];

let aiRecommendations = [
  {
    id: 1,
    sessionId: 1,
    baseCarId: 1,
    recommendedCarId: 8,
    score: 0.87,
    method: 'hybrid_similarity',
    clicked: true,
    position: 1,
    reasons: ['Похожая семейная конфигурация', 'Комфортный автомобиль для города'],
    createdAt: new Date('2026-03-25T10:00:30')
  },
  {
    id: 2,
    sessionId: 1,
    baseCarId: 1,
    recommendedCarId: 2,
    score: 0.74,
    method: 'hybrid_similarity',
    clicked: false,
    position: 2,
    reasons: ['Похожий бюджет', 'Седан для городской эксплуатации'],
    createdAt: new Date('2026-03-25T10:00:30')
  }
];

let serviceBookingPredictions = [
  {
    id: 1,
    bookingId: 1,
    predictedUtilization: 68,
    forecastedDate: '2026-04-09',
    dayOfWeek: 'Thursday',
    estimatedWaitMinutes: 25,
    peakHours: ['10:00-12:00', '16:00-18:00'],
    reminderSent: false,
    reminderType: null,
    recommendedTimeSlot: '09:00-10:00',
    statusLabel: 'Средняя загрузка'
  }
];

let reviews = [
  {
    id: 1,
    userId: 1,
    carId: 1,
    bookingId: null,
    rating: 5,
    title: 'Очень комфортный седан',
    text: 'Машина тихая, экономичная и отлично подходит для города и трассы.',
    sentiment: 'positive',
    sentimentScore: 0.88,
    keyTopics: { comfort: 0.9, economy: 0.7, technology: 0.5 },
    isVerifiedPurchase: true,
    helpfulCount: 5,
    createdAt: new Date('2026-03-24T14:00:00')
  },
  {
    id: 2,
    userId: 2,
    carId: 3,
    bookingId: null,
    rating: 4,
    title: 'Премиум и динамика',
    text: 'Очень приятный салон и отличная динамика, но содержание выходит дорогим.',
    sentiment: 'neutral',
    sentimentScore: 0.18,
    keyTopics: { comfort: 0.8, dynamics: 0.8, price: -0.6 },
    isVerifiedPurchase: true,
    helpfulCount: 2,
    createdAt: new Date('2026-03-23T09:30:00')
  },
  {
    id: 3,
    userId: 3,
    carId: 8,
    bookingId: null,
    rating: 5,
    title: 'Удобный семейный кроссовер',
    text: 'Просторный салон, мягкая подвеска и удобная посадка для всей семьи.',
    sentiment: 'positive',
    sentimentScore: 0.84,
    keyTopics: { comfort: 0.85, family: 0.9, practicality: 0.75 },
    isVerifiedPurchase: true,
    helpfulCount: 4,
    createdAt: new Date('2026-03-28T18:20:00')
  }
];

let inventoryForecasts = [
  {
    id: 1,
    carId: 1,
    forecastMonth: '2026-04',
    predictedDemand: 5,
    currentStock: 3,
    recommendedOrderQuantity: 3,
    safetyStock: 2,
    confidenceLevel: 86,
    forecastMethod: 'seasonal_average'
  },
  {
    id: 2,
    carId: 3,
    forecastMonth: '2026-04',
    predictedDemand: 4,
    currentStock: 1,
    recommendedOrderQuantity: 3,
    safetyStock: 1,
    confidenceLevel: 79,
    forecastMethod: 'hybrid_forecast'
  },
  {
    id: 3,
    carId: 8,
    forecastMonth: '2026-04',
    predictedDemand: 6,
    currentStock: 4,
    recommendedOrderQuantity: 4,
    safetyStock: 2,
    confidenceLevel: 88,
    forecastMethod: 'hybrid_forecast'
  }
];

let pricingRules = [
  {
    id: 1,
    carId: 1,
    basePrice: 25000,
    dynamicPrice: 23750,
    discountPercent: 5,
    discountReason: 'high_interest_offer',
    elasticityFactor: 0.72,
    active: true,
    validFrom: new Date('2026-04-01T00:00:00'),
    validTo: new Date('2026-04-30T23:59:59'),
    appliedCount: 5
  },
  {
    id: 2,
    carId: 3,
    basePrice: 55000,
    dynamicPrice: 53600,
    discountPercent: 2.55,
    discountReason: 'premium_trade_in_offer',
    elasticityFactor: 0.48,
    active: true,
    validFrom: new Date('2026-04-01T00:00:00'),
    validTo: new Date('2026-04-20T23:59:59'),
    appliedCount: 2
  },
  {
    id: 3,
    carId: 8,
    basePrice: 32000,
    dynamicPrice: 30720,
    discountPercent: 4,
    discountReason: 'family_package',
    elasticityFactor: 0.66,
    active: true,
    validFrom: new Date('2026-04-05T00:00:00'),
    validTo: new Date('2026-04-30T23:59:59'),
    appliedCount: 4
  }
];

let chatLogs = [
  {
    id: 1,
    sessionId: 1,
    userId: 1,
    message: 'Ищу семейный автомобиль до 35000',
    messageType: 'user',
    intent: 'product_info',
    confidence: 0.91,
    sentiment: 'neutral',
    response: 'Для семьи и бюджета до 35000 могу рекомендовать Toyota Camry и Mazda CX-5.',
    actionTaken: 'sent_recommendations',
    actionDetails: { recommendations: [1, 8] },
    timestamp: new Date('2026-03-25T10:02:00')
  }
];

let modelMetrics = [
  {
    id: 1,
    modelName: 'recommender',
    metricName: 'precision',
    metricValue: 0.81,
    modelVersion: 2,
    testSetSize: 720,
    evaluatedAt: new Date('2026-03-29T12:00:00'),
    notes: 'Hybrid similarity recommender'
  },
  {
    id: 2,
    modelName: 'sentiment_analyzer',
    metricName: 'accuracy',
    metricValue: 0.84,
    modelVersion: 2,
    testSetSize: 320,
    evaluatedAt: new Date('2026-03-29T12:05:00'),
    notes: 'Keyword assisted sentiment analysis'
  }
];

let priceHistory = [
  { id: 1, carId: 1, price: 25000, changeReason: 'base_price', createdAt: new Date('2026-03-01T00:00:00') },
  { id: 2, carId: 1, price: 23750, changeReason: 'high_interest_offer', createdAt: new Date('2026-04-01T00:00:00') },
  { id: 3, carId: 8, price: 30720, changeReason: 'family_package', createdAt: new Date('2026-04-05T00:00:00') }
];

function safeNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function average(numbers) {
  if (!numbers.length) return 0;
  return numbers.reduce((sum, item) => sum + item, 0) / numbers.length;
}

function nowIsoDate() {
  return new Date().toISOString().split('T')[0];
}

function getCar(carId) {
  return cars.find(car => car.id === Number(carId));
}

function getService(serviceId) {
  return services.find(service => service.id === Number(serviceId));
}

function getActivePricingRule(carId) {
  const now = Date.now();
  return pricingRules.find(rule => (
    rule.carId === Number(carId)
    && rule.active
    && new Date(rule.validFrom).getTime() <= now
    && new Date(rule.validTo).getTime() >= now
  )) || null;
}

function getInventoryForecast(carId) {
  return inventoryForecasts.find(item => item.carId === Number(carId)) || null;
}

function getReviewsForCar(carId) {
  return reviews.filter(review => review.carId === Number(carId));
}

function getReviewStats(carId) {
  const carReviews = getReviewsForCar(carId);

  if (!carReviews.length) {
    return {
      totalReviews: 0,
      averageRating: 0,
      averageSentimentScore: 0,
      sentimentDistribution: {
        positive: 0,
        neutral: 0,
        negative: 0
      }
    };
  }

  const sentimentDistribution = {
    positive: 0,
    neutral: 0,
    negative: 0
  };

  carReviews.forEach(review => {
    if (sentimentDistribution[review.sentiment] !== undefined) {
      sentimentDistribution[review.sentiment] += 1;
    }
  });

  return {
    totalReviews: carReviews.length,
    averageRating: average(carReviews.map(review => review.rating)),
    averageSentimentScore: average(carReviews.map(review => review.sentimentScore || 0)),
    sentimentDistribution
  };
}

function getDemandLabel(carId) {
  const car = getCar(carId);
  const forecast = getInventoryForecast(carId);

  if (!car || !forecast) {
    return 'Стабильный спрос';
  }

  if (forecast.predictedDemand >= car.stock + 2) {
    return 'Высокий спрос';
  }

  if (forecast.predictedDemand > car.stock) {
    return 'Спрос растет';
  }

  return 'Стабильный спрос';
}

function getStockLabel(stock) {
  if (stock <= 1) return 'Осталось 1 авто';
  if (stock <= 3) return 'Ограниченный остаток';
  return 'Доступно в наличии';
}

function getDiscountReasonText(reason) {
  const dictionary = {
    high_interest_offer: 'Акция для популярных моделей',
    premium_trade_in_offer: 'Предложение по trade-in для премиум-класса',
    family_package: 'Семейный пакет с дополнительной выгодой',
    none: 'Стандартная цена'
  };

  return dictionary[reason] || 'Специальное предложение';
}

function decorateCar(car) {
  const pricingRule = getActivePricingRule(car.id);
  const reviewStats = getReviewStats(car.id);
  const forecast = getInventoryForecast(car.id);
  const currentPrice = pricingRule ? pricingRule.dynamicPrice : car.basePrice;
  const topSentiment = reviewStats.averageSentimentScore >= 0.35
    ? 'positive'
    : reviewStats.averageSentimentScore <= -0.2
      ? 'negative'
      : 'neutral';

  return {
    ...car,
    body_type: car.bodyType,
    price: currentPrice,
    basePrice: car.basePrice,
    originalPrice: car.basePrice,
    discountPercent: pricingRule ? pricingRule.discountPercent : 0,
    dynamicPricing: pricingRule ? {
      active: true,
      currentPrice,
      priceDelta: car.basePrice - currentPrice,
      reason: pricingRule.discountReason,
      reasonText: getDiscountReasonText(pricingRule.discountReason),
      validTo: pricingRule.validTo
    } : {
      active: false,
      currentPrice,
      priceDelta: 0,
      reason: 'none',
      reasonText: 'Стандартная цена',
      validTo: null
    },
    aiSummary: {
      demandLabel: getDemandLabel(car.id),
      stockLabel: getStockLabel(car.stock),
      averageRating: Number(reviewStats.averageRating.toFixed(2)),
      reviewCount: reviewStats.totalReviews,
      sentimentScore: Number(reviewStats.averageSentimentScore.toFixed(2)),
      dominantSentiment: topSentiment,
      predictedDemand: forecast ? forecast.predictedDemand : null,
      confidenceLevel: forecast ? forecast.confidenceLevel : null
    }
  };
}

function normalizeText(value = '') {
  return String(value).toLowerCase().trim();
}

function numberFromText(text) {
  const matched = String(text).replace(/\s+/g, '').match(/(\d{4,6})/);
  return matched ? Number(matched[1]) : null;
}

function analyzeReviewText(text, rating = 0) {
  const normalized = normalizeText(text);
  const positiveWords = ['отлич', 'комфорт', 'тих', 'надеж', 'удоб', 'рекоменд', 'мягк', 'быстр', 'качеств', 'простор'];
  const negativeWords = ['дорог', 'проблем', 'плох', 'шум', 'жестк', 'неудоб', 'долго', 'расход', 'узк', 'слаб'];

  let score = (rating - 3) * 0.18;

  positiveWords.forEach(word => {
    if (normalized.includes(word)) score += 0.13;
  });

  negativeWords.forEach(word => {
    if (normalized.includes(word)) score -= 0.16;
  });

  score = Math.max(-1, Math.min(1, Number(score.toFixed(2))));

  let sentiment = 'neutral';
  if (score >= 0.25) sentiment = 'positive';
  if (score <= -0.2) sentiment = 'negative';

  const topics = {
    price: normalized.includes('цен') || normalized.includes('дорог') ? Number(Math.min(1, Math.abs(score) + 0.2).toFixed(2)) * (normalized.includes('дорог') ? -1 : 1) : 0,
    comfort: normalized.includes('комфорт') || normalized.includes('тих') || normalized.includes('мягк') ? 0.8 : 0,
    dynamics: normalized.includes('динам') || normalized.includes('быстр') || normalized.includes('мощ') ? 0.75 : 0,
    technology: normalized.includes('технолог') || normalized.includes('мультимедиа') || normalized.includes('экран') ? 0.65 : 0
  };

  return {
    sentiment,
    sentimentScore: score,
    keyTopics: topics
  };
}

function buildSessionProfile(sessionId) {
  const events = userClickEvents.filter(event => event.sessionId === Number(sessionId));
  const profile = {
    preferredBrands: {},
    preferredBodyTypes: {},
    averageBudget: null
  };

  const viewedCars = events
    .map(event => getCar(event.carId))
    .filter(Boolean);

  viewedCars.forEach(car => {
    profile.preferredBrands[car.brand] = (profile.preferredBrands[car.brand] || 0) + 1;
    profile.preferredBodyTypes[car.bodyType] = (profile.preferredBodyTypes[car.bodyType] || 0) + 1;
  });

  if (viewedCars.length) {
    profile.averageBudget = average(viewedCars.map(car => car.basePrice));
  }

  return profile;
}

function scoreRecommendation(baseCar, candidate, profile) {
  let score = 0.2;
  const reasons = [];

  if (baseCar.bodyType === candidate.bodyType) {
    score += 0.25;
    reasons.push('Совпадает тип кузова');
  }

  if (baseCar.brand === candidate.brand) {
    score += 0.12;
    reasons.push('Та же марка');
  }

  if (baseCar.transmission === candidate.transmission) {
    score += 0.08;
  }

  if (baseCar.drivetrain === candidate.drivetrain) {
    score += 0.08;
    reasons.push('Похожая конфигурация привода');
  }

  const priceGap = Math.abs(baseCar.basePrice - candidate.basePrice);
  if (priceGap <= 7000) {
    score += 0.18;
    reasons.push('Близкий бюджет');
  } else if (priceGap <= 15000) {
    score += 0.08;
  }

  const sharedTags = candidate.tags.filter(tag => baseCar.tags.includes(tag));
  if (sharedTags.length) {
    score += Math.min(0.18, sharedTags.length * 0.05);
    reasons.push(`Общие сценарии: ${sharedTags.slice(0, 2).join(', ')}`);
  }

  if (profile.averageBudget) {
    const profileGap = Math.abs(profile.averageBudget - candidate.basePrice);
    if (profileGap <= 8000) {
      score += 0.12;
      reasons.push('Совпадает с вашим бюджетным профилем');
    }
  }

  if ((profile.preferredBrands[candidate.brand] || 0) > 0) {
    score += 0.08;
    reasons.push('Марка уже интересовала пользователя');
  }

  if ((profile.preferredBodyTypes[candidate.bodyType] || 0) > 0) {
    score += 0.08;
  }

  const reviewStats = getReviewStats(candidate.id);
  if (reviewStats.averageRating >= 4.5) {
    score += 0.07;
    reasons.push('Высокие оценки покупателей');
  }

  const pricingRule = getActivePricingRule(candidate.id);
  if (pricingRule && pricingRule.discountPercent >= 4) {
    score += 0.05;
    reasons.push('Есть актуальная скидка');
  }

  return {
    score: Number(Math.min(0.99, score).toFixed(2)),
    reasons: reasons.slice(0, 3)
  };
}

function upsertRecommendation({ sessionId, baseCarId, recommendedCarId, score, reasons, position, method }) {
  let recommendation = aiRecommendations.find(item => (
    item.sessionId === (sessionId || null)
    && item.baseCarId === baseCarId
    && item.recommendedCarId === recommendedCarId
  ));

  if (!recommendation) {
    recommendation = {
      id: aiRecommendations.length + 1,
      sessionId: sessionId || null,
      baseCarId,
      recommendedCarId,
      score,
      method,
      clicked: false,
      position,
      reasons,
      createdAt: new Date()
    };

    aiRecommendations.push(recommendation);
  } else {
    recommendation.score = score;
    recommendation.position = position;
    recommendation.method = method;
    recommendation.reasons = reasons;
  }

  return recommendation;
}

function buildLiveRecommendations(baseCarId, sessionId, limit = 3) {
  const baseCar = getCar(baseCarId);
  if (!baseCar) {
    return [];
  }

  const profile = buildSessionProfile(sessionId);

  return cars
    .filter(car => car.id !== baseCar.id)
    .map(candidate => {
      const result = scoreRecommendation(baseCar, candidate, profile);
      const stored = upsertRecommendation({
        sessionId,
        baseCarId: baseCar.id,
        recommendedCarId: candidate.id,
        score: result.score,
        reasons: result.reasons.length ? result.reasons : ['Подобрано по характеристикам и истории просмотров'],
        position: 0,
        method: 'hybrid_similarity'
      });

      return {
        id: stored.id,
        score: result.score,
        reasons: stored.reasons,
        car: decorateCar(candidate)
      };
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, Number(limit))
    .map((item, index) => ({
      ...item,
      position: index + 1
    }));
}

function estimateServiceLoad({ date, serviceType, bookingId = null }) {
  const targetDate = date ? new Date(date) : new Date();
  const isoDate = targetDate.toISOString().split('T')[0];
  const hour = targetDate.getHours();
  const day = targetDate.getDay();
  const existingBookings = bookings.filter(booking => String(booking.date).startsWith(isoDate)).length;

  let predictedUtilization = 42;
  predictedUtilization += existingBookings * 8;
  predictedUtilization += day >= 1 && day <= 5 ? 10 : -5;
  predictedUtilization += hour >= 10 && hour <= 12 ? 18 : 0;
  predictedUtilization += hour >= 15 && hour <= 18 ? 14 : 0;
  predictedUtilization += normalizeText(serviceType).includes('диагност') ? 6 : 0;
  predictedUtilization += normalizeText(serviceType).includes('мойк') ? -10 : 0;

  predictedUtilization = Math.max(20, Math.min(96, predictedUtilization));

  const estimatedWaitMinutes = Math.max(5, Math.round((predictedUtilization - 20) * 0.7));
  const recommendedTimeSlot = predictedUtilization >= 80
    ? '09:00-10:00'
    : predictedUtilization >= 60
      ? '13:00-14:00'
      : '11:00-12:00';
  const statusLabel = predictedUtilization >= 80
    ? 'Высокая загрузка'
    : predictedUtilization >= 60
      ? 'Средняя загрузка'
      : 'Низкая загрузка';

  return {
    id: serviceBookingPredictions.length + 1,
    bookingId,
    predictedUtilization,
    forecastedDate: isoDate,
    dayOfWeek: targetDate.toLocaleDateString('en-US', { weekday: 'long' }),
    estimatedWaitMinutes,
    peakHours: ['10:00-12:00', '16:00-18:00'],
    reminderSent: false,
    reminderType: null,
    recommendedTimeSlot,
    statusLabel
  };
}

function buildCarInsights(carId) {
  const car = getCar(carId);
  if (!car) return null;

  const decorated = decorateCar(car);
  const reviewStats = getReviewStats(carId);
  const forecast = getInventoryForecast(carId);
  const pricingRule = getActivePricingRule(carId);

  return {
    car: decorated,
    reviewStats: {
      ...reviewStats,
      averageRating: Number(reviewStats.averageRating.toFixed(2)),
      averageSentimentScore: Number(reviewStats.averageSentimentScore.toFixed(2))
    },
    pricing: decorated.dynamicPricing,
    inventory: forecast ? {
      ...forecast,
      demandLabel: getDemandLabel(carId),
      stockLabel: getStockLabel(car.stock)
    } : null,
    highlights: [
      decorated.aiSummary.demandLabel,
      pricingRule ? `${pricingRule.discountPercent}% скидка до ${new Date(pricingRule.validTo).toLocaleDateString('ru-RU')}` : 'Без активной скидки',
      reviewStats.totalReviews ? `Рейтинг ${reviewStats.averageRating.toFixed(1)} из 5` : 'Новый автомобиль без отзывов'
    ]
  };
}

function buildChatResponse({ message, sessionId, currentCarId }) {
  const normalized = normalizeText(message);
  const budget = numberFromText(normalized);
  const currentCar = currentCarId ? getCar(currentCarId) : null;
  let intent = 'product_info';
  let actionTaken = 'text_reply';
  let suggestions = [];
  let filteredCars = cars.map(decorateCar);
  let response = 'Могу помочь с подбором автомобиля, подсказать по скидкам, сервису и наличию.';

  if (normalized.includes('сервис') || normalized.includes('запис')) {
    intent = 'booking';
    actionTaken = 'redirect_to_booking';
    response = 'Лучшее время для сервиса обычно утром. Я уже подготовил рекомендацию по загрузке и могу отправить вас на форму записи.';
    suggestions = [
      { label: 'Открыть сервис', href: '/service/book.html' },
      { label: 'Посмотреть свободный слот', action: 'show_service_prediction' }
    ];
    filteredCars = [];
  } else if (normalized.includes('скид') || normalized.includes('цена') || normalized.includes('дешев')) {
    intent = 'pricing';
    actionTaken = 'sent_pricing_info';
    const discountedCars = cars.map(decorateCar).filter(car => car.dynamicPricing.active);
    filteredCars = discountedCars.slice(0, 3);
    response = discountedCars.length
      ? `Сейчас активны специальные предложения. Самая заметная выгода у ${discountedCars[0].model}.`
      : 'Сейчас активных скидок немного, но я могу подобрать лучший вариант по бюджету.';
  } else if (normalized.includes('сравн') && currentCar) {
    intent = 'comparison';
    actionTaken = 'sent_recommendations';
    filteredCars = buildLiveRecommendations(currentCar.id, sessionId, 2).map(item => item.car);
    response = `Для сравнения с ${currentCar.model} я бы начал с ${filteredCars.map(car => car.model).join(' и ')}.`;
  } else {
    if (budget) {
      filteredCars = filteredCars.filter(car => car.price <= budget);
    }

    if (normalized.includes('седан')) {
      filteredCars = filteredCars.filter(car => car.bodyType === 'Sedan');
    }
    if (normalized.includes('suv') || normalized.includes('кроссовер') || normalized.includes('внедорож')) {
      filteredCars = filteredCars.filter(car => car.bodyType === 'SUV');
    }
    if (normalized.includes('хэтч')) {
      filteredCars = filteredCars.filter(car => car.bodyType === 'Hatchback');
    }
    if (normalized.includes('купе')) {
      filteredCars = filteredCars.filter(car => car.bodyType === 'Coupe');
    }

    filteredCars = filteredCars.slice(0, 3);

    if (filteredCars.length) {
      response = `Под задачу "${message}" лучше всего подходят ${filteredCars.map(car => car.model).join(', ')}.`;
      actionTaken = 'sent_recommendations';
    } else {
      filteredCars = cars.map(decorateCar).slice(0, 3);
      response = 'Точного совпадения не нашлось, поэтому показываю самые универсальные варианты из каталога.';
    }
  }

  const log = {
    id: chatLogs.length + 1,
    sessionId: sessionId || null,
    userId: null,
    message,
    messageType: 'user',
    intent,
    confidence: 0.83,
    sentiment: 'neutral',
    response,
    actionTaken,
    actionDetails: {
      currentCarId: currentCarId || null,
      recommendedCars: filteredCars.map(car => car.id),
      suggestions
    },
    timestamp: new Date()
  };

  chatLogs.push(log);

  return {
    success: true,
    intent,
    response,
    actionTaken,
    suggestions,
    recommendations: filteredCars,
    log
  };
}

app.get('/api/cars', (req, res) => {
  const { bodyType, brand, q, maxPrice, limit } = req.query;
  let results = cars.map(decorateCar);

  if (bodyType) {
    results = results.filter(car => normalizeText(car.bodyType) === normalizeText(bodyType));
  }

  if (brand) {
    results = results.filter(car => normalizeText(car.brand) === normalizeText(brand));
  }

  if (q) {
    const query = normalizeText(q);
    results = results.filter(car => (
      normalizeText(car.model).includes(query)
      || normalizeText(car.brand).includes(query)
      || car.tags.some(tag => normalizeText(tag).includes(query))
    ));
  }

  if (maxPrice) {
    const parsedMaxPrice = safeNumber(maxPrice);
    if (parsedMaxPrice !== null) {
      results = results.filter(car => car.price <= parsedMaxPrice);
    }
  }

  if (limit) {
    results = results.slice(0, Number(limit));
  }

  res.json(results);
});

app.get('/api/cars/:id', (req, res) => {
  const car = getCar(req.params.id);
  if (!car) {
    return res.status(404).json({ error: 'Автомобиль не найден' });
  }

  res.json(buildCarInsights(car.id));
});

app.get('/api/services', (req, res) => {
  res.json(services);
});

app.get('/api/services/:id', (req, res) => {
  const service = getService(req.params.id);
  if (!service) {
    return res.status(404).json({ error: 'Услуга не найдена' });
  }

  res.json(service);
});

app.post('/api/bookings', (req, res) => {
  const { name, phone, email, carModel, licensePlate, serviceType, date, description } = req.body;

  if (!name || !phone || !email || !serviceType || !date) {
    return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
  }

  const booking = {
    id: bookings.length + 1,
    name,
    phone,
    email,
    carModel: carModel || '',
    licensePlate: licensePlate || '',
    serviceType,
    date,
    description: description || '',
    status: 'pending',
    createdAt: new Date()
  };

  bookings.push(booking);

  const prediction = estimateServiceLoad({ date, serviceType, bookingId: booking.id });
  serviceBookingPredictions.push(prediction);

  res.status(201).json({
    success: true,
    booking,
    prediction
  });
});

app.get('/api/bookings', (req, res) => {
  res.json(bookings);
});

app.post('/api/orders', (req, res) => {
  const {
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
    sessionId
  } = req.body;

  if (!firstName || !lastName || !email || !phone || !city || !street || !postalCode || !deliveryMethod || !paymentMethod || !carId) {
    return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
  }

  const car = getCar(carId);
  if (!car) {
    return res.status(404).json({ error: 'Автомобиль не найден' });
  }

  const decoratedCar = decorateCar(car);
  const order = {
    id: orders.length + 1,
    firstName,
    lastName,
    email,
    phone,
    passportId: passportId || '',
    city,
    street,
    apartment: apartment || '',
    postalCode,
    deliveryMethod,
    paymentMethod,
    carId: decoratedCar.id,
    total: decoratedCar.price,
    status: 'pending',
    createdAt: new Date()
  };

  orders.push(order);

  const pricingRule = getActivePricingRule(carId);
  if (pricingRule) {
    pricingRule.appliedCount += 1;
  }

  if (sessionId) {
    userClickEvents.push({
      id: userClickEvents.length + 1,
      sessionId: Number(sessionId),
      carId: decoratedCar.id,
      eventType: 'purchase',
      timestamp: new Date(),
      pageUrl: '/order/checkout.html',
      timeSpentSeconds: 0
    });
  }

  res.status(201).json({
    success: true,
    order,
    orderedCar: decoratedCar
  });
});

app.get('/api/orders', (req, res) => {
  res.json(orders);
});

app.post('/api/ai/sessions', (req, res) => {
  const { userId = null, deviceInfo = {} } = req.body;
  const session = {
    id: userSessions.length + 1,
    userId,
    sessionToken: `tok_${Math.random().toString(36).slice(2, 11)}`,
    startTime: new Date(),
    endTime: null,
    deviceInfo,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'] || ''
  };

  userSessions.push(session);
  res.status(201).json({ success: true, session });
});

app.get('/api/ai/sessions/:sessionId', (req, res) => {
  const session = userSessions.find(item => item.id === Number(req.params.sessionId));
  if (!session) {
    return res.status(404).json({ error: 'Сессия не найдена' });
  }

  res.json(session);
});

app.post('/api/ai/events/click', (req, res) => {
  const { sessionId, carId, eventType, pageUrl = '', timeSpentSeconds = 0 } = req.body;

  if (!sessionId || !carId || !eventType) {
    return res.status(400).json({ error: 'sessionId, carId и eventType обязательны' });
  }

  const event = {
    id: userClickEvents.length + 1,
    sessionId: Number(sessionId),
    carId: Number(carId),
    eventType,
    timestamp: new Date(),
    pageUrl,
    timeSpentSeconds: Number(timeSpentSeconds) || 0
  };

  userClickEvents.push(event);
  res.status(201).json({ success: true, event });
});

app.get('/api/ai/events/session/:sessionId', (req, res) => {
  res.json(userClickEvents.filter(event => event.sessionId === Number(req.params.sessionId)));
});

app.get('/api/ai/recommendations/live', (req, res) => {
  const { carId, sessionId, limit = 3 } = req.query;

  if (!carId) {
    return res.status(400).json({ error: 'carId обязателен' });
  }

  const recommendations = buildLiveRecommendations(Number(carId), Number(sessionId) || null, Number(limit));

  recommendations.forEach((item, index) => {
    const rec = aiRecommendations.find(entry => entry.id === item.id);
    if (rec) {
      rec.position = index + 1;
    }
  });

  res.json({
    success: true,
    baseCarId: Number(carId),
    sessionId: Number(sessionId) || null,
    recommendations
  });
});

app.get('/api/ai/recommendations', (req, res) => {
  const { baseCarId, sessionId, limit = 20 } = req.query;
  let results = aiRecommendations;

  if (baseCarId) {
    results = results.filter(item => item.baseCarId === Number(baseCarId));
  }

  if (sessionId) {
    results = results.filter(item => item.sessionId === Number(sessionId));
  }

  res.json(results.slice(0, Number(limit)).map(item => ({
    ...item,
    baseCar: decorateCar(getCar(item.baseCarId)),
    recommendedCar: decorateCar(getCar(item.recommendedCarId))
  })));
});

app.post('/api/ai/recommendations', (req, res) => {
  const { sessionId = null, baseCarId, recommendedCarId, score = 0, method = 'manual', position = 0, reasons = [] } = req.body;

  if (!baseCarId || !recommendedCarId) {
    return res.status(400).json({ error: 'baseCarId и recommendedCarId обязательны' });
  }

  const recommendation = upsertRecommendation({
    sessionId,
    baseCarId: Number(baseCarId),
    recommendedCarId: Number(recommendedCarId),
    score: Number(score),
    reasons,
    position: Number(position),
    method
  });

  res.status(201).json({ success: true, recommendation });
});

app.post('/api/ai/recommendations/:id/click', (req, res) => {
  const recommendation = aiRecommendations.find(item => item.id === Number(req.params.id));
  if (!recommendation) {
    return res.status(404).json({ error: 'Рекомендация не найдена' });
  }

  recommendation.clicked = true;

  if (recommendation.sessionId) {
    userClickEvents.push({
      id: userClickEvents.length + 1,
      sessionId: recommendation.sessionId,
      carId: recommendation.recommendedCarId,
      eventType: 'click',
      timestamp: new Date(),
      pageUrl: '/catalog/car.html',
      timeSpentSeconds: 0
    });
  }

  res.json({ success: true, recommendation });
});

app.get('/api/ai/recommendations/stats/ctr', (req, res) => {
  const totalRecommendations = aiRecommendations.length;
  const clicks = aiRecommendations.filter(item => item.clicked).length;
  const ctrPercent = totalRecommendations ? Number(((clicks / totalRecommendations) * 100).toFixed(2)) : 0;

  res.json({
    overall: {
      totalRecommendations,
      clicks,
      ctrPercent
    }
  });
});

app.get('/api/ai/service-predictions', (req, res) => {
  const { forecastedDate } = req.query;
  let results = serviceBookingPredictions;

  if (forecastedDate) {
    results = results.filter(item => item.forecastedDate === forecastedDate);
  }

  res.json(results);
});

app.get('/api/ai/service-predictions/recommendation', (req, res) => {
  const { date, serviceType = '' } = req.query;
  const prediction = estimateServiceLoad({ date, serviceType });
  res.json(prediction);
});

app.post('/api/ai/service-predictions', (req, res) => {
  const { bookingId, predictedUtilization, forecastedDate, dayOfWeek, estimatedWaitMinutes, recommendedTimeSlot, statusLabel } = req.body;

  if (!bookingId) {
    return res.status(400).json({ error: 'bookingId обязателен' });
  }

  const prediction = {
    id: serviceBookingPredictions.length + 1,
    bookingId: Number(bookingId),
    predictedUtilization: Number(predictedUtilization) || 0,
    forecastedDate: forecastedDate || nowIsoDate(),
    dayOfWeek: dayOfWeek || 'Unknown',
    estimatedWaitMinutes: Number(estimatedWaitMinutes) || 0,
    peakHours: ['10:00-12:00', '16:00-18:00'],
    reminderSent: false,
    reminderType: null,
    recommendedTimeSlot: recommendedTimeSlot || null,
    statusLabel: statusLabel || 'Средняя загрузка'
  };

  serviceBookingPredictions.push(prediction);
  res.status(201).json({ success: true, prediction });
});

app.get('/api/ai/reviews', (req, res) => {
  const { carId, sentiment } = req.query;
  let results = reviews;

  if (carId) {
    results = results.filter(review => review.carId === Number(carId));
  }

  if (sentiment) {
    results = results.filter(review => review.sentiment === sentiment);
  }

  res.json(results.sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt)));
});

app.post('/api/ai/reviews', (req, res) => {
  const { userId = null, carId, rating, title = '', text } = req.body;

  if (!carId || !rating || !text) {
    return res.status(400).json({ error: 'carId, rating и text обязательны' });
  }

  const analysis = analyzeReviewText(text, Number(rating));
  const review = {
    id: reviews.length + 1,
    userId,
    carId: Number(carId),
    bookingId: null,
    rating: Number(rating),
    title,
    text,
    sentiment: analysis.sentiment,
    sentimentScore: analysis.sentimentScore,
    keyTopics: analysis.keyTopics,
    isVerifiedPurchase: false,
    helpfulCount: 0,
    createdAt: new Date()
  };

  reviews.push(review);
  res.status(201).json({ success: true, review });
});

app.get('/api/ai/reviews/stats/sentiment', (req, res) => {
  const { carId } = req.query;
  const stats = carId ? getReviewStats(Number(carId)) : {
    totalReviews: reviews.length,
    averageRating: average(reviews.map(review => review.rating)),
    averageSentimentScore: average(reviews.map(review => review.sentimentScore || 0)),
    sentimentDistribution: reviews.reduce((accumulator, review) => {
      accumulator[review.sentiment] = (accumulator[review.sentiment] || 0) + 1;
      return accumulator;
    }, { positive: 0, neutral: 0, negative: 0 })
  };

  res.json({
    totalReviews: stats.totalReviews,
    averageRating: Number(stats.averageRating.toFixed(2)),
    averageSentimentScore: Number(stats.averageSentimentScore.toFixed(2)),
    sentimentDistribution: stats.sentimentDistribution
  });
});

app.get('/api/ai/inventory-forecast', (req, res) => {
  const { carId } = req.query;
  let results = inventoryForecasts;

  if (carId) {
    results = results.filter(item => item.carId === Number(carId));
  }

  res.json(results);
});

app.post('/api/ai/inventory-forecast', (req, res) => {
  const { carId, forecastMonth, predictedDemand = 0, currentStock = 0, recommendedOrderQuantity = 0, confidenceLevel = 70 } = req.body;

  if (!carId || !forecastMonth) {
    return res.status(400).json({ error: 'carId и forecastMonth обязательны' });
  }

  const forecast = {
    id: inventoryForecasts.length + 1,
    carId: Number(carId),
    forecastMonth,
    predictedDemand: Number(predictedDemand),
    currentStock: Number(currentStock),
    recommendedOrderQuantity: Number(recommendedOrderQuantity),
    safetyStock: Math.max(1, Math.ceil(Number(recommendedOrderQuantity) * 0.35)),
    confidenceLevel: Number(confidenceLevel),
    forecastMethod: 'manual_override'
  };

  inventoryForecasts.push(forecast);
  res.status(201).json({ success: true, forecast });
});

app.get('/api/ai/pricing-rules', (req, res) => {
  const { carId, active } = req.query;
  let results = pricingRules;

  if (carId) {
    results = results.filter(rule => rule.carId === Number(carId));
  }

  if (active !== undefined) {
    results = results.filter(rule => rule.active === (active === 'true'));
  }

  res.json(results);
});

app.post('/api/ai/pricing-rules', (req, res) => {
  const { carId, basePrice, dynamicPrice, discountPercent = 0, discountReason = 'none' } = req.body;

  if (!carId || !basePrice) {
    return res.status(400).json({ error: 'carId и basePrice обязательны' });
  }

  const rule = {
    id: pricingRules.length + 1,
    carId: Number(carId),
    basePrice: Number(basePrice),
    dynamicPrice: dynamicPrice ? Number(dynamicPrice) : Number(basePrice),
    discountPercent: Number(discountPercent),
    discountReason,
    elasticityFactor: 0.7,
    active: true,
    validFrom: new Date(),
    validTo: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    appliedCount: 0
  };

  pricingRules.push(rule);
  priceHistory.push({
    id: priceHistory.length + 1,
    carId: Number(carId),
    price: rule.dynamicPrice,
    changeReason: discountReason,
    createdAt: new Date()
  });

  res.status(201).json({ success: true, rule });
});

app.get('/api/ai/chat-logs', (req, res) => {
  const { sessionId, intent } = req.query;
  let results = chatLogs;

  if (sessionId) {
    results = results.filter(log => log.sessionId === Number(sessionId));
  }

  if (intent) {
    results = results.filter(log => log.intent === intent);
  }

  res.json(results.sort((left, right) => new Date(right.timestamp) - new Date(left.timestamp)));
});

app.post('/api/ai/chat-logs', (req, res) => {
  const { sessionId = null, userId = null, message, messageType = 'user', intent = 'unknown', sentiment = 'neutral', response = '', actionTaken = null, actionDetails = {} } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'message обязателен' });
  }

  const log = {
    id: chatLogs.length + 1,
    sessionId,
    userId,
    message,
    messageType,
    intent,
    confidence: 0.8,
    sentiment,
    response,
    actionTaken,
    actionDetails,
    timestamp: new Date()
  };

  chatLogs.push(log);
  res.status(201).json({ success: true, log });
});

app.post('/api/ai/chat/respond', (req, res) => {
  const { message, sessionId = null, currentCarId = null } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'message обязателен' });
  }

  res.json(buildChatResponse({
    message,
    sessionId: sessionId ? Number(sessionId) : null,
    currentCarId: currentCarId ? Number(currentCarId) : null
  }));
});

app.get('/api/ai/model-metrics', (req, res) => {
  const { modelName } = req.query;
  let results = modelMetrics;

  if (modelName) {
    results = results.filter(metric => metric.modelName === modelName);
  }

  res.json(results);
});

app.post('/api/ai/model-metrics', (req, res) => {
  const { modelName, metricName, metricValue, modelVersion = 1, testSetSize = 0, notes = '' } = req.body;

  if (!modelName || !metricName || metricValue === undefined) {
    return res.status(400).json({ error: 'modelName, metricName и metricValue обязательны' });
  }

  const metric = {
    id: modelMetrics.length + 1,
    modelName,
    metricName,
    metricValue: Number(metricValue),
    modelVersion: Number(modelVersion),
    testSetSize: Number(testSetSize),
    evaluatedAt: new Date(),
    notes
  };

  modelMetrics.push(metric);
  res.status(201).json({ success: true, metric });
});

app.get('/api/ai/cars/:carId/insights', (req, res) => {
  const insights = buildCarInsights(Number(req.params.carId));
  if (!insights) {
    return res.status(404).json({ error: 'Автомобиль не найден' });
  }

  res.json(insights);
});

app.get('/api/ai/dashboard/overview', (req, res) => {
  const clicks = aiRecommendations.filter(item => item.clicked).length;
  const ctrPercent = aiRecommendations.length ? Number(((clicks / aiRecommendations.length) * 100).toFixed(2)) : 0;
  const topRatedCars = cars
    .map(car => ({
      id: car.id,
      model: car.model,
      rating: Number(getReviewStats(car.id).averageRating.toFixed(2)),
      reviews: getReviewStats(car.id).totalReviews
    }))
    .filter(item => item.reviews > 0)
    .sort((left, right) => right.rating - left.rating)
    .slice(0, 3);

  const activeDeals = cars
    .map(decorateCar)
    .filter(car => car.dynamicPricing.active)
    .slice(0, 3)
    .map(car => ({
      id: car.id,
      model: car.model,
      price: car.price,
      basePrice: car.basePrice,
      discountPercent: car.discountPercent
    }));

  res.json({
    generatedAt: new Date(),
    userSessions: userSessions.length,
    clickEvents: userClickEvents.length,
    bookings: bookings.length,
    orders: orders.length,
    recommendations: {
      total: aiRecommendations.length,
      clicks,
      ctrPercent
    },
    reviews: {
      total: reviews.length,
      averageRating: Number(average(reviews.map(review => review.rating)).toFixed(2)),
      averageSentiment: Number(average(reviews.map(review => review.sentimentScore || 0)).toFixed(2))
    },
    activeServicePredictions: serviceBookingPredictions.length,
    inventoryForecasts: inventoryForecasts.length,
    activePricingRules: pricingRules.filter(rule => rule.active).length,
    chatMessages: chatLogs.length,
    modelsTracked: [...new Set(modelMetrics.map(metric => metric.modelName))].length,
    topRatedCars,
    activeDeals
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    version: '2.1.0',
    components: {
      catalog: 'OK',
      orders: 'OK',
      ai: 'OK'
    }
  });
});

app.listen(PORT, () => {
  console.log(`Auto Salon API with AI is running on http://localhost:${PORT}`);
  console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);
});
