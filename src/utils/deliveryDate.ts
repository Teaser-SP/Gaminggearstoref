// Utility function to calculate estimated delivery date
export function calculateDeliveryDate(orderDate: Date = new Date()): Date {
  // Add 5-7 business days for delivery
  const deliveryDays = 5 + Math.floor(Math.random() * 3); // Random between 5-7 days
  
  let deliveryDate = new Date(orderDate);
  let addedDays = 0;
  
  while (addedDays < deliveryDays) {
    deliveryDate.setDate(deliveryDate.getDate() + 1);
    
    // Skip weekends (Saturday = 6, Sunday = 0)
    const dayOfWeek = deliveryDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }
  
  return deliveryDate;
}

// Format delivery date for display
export function formatDeliveryDate(date: Date): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  };
  
  return date.toLocaleDateString('en-US', options);
}

// Get delivery date range (min and max)
export function getDeliveryDateRange(orderDate: Date = new Date()): { min: Date; max: Date } {
  let minDate = new Date(orderDate);
  let maxDate = new Date(orderDate);
  
  // Calculate minimum delivery date (5 business days)
  let addedDays = 0;
  while (addedDays < 5) {
    minDate.setDate(minDate.getDate() + 1);
    const dayOfWeek = minDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }
  
  // Calculate maximum delivery date (7 business days)
  addedDays = 0;
  while (addedDays < 7) {
    maxDate.setDate(maxDate.getDate() + 1);
    const dayOfWeek = maxDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }
  
  return { min: minDate, max: maxDate };
}

// Get a simple formatted date string for storage
export function getDeliveryDateString(date: Date): string {
  return date.toISOString();
}
