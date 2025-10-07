const express = require("express");
const cors = require("cors");
const fs = require("fs-extra");
const path = require("path");

const app = express();
const PORT = 3001;
const DATA_DIR = path.join(__dirname, "data");

// Middleware
app.use(cors());
app.use(express.json());

// Zajistit existenci data složky
fs.ensureDirSync(DATA_DIR);

// Cesty k databázovým souborům
const FILES = {
  priceItems: path.join(DATA_DIR, "price-items.json"),
  quotes: path.join(DATA_DIR, "quotes.json"),
  customers: path.join(DATA_DIR, "customers.json"),
  settings: path.join(DATA_DIR, "settings.json"),
};

// Pomocné funkce
const readJsonFile = async (filePath, defaultValue = []) => {
  try {
    const exists = await fs.pathExists(filePath);
    if (!exists) {
      await fs.writeJson(filePath, defaultValue);
      return defaultValue;
    }
    return await fs.readJson(filePath);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error);
    return defaultValue;
  }
};

const writeJsonFile = async (filePath, data) => {
  try {
    await fs.writeJson(filePath, data, { spaces: 2 });
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error);
    throw error;
  }
};

// Price Items API
app.get("/api/price-items", async (req, res) => {
  try {
    const data = await readJsonFile(FILES.priceItems, []);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to read price items" });
  }
});

app.post("/api/price-items", async (req, res) => {
  try {
    await writeJsonFile(FILES.priceItems, req.body);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to save price items" });
  }
});

// Quotes API
app.get("/api/quotes", async (req, res) => {
  try {
    const data = await readJsonFile(FILES.quotes, []);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to read quotes" });
  }
});

app.post("/api/quotes", async (req, res) => {
  try {
    await writeJsonFile(FILES.quotes, req.body);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to save quotes" });
  }
});

// Customers API
app.get("/api/customers", async (req, res) => {
  try {
    const data = await readJsonFile(FILES.customers, []);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to read customers" });
  }
});

app.post("/api/customers", async (req, res) => {
  try {
    await writeJsonFile(FILES.customers, req.body);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to save customers" });
  }
});

// Settings API
app.get("/api/settings", async (req, res) => {
  try {
    const defaultSettings = {
      companyName: "",
      companyAddress: "",
      companyPhone: "",
      companyEmail: "",
    };
    const data = await readJsonFile(FILES.settings, defaultSettings);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to read settings" });
  }
});

app.post("/api/settings", async (req, res) => {
  try {
    await writeJsonFile(FILES.settings, req.body);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to save settings" });
  }
});

// Spuštění serveru
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Data directory: ${DATA_DIR}`);
});
