import {
  BrowserRouter as Router,
  Routes,
  Route,
  NavLink,
} from "react-router-dom";
import PriceList from "./components/PriceList";
import QuoteCreator from "./components/QuoteCreator";
import QuoteEditor from "./components/QuoteEditor";
import QuoteList from "./components/QuoteList";
import CustomerList from "./components/CustomerList";
import Settings from "./components/Settings";
const logo = "/Logo-Kanos.png";
import "./App.css";

function App() {
  return (
    <Router>
      <div className="app">
        <nav className="nav">
          <div className="nav-brand">
            <img src={logo} alt="Kanos Logo" className="nav-logo" />
            {/* <h1>Kanos</h1> */}
          </div>
          <div className="nav-links">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-file-invoice"></i>
              <span>Nabídky</span>
            </NavLink>
            <NavLink
              to="/create-quote"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
              onClick={(e) => {
                // Kontrola při kliknutí na "Nová nabídka" během editace
                const isOnEditPage =
                  window.location.pathname.startsWith("/edit-quote");

                if (isOnEditPage) {
                  e.preventDefault();
                  const confirmed = window.confirm(
                    "Opravdu chcete zrušit editaci současné nabídky a vytvořit novou? Všechny neuložené změny budou ztraceny."
                  );
                  if (confirmed) {
                    localStorage.removeItem("editingQuote");
                    // Spustit vlastní event pro aktualizaci stavu
                    window.dispatchEvent(new Event("editingQuoteChanged"));
                    // Použít programmatickou navigaci
                    window.location.href = "/create-quote";
                  }
                }
              }}
            >
              <i className="fas fa-plus"></i>
              <span>Nová nabídka</span>
            </NavLink>
            <NavLink
              to="/price-list"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-list-ul"></i>
              <span>Ceník</span>
            </NavLink>
            <NavLink
              to="/customers"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-users"></i>
              <span>Zákazníci</span>
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <i className="fas fa-cog"></i>
              <span>Nastavení</span>
            </NavLink>
          </div>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<QuoteList />} />
            <Route path="/create-quote" element={<QuoteCreator />} />
            <Route path="/edit-quote/:id" element={<QuoteEditor />} />
            <Route path="/price-list" element={<PriceList />} />
            <Route path="/customers" element={<CustomerList />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
