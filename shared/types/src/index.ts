// User Types
export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  tenantId: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  ADMIN = 'ADMIN',
  SELLER = 'SELLER',
  STAFF = 'STAFF',
}

// Tenant Types
export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: SubscriptionPlan;
  status: TenantStatus;
  settings: TenantSettings;
  createdAt: Date;
  updatedAt: Date;
}

export enum SubscriptionPlan {
  STARTER = 'STARTER',
  GROWTH = 'GROWTH',
  PRO = 'PRO',
}

export enum TenantStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CANCELLED = 'CANCELLED',
}

export interface TenantSettings {
  defaultCourier?: string;
  smsNotifications: boolean;
  autoBookCourier: boolean;
}

// Order Types
export interface Order {
  id: string;
  tenantId: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  productName: string;
  quantity: number;
  codAmount: number;
  courierId?: string;
  trackingId?: string;
  status: OrderStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  PACKED = 'PACKED',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  RETURNED = 'RETURNED',
  CANCELLED = 'CANCELLED',
}

// Courier Types
export enum CourierProvider {
  PATHAO = 'PATHAO',
  REDX = 'REDX',
  STEADFAST = 'STEADFAST',
  PAPERFLY = 'PAPERFLY',
}

export interface Courier {
  id: string;
  name: string;
  provider: CourierProvider;
  isActive: boolean;
  credentials: Record<string, string>;
  settings: CourierSettings;
  tenantId: string;
}

export interface CourierSettings {
  pickupLocation?: string;
  pickupPhone?: string;
  defaultNote?: string;
}

// Tracking Types
export enum TrackingStatus {
  PENDING = 'PENDING',
  PICKED = 'PICKED',
  IN_TRANSIT = 'IN_TRANSIT',
  HUB_RECEIVED = 'HUB_RECEIVED',
  OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
  PARTIAL_DELIVERED = 'PARTIAL_DELIVERED',
  RETURNED = 'RETURNED',
}

export interface TrackingEvent {
  id: string;
  orderId: string;
  status: TrackingStatus;
  description: string;
  location?: string;
  courierData?: Record<string, any>;
  occurredAt: Date;
  createdAt: Date;
}

// COD Types
export interface CODSettlement {
  id: string;
  orderId: string;
  tenantId: string;
  courierId: string;
  amount: number;
  status: CODStatus;
  settledAt?: Date;
  trackingId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum CODStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SETTLED = 'SETTLED',
  DISPUTED = 'DISPUTED',
}

// SMS Types
export interface SMSLog {
  id: string;
  tenantId: string;
  orderId?: string;
  phone: string;
  message: string;
  provider: string;
  status: SMSStatus;
  errorMessage?: string;
  sentAt?: Date;
  createdAt: Date;
}

export enum SMSStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
  DELIVERED = 'DELIVERED',
}

// Webhook Types
export interface WebhookLog {
  id: string;
  provider: string;
  payload: Record<string, any>;
  signature?: string;
  status: 'SUCCESS' | 'FAILED';
  errorMessage?: string;
  processedAt: Date;
  createdAt: Date;
}

// Subscription Types
export interface Subscription {
  id: string;
  tenantId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  price: number;
  billingCycle: BillingCycle;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  paymentMethod?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum SubscriptionStatus {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  PAST_DUE = 'PAST_DUE',
  CANCELLED = 'CANCELLED',
}

export enum BillingCycle {
  MONTHLY = 'MONTHLY',
  YEARLY = 'YEARLY',
}

// Team Types
export interface TeamMember {
  id: string;
  tenantId: string;
  userId: string;
  role: TeamRole;
  permissions: Permission[];
  invitedBy: string;
  joinedAt?: Date;
  createdAt: Date;
}

export enum TeamRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  VIEWER = 'VIEWER',
}

export enum Permission {
  VIEW_ORDERS = 'VIEW_ORDERS',
  CREATE_ORDERS = 'CREATE_ORDERS',
  EDIT_ORDERS = 'EDIT_ORDERS',
  DELETE_ORDERS = 'DELETE_ORDERS',
  VIEW_TRACKING = 'VIEW_TRACKING',
  MANAGE_TEAM = 'MANAGE_TEAM',
  VIEW_BILLING = 'VIEW_BILLING',
  MANAGE_SETTINGS = 'MANAGE_SETTINGS',
}

// Analytics Types
export interface DashboardAnalytics {
  totalOrders: number;
  deliveredOrders: number;
  pendingOrders: number;
  codPending: number;
  codCollected: number;
  deliverySuccessRate: number;
  returnRate: number;
  courierPerformance: CourierPerformance[];
}

export interface CourierPerformance {
  courierId: string;
  courierName: string;
  totalParcels: number;
  delivered: number;
  returned: number;
  successRate: number;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: PaginationMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Notification Types
export interface Notification {
  id: string;
  tenantId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: Date;
}

export enum NotificationType {
  ORDER_CREATED = 'ORDER_CREATED',
  ORDER_UPDATED = 'ORDER_UPDATED',
  TRACKING_UPDATE = 'TRACKING_UPDATE',
  COD_SETTLED = 'COD_SETTLED',
  COURIER_WEBHOOK = 'COURIER_WEBHOOK',
  SYSTEM = 'SYSTEM',
}
