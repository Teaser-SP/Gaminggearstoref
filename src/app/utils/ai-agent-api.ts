// AI Agent API utility for admin panel
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

const API_BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-0103b0b9`;

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${publicAnonKey}`,
};

export interface PendingProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  description: string;
  images: string[];
  imageUrl: string;
  stock: number;
  available: boolean;
  features?: string[];
  specifications?: { [key: string]: string };
  warranty?: string;
  source: string;
  sourceUrl?: string;
  confidence: number;
  discoveredAt: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  count?: number;
  sources?: string[];
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

/**
 * Trigger AI Agent to discover new products
 */
export async function triggerProductDiscovery(): Promise<{
  success: boolean;
  discovered: number;
  queued: number;
  duplicates: number;
  sources: string[];
  message: string;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/discover`, {
      method: 'POST',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to trigger discovery: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error triggering AI product discovery:', error);
    throw error;
  }
}

/**
 * Get all pending products awaiting approval
 */
export async function getPendingProducts(): Promise<PendingProduct[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/pending-products`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error || response.statusText || 'Unknown error';
      console.error('Server error response:', errorData);
      throw new Error(`Failed to fetch pending products: ${errorMessage}`);
    }

    const data = await response.json();
    return data.pendingProducts || [];
  } catch (error) {
    console.error('Error fetching pending products:', error);
    throw error;
  }
}

/**
 * Approve a pending product
 */
export async function approveProduct(id: string, adminNotes?: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/approve/${id}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ adminNotes }),
    });

    if (!response.ok) {
      throw new Error(`Failed to approve product: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error approving product:', error);
    throw error;
  }
}

/**
 * Reject a pending product
 */
export async function rejectProduct(id: string, adminNotes?: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/reject/${id}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ adminNotes }),
    });

    if (!response.ok) {
      throw new Error(`Failed to reject product: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error rejecting product:', error);
    throw error;
  }
}

/**
 * Get all admin notifications
 */
export async function getNotifications(): Promise<{
  notifications: Notification[];
  unreadCount: number;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/notifications`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch notifications: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      notifications: data.notifications || [],
      unreadCount: data.unreadCount || 0,
    };
  } catch (error) {
    console.error('Error fetching notifications:', error);
    throw error;
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(id: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/notifications/${id}/read`, {
      method: 'POST',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to mark notification as read: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
}

/**
 * COUPON MANAGEMENT APIs
 */

export interface PendingCoupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  description: string;
  minPurchase?: number;
  maxDiscount?: number;
  expiryDate: string;
  usageLimit?: number;
  applicableCategories?: string[];
  applicableBrands?: string[];
  couponType?: 'calendar' | 'brand' | 'spending-threshold' | 'festive' | 'new-customer' | 'category';
  activeDays?: string[];
  startDate?: string;
  reason: string;
  profitMargin?: string;
  confidence: number;
  discoveredAt: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
}

export async function triggerCouponDiscovery(): Promise<{
  success: boolean;
  discovered: number;
  queued: number;
  duplicates: number;
  message: string;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/discover-coupons`, {
      method: 'POST',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to trigger coupon discovery: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error triggering AI coupon discovery:', error);
    throw error;
  }
}

export async function getPendingCoupons(): Promise<PendingCoupon[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/pending-coupons`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error || response.statusText || 'Unknown error';
      console.error('Server error response:', errorData);
      throw new Error(`Failed to fetch pending coupons: ${errorMessage}`);
    }

    const data = await response.json();
    return data.pendingCoupons || [];
  } catch (error) {
    console.error('Error fetching pending coupons:', error);
    throw error;
  }
}

export async function approveCoupon(id: string, adminNotes?: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/approve-coupon/${id}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ adminNotes }),
    });

    if (!response.ok) {
      throw new Error(`Failed to approve coupon: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error approving coupon:', error);
    throw error;
  }
}

export async function rejectCoupon(id: string, adminNotes?: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-agent/reject-coupon/${id}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ adminNotes }),
    });

    if (!response.ok) {
      throw new Error(`Failed to reject coupon: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error rejecting coupon:', error);
    throw error;
  }
}
