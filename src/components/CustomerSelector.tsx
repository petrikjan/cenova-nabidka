import { useState, useEffect } from "react";
import type { Customer } from "../types";
import { customersAPI } from "../api/database";

interface CustomerSelectorProps {
  onSelectCustomer: (customer: Customer) => void;
  selectedCustomerName: string;
}

const CustomerSelector = ({
  onSelectCustomer,
  selectedCustomerName,
}: CustomerSelectorProps) => {
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const customers = await customersAPI.getAll();
        setCustomers(customers);
      } catch (error) {
        console.error("Error loading customers:", error);
        setCustomers([]);
      }
    };

    loadCustomers();
  }, []);

  const handleCustomerSelect = (customerId: string) => {
    const customer = customers.find((c) => c.id === customerId);
    if (customer) {
      onSelectCustomer(customer);
    }
  };

  return (
    <div className="customer-selector">
      <select
        value={customers.find((c) => c.name === selectedCustomerName)?.id || ""}
        onChange={(e) => handleCustomerSelect(e.target.value)}
        aria-label="Výběr zákazníka"
        title="Výběr zákazníka"
      >
        <option value="">
          {" "}
          Zákazník: Petr Mohelník Adresa: Čeladná 2 Telefon: 123 E-mail:
          vdasv@vdsa.cz IČO zákazníka: (prázdné) DIČ zákazníka: (prázdné)
          zákazníka
        </option>
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.name}
          </option>
        ))}
      </select>

      {selectedCustomerName && (
        <div className="selected-customer-info">
          <strong>{selectedCustomerName}</strong>
          {(() => {
            const customer = customers.find(
              (c) => c.name === selectedCustomerName
            );
            if (!customer) return null;

            return (
              <div className="customer-details">
                {customer.address && (
                  <p>
                    <i className="fas fa-map-marker-alt"></i> {customer.address}
                  </p>
                )}
                {customer.phone && (
                  <p>
                    <i className="fas fa-phone"></i> {customer.phone}
                  </p>
                )}
                {customer.email && (
                  <p>
                    <i className="fas fa-envelope"></i> {customer.email}
                  </p>
                )}
                {customer.ico && (
                  <p>
                    <i className="fas fa-building"></i> IČO: {customer.ico}
                  </p>
                )}
                {customer.dic && (
                  <p>
                    <i className="fas fa-certificate"></i> DIČ: {customer.dic}
                  </p>
                )}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default CustomerSelector;
