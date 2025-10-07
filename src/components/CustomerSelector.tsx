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
        <option value="">Vyberte zákazníka</option>
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.name}
          </option>
        ))}
      </select>

      {selectedCustomerName && (
        <div className="selected-customer-info">
          <strong>{selectedCustomerName}</strong>
          {customers.find((c) => c.name === selectedCustomerName)?.address && (
            <p>
              {customers.find((c) => c.name === selectedCustomerName)?.address}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default CustomerSelector;
