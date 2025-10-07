import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import PriceList from "./components/PriceList";
import QuoteCreator from "./components/QuoteCreator";
import QuoteList from "./components/QuoteList";
import CustomerList from "./components/CustomerList";
import Settings from "./components/Settings";
import "./App.css";

function App() {
  return (
    <Router>
      <div className="app">
        <nav className="nav">
          <div className="nav-brand">
            <img src="/Logo-Kanos.png" alt="Kanos Logo" className="nav-logo" />
            {/* <h1>Správa ceníku a nabídek</h1> */}
          </div>
          <div className="nav-links">
            <Link to="/" className="nav-link">
              Ceník
            </Link>
            <Link to="/quotes" className="nav-link">
              Nabídky
            </Link>
            <Link to="/create-quote" className="nav-link">
              Nová nabídka
            </Link>
            <Link to="/customers" className="nav-link">
              Zákazníci
            </Link>
            <Link to="/settings" className="nav-link">
              Nastavení
            </Link>
          </div>
        </nav>

        <main className="main">
          <Routes>
            <Route path="/" element={<PriceList />} />
            <Route path="/quotes" element={<QuoteList />} />
            <Route path="/create-quote" element={<QuoteCreator />} />
            <Route path="/edit-quote/:id" element={<QuoteCreator />} />
            <Route path="/customers" element={<CustomerList />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
