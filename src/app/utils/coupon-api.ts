// Coupon API utility
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

const API_BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-0103b0b9`;

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${publicAnonKey}`,
};

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  description: string;
  minPurchase?: number;
  maxDiscount?: number;
  expiryDate?: string;
  usageLimit?: number;
  usageCount?: number;
  active: boolean;
  applicableCategories?: string[];
  applicableBrands?: string[];
  activeDays?: string[];
  createdBy?: string;
  createdAt: string;
}

export async function getAllCoupons(): Promise<Coupon[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/coupons`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch coupons: ${response.statusText}`);
    }

    const data = await response.json();
    return data.coupons || [];
  } catch (error) {
    console.error('Error fetching coupons:', error);
    throw error;
  }
}

export async function createCoupon(couponData: Partial<Coupon>): Promise<Coupon> {
  try {
    const response = await fetch(`${API_BASE_URL}/coupons`, {
      method: 'POST',
      headers,
      body: JSON.stringify(couponData),
    });

    if (!response.ok) {
      throw new Error(`Failed to create coupon: ${response.statusText}`);
    }

    const data = await response.json();
    return data.coupon;
  } catch (error) {
    console.error('Error creating coupon:', error);
    throw error;
  }
}

export async function updateCoupon(id: string, couponData: Partial<Coupon>): Promise<Coupon> {
  try {
    const response = await fetch(`${API_BASE_URL}/coupons/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(couponData),
    });

    if (!response.ok) {
      throw new Error(`Failed to update coupon: ${response.statusText}`);
    }

    const data = await response.json();
    return data.coupon;
  } catch (error) {
    console.error('Error updating coupon:', error);
    throw error;
  }
}

export async function deleteCoupon(id: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/coupons/${id}`, {
      method: 'DELETE',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to delete coupon: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error deleting coupon:', error);
    throw error;
  }
}

export async function validateCoupon(code: string, cartTotal: number, cartItems: any[]): Promise<{
  valid: boolean;
  coupon?: {
    code: string;
    discountType: string;
    discountValue: number;
    discountAmount: number;
    description: string;
  };
  message?: string;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/coupons/validate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ code, cartTotal, cartItems }),
    });

    const data = await response.json();

    if (!response.ok) {
      return { valid: false, message: data.message || 'Invalid coupon' };
    }

    return data;
  } catch (error) {
    console.error('Error validating coupon:', error);
    return { valid: false, message: 'Error validating coupon' };
  }
}

export async function getSuggestedCoupons(cartTotal: number, cartItems: any[]): Promise<Coupon[]> {
  try {
    const allCoupons = await getAllCoupons();
    const now = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = days[now.getDay()];

    return allCoupons.filter(coupon => {
      // Must be active
      if (!coupon.active) return false;

      // Check expiry
      if (coupon.expiryDate && new Date(coupon.expiryDate) < now) return false;

      // Check usage limit
      if (coupon.usageLimit && coupon.usageCount && coupon.usageCount >= coupon.usageLimit) return false;

      // Check minimum purchase
      if (coupon.minPurchase && cartTotal < coupon.minPurchase) return false;

      // Check day restriction
      if (coupon.activeDays && coupon.activeDays.length > 0 && !coupon.activeDays.includes(today)) return false;

      return true;
    }).sort((a, b) => {
      // Sort by potential discount value (higher first)
      const discountA = a.discountType === 'percentage'
        ? Math.min((cartTotal * a.discountValue) / 100, a.maxDiscount || Infinity)
        : a.discountValue;
      const discountB = b.discountType === 'percentage'
        ? Math.min((cartTotal * b.discountValue) / 100, b.maxDiscount || Infinity)
        : b.discountValue;
      return discountB - discountA;
    });
  } catch (error) {
    console.error('Error getting suggested coupons:', error);
    return [];
  }
}
