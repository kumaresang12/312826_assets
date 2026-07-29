/**
 * Loan Products page
 */
import { useState, useEffect } from "react";
import { CreditCard, Home, Car, Briefcase } from "lucide-react";
import Header from "./Header";
import { getLoanProducts } from "../api-client";
import type { LoanProduct, LoanType } from "../types";

function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getProductIcon(type: LoanType) {
  const icons: Record<LoanType, React.ReactNode> = {
    PERSONAL: <CreditCard size={24} />,
    HOME: <Home size={24} />,
    AUTO: <Car size={24} />,
    SME: <Briefcase size={24} />,
  };
  return icons[type] || <CreditCard size={24} />;
}

function getProductColor(type: LoanType): string {
  const colors: Record<LoanType, string> = {
    PERSONAL: "var(--color-primary-500)",
    HOME: "var(--color-success-500)",
    AUTO: "var(--color-warning-500)",
    SME: "#7c3aed",
  };
  return colors[type] || "var(--color-primary-500)";
}

export default function Products() {
  const [products, setProducts] = useState<LoanProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    setLoading(true);
    try {
      const data = await getLoanProducts();
      setProducts(data);
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <>
        <Header title="Loan Products" />
        <div className="page-content"><div className="p-6 text-center"><div className="loading-spinner" /></div></div>
      </>
    );
  }

  return (
    <>
      <Header title="Loan Products" />
      <div className="page-content">
        <div className="grid grid-cols-2 gap-6">
          {products.map((product) => (
            <div key={product.id} className="card">
              <div className="card-header">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center"
                    style={{ background: `${getProductColor(product.loan_type)}20`, color: getProductColor(product.loan_type) }}
                  >
                    {getProductIcon(product.loan_type)}
                  </div>
                  <div>
                    <h3 className="card-title">{product.name}</h3>
                    <span className="text-sm text-gray-500">{product.loan_type}</span>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <p className="text-gray-600 mb-4">{product.description}</p>
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Amount Range</div>
                    <div className="detail-value">{formatCurrency(product.min_amount)} - {formatCurrency(product.max_amount)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Tenure</div>
                    <div className="detail-value">{product.min_tenure_months} - {product.max_tenure_months} months</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Interest Rate</div>
                    <div className="detail-value">{product.min_interest_rate}% - {product.max_interest_rate}% p.a.</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Processing Fee</div>
                    <div className="detail-value">{product.processing_fee_percent}%</div>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <span className={`badge ${product.requires_collateral ? "status-pending" : "status-approved"}`}>
                    {product.requires_collateral ? "Collateral Required" : "No Collateral"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
