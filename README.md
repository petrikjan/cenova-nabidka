# Cenová nabídka - React aplikace

Jednoduchá React aplikace pro správu ceníku služeb a vytváření cenových nabídek s možností tisku ve formátu A4.

## Funkce aplikace

- **Správa ceníku**: Přidávání, úprava a mazání položek ceníku
- **Vytváření nabídek**: Výběr položek z ceníku nebo přidání vlastních položek
- **Generování HTML**: Automatické vytvoření nabídky ve formátu A4 pro tisk
- **Správa nabídek**: Přehled všech vytvořených nabídek s možností opětovného tisku

## Požadavky

- Node.js verze 20.19+ nebo 22.12+
- npm nebo yarn

## Instalace a spuštění

1. Instalace závislostí:

```bash
npm install
```

2. Spuštění vývojového serveru:

```bash
npm run dev
```

3. Sestavení pro produkci:

```bash
npm run build
```

## Struktura aplikace

- **PriceList**: Správa položek ceníku
- **QuoteCreator**: Vytváření nových nabídek
- **QuoteList**: Přehled a správa vytvořených nabídek

## Ukládání dat

Aplikace používá localStorage pro ukládání nabídek. Data ceníku jsou prozatím uložena jako mock data v `src/data/mockData.ts`.

## Technologie

- React 18
- TypeScript
- Vite
- React Router
- CSS3 (responzivní design)

## Poznámka k tisku

Aplikace generuje HTML výstup optimalizovaný pro tisk na formát A4. Po vytvoření nabídky se automaticky otevře nové okno s náhledem pro tisk.
