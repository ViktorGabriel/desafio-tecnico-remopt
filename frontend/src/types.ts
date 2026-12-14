export interface Product {
  id: number;
  sku: string;
  name: string;
  priceCents: number;
  price: string;
  stock: number;
  available: boolean;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
}

export interface Order {
  id: number;
  createdAt: string;
  totalCents: number;
  items: OrderItem[];
}

export interface CartLine {
  productId: number;
  quantity: number;
}
