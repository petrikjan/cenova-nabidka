import type { PriceItem } from '../types';

// Inicializační data pro databázi - budou použita pouze jednou při první inicializaci
export const initialPriceItems: PriceItem[] = [
    {
        id: '1',
        name: 'Webové stránky - základní',
        description: 'Responzivní webové stránky s až 5 stránkami',
        price: 15000,
        category: 'Webové služby',
        unit: 'ks'
    },
    {
        id: '2',
        name: 'E-shop - malý',
        description: 'E-shop s až 50 produkty, platební brána',
        price: 45000,
        category: 'E-commerce',
        unit: 'ks'
    },
    {
        id: '3',
        name: 'Mobilní aplikace - iOS/Android',
        description: 'Nativní mobilní aplikace pro iOS a Android',
        price: 120000,
        category: 'Mobilní aplikace',
        unit: 'ks'
    },
    {
        id: '4',
        name: 'Konzultace',
        description: 'Technická konzultace a poradenství',
        price: 1500,
        category: 'Služby',
        unit: 'hod'
    },
    {
        id: '5',
        name: 'Údržba a podpora',
        description: 'Měsíční údržba a technická podpora',
        price: 2500,
        category: 'Služby',
        unit: 'měsíc'
    }
];