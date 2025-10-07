export interface PriceItem {
    id: string;
    name: string;
    description?: string;
    price: number;
    category: string;
    unit: string;
}

export interface QuoteItem {
    priceItemId?: string;
    customName?: string;
    description?: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

export interface Quote {
    id: string;
    title: string;
    customerName: string;
    customerAddress?: string;
    items: QuoteItem[];
    totalAmount: number;
    createdAt: string;
    validUntil?: string;
}

export interface CompanySettings {
    companyName: string;
    companyAddress: string;
    companyPhone: string;
    companyEmail: string;
}

export interface ExtendedCompanySettings {
    name: string;
    address: string;
    phone: string;
    email: string;
    ico: string;
    dic: string;
}

export interface Customer {
    id: string;
    name: string;
    address: string;
    phone?: string;
    email?: string;
}