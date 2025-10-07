import { useState, useEffect } from "react";
import { settingsAPI } from "../api/database";
import type { ExtendedCompanySettings } from "../types";

const Settings = () => {
  const [settings, setSettings] = useState<ExtendedCompanySettings>({
    name: "",
    address: "",
    phone: "",
    email: "",
    ico: "",
    dic: "",
  });

  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedSettings = await settingsAPI.get();
        // Mapovat z CompanySettings na ExtendedCompanySettings
        setSettings({
          name: savedSettings.companyName || "",
          address: savedSettings.companyAddress || "",
          phone: savedSettings.companyPhone || "",
          email: savedSettings.companyEmail || "",
          ico: "",
          dic: "",
        });
      } catch (error) {
        console.error("Error loading settings:", error);
      }
    };

    loadSettings();
  }, []);

  const handleSave = async () => {
    try {
      // Mapovat z ExtendedCompanySettings na CompanySettings
      const companySettings = {
        companyName: settings.name,
        companyAddress: settings.address,
        companyPhone: settings.phone,
        companyEmail: settings.email,
      };
      await settingsAPI.save(companySettings);
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Chyba při ukládání nastavení");
    }
  };
  const handleReset = () => {
    const emptySettings: ExtendedCompanySettings = {
      name: "",
      address: "",
      phone: "",
      email: "",
      ico: "",
      dic: "",
    };
    setSettings(emptySettings);
    localStorage.removeItem("companySettings");
    alert("Nastavení bylo resetováno!");
  };

  return (
    <div className="settings">
      <div className="settings-header">
        <h2>Nastavení firmy</h2>
        <div className="settings-actions">
          {!isEditing ? (
            <button
              className="btn btn-primary"
              onClick={() => setIsEditing(true)}
            >
              Upravit
            </button>
          ) : (
            <>
              <button className="btn btn-success" onClick={handleSave}>
                Uložit
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setIsEditing(false)}
              >
                Zrušit
              </button>
            </>
          )}
          <button className="btn btn-danger" onClick={handleReset}>
            Resetovat
          </button>
        </div>
      </div>

      <div className="settings-form">
        <div className="form-section">
          <h3>Základní údaje</h3>
          <div className="form-row">
            <div className="form-field">
              <label>Název firmy *</label>
              <input
                type="text"
                value={settings.name}
                onChange={(e) =>
                  setSettings({ ...settings, name: e.target.value })
                }
                disabled={!isEditing}
                placeholder="Název vaší firmy"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label>Adresa</label>
              <textarea
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
                disabled={!isEditing}
                placeholder="Úplná adresa firmy"
                rows={3}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label>Telefon</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) =>
                  setSettings({ ...settings, phone: e.target.value })
                }
                disabled={!isEditing}
                placeholder="+420 123 456 789"
              />
            </div>
            <div className="form-field">
              <label>E-mail</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) =>
                  setSettings({ ...settings, email: e.target.value })
                }
                disabled={!isEditing}
                placeholder="info@firma.cz"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label>IČO</label>
              <input
                type="text"
                value={settings.ico}
                onChange={(e) =>
                  setSettings({ ...settings, ico: e.target.value })
                }
                disabled={!isEditing}
                placeholder="12345678"
              />
            </div>
            <div className="form-field">
              <label>DIČ</label>
              <input
                type="text"
                value={settings.dic}
                onChange={(e) =>
                  setSettings({ ...settings, dic: e.target.value })
                }
                disabled={!isEditing}
                placeholder="CZ12345678"
              />
            </div>
          </div>
        </div>

        {settings.name && (
          <div className="settings-preview">
            <h3>Náhled hlavičky</h3>
            <div className="company-header-preview">
              <h2>{settings.name}</h2>
              {settings.address && <p>{settings.address}</p>}
              <div className="contact-info">
                {settings.phone && <span>Tel: {settings.phone}</span>}
                {settings.email && <span>E-mail: {settings.email}</span>}
              </div>
              <div className="business-info">
                {settings.ico && <span>IČO: {settings.ico}</span>}
                {settings.dic && <span>DIČ: {settings.dic}</span>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
