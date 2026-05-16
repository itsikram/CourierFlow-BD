# CourierFlow BD

A complete multi-tenant SaaS platform for Bangladesh F-Commerce and Facebook sellers to manage courier operations, track deliveries, and monitor COD payments.

## Features

### Core Features
- **Multi-Tenant Architecture** - Each seller has isolated data and settings
- **Multi-Courier Integration** - Connect Pathao, RedX, Steadfast, and Paperfly
- **Real-time Tracking** - Track all parcels from one dashboard
- **COD Management** - Monitor pending and settled COD payments
- **SMS Notifications** - Automated customer notifications via Twilio or BulkSMSBD
- **Webhook System** - Real-time updates from courier providers
- **Order Management** - Create, edit, and manage customer orders
- **Analytics Dashboard** - Comprehensive reports and insights
- **Team Management** - Invite staff with role-based permissions
- **Billing & Subscriptions** - SaaS subscription management

### Technical Stack

**Backend:**
- NestJS with TypeScript
- PostgreSQL with Prisma ORM
- Redis for caching and BullMQ queues
- JWT authentication with refresh tokens
- Swagger API documentation
- Webhook processing with signature verification

**Frontend:**
- Next.js 14 with App Router
- React with TypeScript
- Tailwind CSS with Shadcn UI
- TanStack Query for data fetching
- Zustand for state management
- Framer Motion animations
- Recharts for data visualization

**Infrastructure:**
- Docker & Docker Compose
- Nginx reverse proxy ready
- Redis for queue management
- PostgreSQL database

## Getting Started

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- PostgreSQL 15+
- Redis 7+

### Quick Start with Docker

1. Clone the repository:
```bash
git clone https://github.com/yourusername/courierflow-bd.git
cd courierflow-bd
```

2. Copy environment variables:
```bash
cp .env.example .env
```

3. Start all services:
```bash
docker-compose up -d
```

4. Run database migrations:
```bash
cd apps/backend
npx prisma migrate dev
npx prisma db seed
```

5. Access the applications:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- API Docs: http://localhost:4000/api/docs

### Manual Setup

**Backend:**
```bash
cd apps/backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

**Frontend:**
```bash
cd apps/frontend
npm install
npm run dev
```

## Project Structure

```
courier-tracking/
├── apps/
│   ├── backend/          # NestJS API
│   │   ├── src/
│   │   │   ├── auth/     # Authentication module
│   │   │   ├── orders/   # Order management
│   │   │   ├── couriers/ # Courier integrations
│   │   │   ├── tracking/ # Tracking system
│   │   │   ├── cod/      # COD management
│   │   │   ├── sms/      # SMS notifications
│   │   │   ├── webhooks/ # Webhook processing
│   │   │   └── ...
│   │   └── prisma/       # Database schema
│   └── frontend/         # Next.js frontend
│       ├── app/          # App router pages
│       ├── components/   # React components
│       └── lib/          # Utilities and stores
├── shared/
│   └── types/            # Shared TypeScript types
├── docker-compose.yml    # Docker orchestration
└── README.md
```

## API Documentation

Once the backend is running, access the Swagger documentation at:
```
http://localhost:4000/api/docs
```

### Authentication

The API uses JWT Bearer tokens for authentication:

1. Register a new account:
```bash
POST /api/v1/auth/register
{
  "email": "seller@example.com",
  "password": "password123",
  "name": "John Doe",
  "shopName": "My Shop"
}
```

2. Login:
```bash
POST /api/v1/auth/login
{
  "email": "seller@example.com",
  "password": "password123"
}
```

3. Use the access token in subsequent requests:
```bash
Authorization: Bearer <access_token>
```

## Courier Integration

### Supported Couriers
- **Pathao** - API integration with webhook support
- **RedX** - API integration with webhook support
- **Steadfast** - API integration with webhook support
- **Paperfly** - API integration with webhook support

### Webhook Setup

Configure webhooks in your courier dashboard to point to:
```
https://your-domain.com/api/v1/webhooks/{provider}
```

Where `{provider}` is: `pathao`, `redx`, `steadfast`, or `paperfly`

## Deployment

### Production Deployment

1. Set up environment variables for production
2. Build Docker images:
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build
```

3. Deploy with Docker Compose:
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Environment Variables

Required environment variables:
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - JWT signing secret
- `JWT_REFRESH_SECRET` - Refresh token secret

Optional integrations:
- `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_PHONE_NUMBER` - SMS notifications
- `SENTRY_DSN` - Error tracking
- Courier API keys for integrations

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support, email support@courierflow.bd or join our Slack community.

---

Built with ❤️ for Bangladesh F-commerce sellers
