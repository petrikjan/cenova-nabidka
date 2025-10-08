import type { PriceItem, Quote, Customer, ExtendedCompanySettings } from '../types';

const API_BASE = '/api';

// Databázové funkce pro cenové položky
export const priceItemsAPI = {
    getAll: async (): Promise<PriceItem[]> => {
        try {
            const response = await fetch(`${API_BASE}/price-items`);
            if (!response.ok) {
                throw new Error('Failed to fetch price items');
            }
            return await response.json();
        } catch (error) {
            console.error('Error fetching price items:', error);
            return [];
        }
    },

    save: async (items: PriceItem[]): Promise<void> => {
        try {
            await fetch(`${API_BASE}/price-items`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(items),
            });
        } catch (error) {
            console.error('Error saving price items:', error);
        }
    },

    add: async (item: Omit<PriceItem, 'id'>): Promise<PriceItem> => {
        const newItem: PriceItem = {
            ...item,
            id: Date.now().toString()
        };

        const currentItems = await priceItemsAPI.getAll();
        const updatedItems = [...currentItems, newItem];
        await priceItemsAPI.save(updatedItems);

        return newItem;
    },

    delete: async (id: string): Promise<void> => {
        const currentItems = await priceItemsAPI.getAll();
        const updatedItems = currentItems.filter(item => item.id !== id);
        await priceItemsAPI.save(updatedItems);
    },

    update: async (id: string, updatedItem: PriceItem): Promise<void> => {
        const currentItems = await priceItemsAPI.getAll();
        const updatedItems = currentItems.map(item =>
            item.id === id ? updatedItem : item
        );
        await priceItemsAPI.save(updatedItems);
    }
};

// Databázové funkce pro nabídky
export const quotesAPI = {
    getAll: async (): Promise<Quote[]> => {
        try {
            const response = await fetch(`${API_BASE}/quotes`);
            if (!response.ok) {
                throw new Error('Failed to fetch quotes');
            }
            return await response.json();
        } catch (error) {
            console.error('Error fetching quotes:', error);
            return [];
        }
    },

    save: async (quotes: Quote[]): Promise<void> => {
        try {
            await fetch(`${API_BASE}/quotes`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(quotes),
            });
        } catch (error) {
            console.error('Error saving quotes:', error);
        }
    },

    add: async (quote: Omit<Quote, 'id' | 'createdAt'>): Promise<Quote> => {
        const newQuote: Quote = {
            ...quote,
            id: Date.now().toString(),
            createdAt: new Date().toISOString()
        };

        const currentQuotes = await quotesAPI.getAll();
        const updatedQuotes = [...currentQuotes, newQuote];
        await quotesAPI.save(updatedQuotes);

        return newQuote;
    },

    update: async (id: string, quote: Omit<Quote, 'id' | 'createdAt'>): Promise<Quote> => {
        const currentQuotes = await quotesAPI.getAll();
        const existingQuote = currentQuotes.find(q => q.id === id);

        if (!existingQuote) {
            throw new Error('Quote not found');
        }

        const updatedQuote: Quote = {
            ...quote,
            id,
            createdAt: existingQuote.createdAt
        };

        const updatedQuotes = currentQuotes.map(q => q.id === id ? updatedQuote : q);
        await quotesAPI.save(updatedQuotes);

        return updatedQuote;
    },

    delete: async (id: string): Promise<void> => {
        const currentQuotes = await quotesAPI.getAll();
        const updatedQuotes = currentQuotes.filter(quote => quote.id !== id);
        await quotesAPI.save(updatedQuotes);
    },

    duplicate: async (id: string): Promise<Quote> => {
        const currentQuotes = await quotesAPI.getAll();
        const originalQuote = currentQuotes.find(q => q.id === id);

        if (!originalQuote) {
            throw new Error('Quote not found');
        }

        const duplicatedQuote: Quote = {
            ...originalQuote,
            id: Date.now().toString(),
            title: `Kopie - ${originalQuote.title}`,
            createdAt: new Date().toISOString()
        };

        const updatedQuotes = [...currentQuotes, duplicatedQuote];
        await quotesAPI.save(updatedQuotes);

        return duplicatedQuote;
    }
};

// Databázové funkce pro zákazníky
export const customersAPI = {
    getAll: async (): Promise<Customer[]> => {
        try {
            const response = await fetch(`${API_BASE}/customers`);
            if (!response.ok) {
                throw new Error('Failed to fetch customers');
            }
            return await response.json();
        } catch (error) {
            console.error('Error fetching customers:', error);
            return [];
        }
    },

    save: async (customers: Customer[]): Promise<void> => {
        try {
            await fetch(`${API_BASE}/customers`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(customers),
            });
        } catch (error) {
            console.error('Error saving customers:', error);
        }
    },

    add: async (customer: Omit<Customer, 'id'>): Promise<Customer> => {
        const newCustomer: Customer = {
            ...customer,
            id: Date.now().toString()
        };

        const currentCustomers = await customersAPI.getAll();
        const updatedCustomers = [...currentCustomers, newCustomer];
        await customersAPI.save(updatedCustomers);

        return newCustomer;
    },

    delete: async (id: string): Promise<void> => {
        const currentCustomers = await customersAPI.getAll();
        const updatedCustomers = currentCustomers.filter(customer => customer.id !== id);
        await customersAPI.save(updatedCustomers);
    },

    update: async (id: string, updatedCustomer: Omit<Customer, 'id'>): Promise<Customer> => {
        const currentCustomers = await customersAPI.getAll();
        const customerToUpdate = currentCustomers.find(customer => customer.id === id);

        if (!customerToUpdate) {
            throw new Error('Customer not found');
        }

        const updatedFullCustomer: Customer = {
            ...customerToUpdate,
            ...updatedCustomer
        };

        const updatedCustomers = currentCustomers.map(customer =>
            customer.id === id ? updatedFullCustomer : customer
        );

        await customersAPI.save(updatedCustomers);
        return updatedFullCustomer;
    }
};

// Nastavení společnosti
export const settingsAPI = {
    get: async (): Promise<ExtendedCompanySettings> => {
        try {
            const response = await fetch(`${API_BASE}/settings`);
            if (!response.ok) {
                throw new Error('Failed to fetch settings');
            }
            return await response.json();
        } catch (error) {
            console.error('Error fetching settings:', error);
            return {
                name: '',
                address: '',
                phone: '',
                email: '',
                ico: '',
                dic: ''
            };
        }
    },

    save: async (settings: ExtendedCompanySettings): Promise<void> => {
        try {
            await fetch(`${API_BASE}/settings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(settings),
            });
        } catch (error) {
            console.error('Error saving settings:', error);
        }
    }
};