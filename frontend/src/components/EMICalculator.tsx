/**
 * EMI Calculator component
 */
import { useState, useEffect } from "react";
import { Calculator, TrendingUp, Calendar, Percent, DollarSign } from "lucide-react";
import Header from "./Header";
import { calculateEMI, getLoanProducts } from "../api-client";
import type { LoanProduct, LoanType, EMICalculationResult } from "../types";

function formatCurrency(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  } else if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

const LOAN_TYPES: LoanType[] = ["PERSONAL", "HOME", "AUTO", "SME"];

export default function EMICalculator() {
  const [products, setProducts] = useState<LoanProduct[]>([]);
  const [selectedType, setSelectedType] = useState<LoanType>("PERSONAL");
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(12);
  const [tenure, setTenure] = useState(36);
  const [result, setResult] = useState<EMICalculationResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getLoanProducts().then(setProducts).catch(console.error);
  }, []);

  useEffect(() => {
    const product = products.find((p) => p.loan_type === selectedType);
    if (product) {
      const avgRate = (product.min_interest_rate + product.max_interest_rate) / 2;
      setRate(avgRate);
      if (principal < product.min_amount) setPrincipal(product.min_amount);
      if (principal > product.max_amount) setPrincipal(product.max_amount);
      if (tenure < product.min_tenure_months) setTenure(product.min_tenure_months);
      if (tenure > product.max_tenure_months) setTenure(product.max_tenure_months);
    }
  }, [selectedType, products]);

  useEffect(() => {
    if (principal > 0 && rate > 0 && tenure > 0) {
      setLoading(true);
      calculateEMI(principal, rate, tenure)
        .then(setResult)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [principal, rate, tenure]);

  const selectedProduct = products.find((p) => p.loan_type === selectedType);

  return (
    <>
      <Header title="EMI Calculator" />
      <div className="page-content">
        <div className="grid grid-cols-2 gap-6">
          {/* Calculator Form */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title flex items-center gap-2">
                <Calculator size={20} />
                Calculate Your EMI
              </h3>
            </div>
            <div className="card-body">
              {/* Loan Type Selection */}
              <div className="form-group">
                <label className="form-label">Loan Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {LOAN_TYPES.map((type) => (
                    <button
                      key={type}
                      className={`btn ${selectedType === type ? "btn-primary" : "btn-secondary"}`}
                      onClick={() => setSelectedType(type)}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Principal Amount */}
              <div className="form-group">
                <label className="form-label">
                  Loan Amount
                  {selectedProduct && (
                    <span className="form-hint" style={{ display: "inline", marginLeft: "8px" }}>
                      ({formatCurrency(selectedProduct.min_amount)} -{" "}
                      {formatCurrency(selectedProduct.max_amount)})
                    </span>
                  )}
                </label>
                <input
                  type="range"
                  min={selectedProduct?.min_amount || 50000}
                  max={selectedProduct?.max_amount || 10000000}
                  step={10000}
                  value={principal}
                  onChange={(e) => setPrincipal(parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between mt-2">
                  <span className="text-sm text-gray-500">
                    {formatCurrency(selectedProduct?.min_amount || 50000)}
                  </span>
                  <span className="text-lg font-bold text-primary">
                    {formatCurrency(principal)}
                  </span>
                  <span className="text-sm text-gray-500">
                    {formatCurrency(selectedProduct?.max_amount || 10000000)}
                  </span>
                </div>
              </div>

              {/* Interest Rate */}
              <div className="form-group">
                <label className="form-label">
                  Interest Rate (% p.a.)
                  {selectedProduct && (
                    <span className="form-hint" style={{ display: "inline", marginLeft: "8px" }}>
                      ({selectedProduct.min_interest_rate}% - {selectedProduct.max_interest_rate}%)
                    </span>
                  )}
                </label>
                <input
                  type="range"
                  min={selectedProduct?.min_interest_rate || 5}
                  max={selectedProduct?.max_interest_rate || 25}
                  step={0.1}
                  value={rate}
                  onChange={(e) => setRate(parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between mt-2">
                  <span className="text-sm text-gray-500">
                    {selectedProduct?.min_interest_rate || 5}%
                  </span>
                  <span className="text-lg font-bold text-primary">{rate.toFixed(1)}%</span>
                  <span className="text-sm text-gray-500">
                    {selectedProduct?.max_interest_rate || 25}%
                  </span>
                </div>
              </div>

              {/* Tenure */}
              <div className="form-group">
                <label className="form-label">
                  Tenure (months)
                  {selectedProduct && (
                    <span className="form-hint" style={{ display: "inline", marginLeft: "8px" }}>
                      ({selectedProduct.min_tenure_months} - {selectedProduct.max_tenure_months})
                    </span>
                  )}
                </label>
                <input
                  type="range"
                  min={selectedProduct?.min_tenure_months || 12}
                  max={selectedProduct?.max_tenure_months || 360}
                  step={1}
                  value={tenure}
                  onChange={(e) => setTenure(parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between mt-2">
                  <span className="text-sm text-gray-500">
                    {selectedProduct?.min_tenure_months || 12} mo
                  </span>
                  <span className="text-lg font-bold text-primary">
                    {tenure} months ({Math.floor(tenure / 12)}y {tenure % 12}m)
                  </span>
                  <span className="text-sm text-gray-500">
                    {selectedProduct?.max_tenure_months || 360} mo
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div>
            {/* EMI Result */}
            <div className="card mb-6">
              <div className="card-header">
                <h3 className="card-title">EMI Breakdown</h3>
              </div>
              <div className="card-body">
                {loading ? (
                  <div className="text-center p-8">
                    <div className="loading-spinner" />
                  </div>
                ) : result ? (
                  <div>
                    <div className="text-center mb-6 p-6 rounded-xl" style={{ background: "var(--color-primary-50)" }}>
                      <div className="text-sm text-gray-600 mb-2">Monthly EMI</div>
                      <div className="text-4xl font-bold" style={{ color: "var(--color-primary-600)" }}>
                        {formatCurrency(Math.round(result.emi))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                        <div className="flex items-center gap-2 text-gray-500 mb-1">
                          <DollarSign size={16} />
                          <span className="text-sm">Principal</span>
                        </div>
                        <div className="text-xl font-bold">{formatCurrency(result.principal)}</div>
                      </div>
                      <div className="p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                        <div className="flex items-center gap-2 text-gray-500 mb-1">
                          <TrendingUp size={16} />
                          <span className="text-sm">Total Interest</span>
                        </div>
                        <div className="text-xl font-bold">{formatCurrency(Math.round(result.total_interest))}</div>
                      </div>
                      <div className="p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                        <div className="flex items-center gap-2 text-gray-500 mb-1">
                          <Calendar size={16} />
                          <span className="text-sm">Tenure</span>
                        </div>
                        <div className="text-xl font-bold">{result.tenure_months} months</div>
                      </div>
                      <div className="p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                        <div className="flex items-center gap-2 text-gray-500 mb-1">
                          <Percent size={16} />
                          <span className="text-sm">Interest Rate</span>
                        </div>
                        <div className="text-xl font-bold">{result.annual_rate}% p.a.</div>
                      </div>
                    </div>

                    <div className="mt-6 p-4 rounded-lg border" style={{ borderColor: "var(--color-gray-200)" }}>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Total Amount Payable</span>
                        <span className="text-2xl font-bold">
                          {formatCurrency(Math.round(result.total_amount))}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-500 p-8">
                    Adjust the sliders to calculate EMI
                  </div>
                )}
              </div>
            </div>

            {/* Product Info */}
            {selectedProduct && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">{selectedProduct.name}</h3>
                </div>
                <div className="card-body">
                  <div className="detail-grid">
                    <div className="detail-item">
                      <div className="detail-label">Processing Fee</div>
                      <div className="detail-value">{selectedProduct.processing_fee_percent}%</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Collateral Required</div>
                      <div className="detail-value">
                        {selectedProduct.requires_collateral ? "Yes" : "No"}
                      </div>
                    </div>
                  </div>
                  {selectedProduct.description && (
                    <p className="text-sm text-gray-600 mt-4">{selectedProduct.description}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Interest Comparison */}
        <div className="card mt-6">
          <div className="card-header">
            <h3 className="card-title">Interest Rate Comparison Across Products</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-4 gap-4">
              {products.map((product) => (
                <div
                  key={product.id}
                  className={`p-4 rounded-lg border cursor-pointer transition-all ${
                    selectedType === product.loan_type
                      ? "border-2"
                      : ""
                  }`}
                  style={{
                    borderColor: selectedType === product.loan_type
                      ? "var(--color-primary-500)"
                      : "var(--color-gray-200)",
                    background: selectedType === product.loan_type
                      ? "var(--color-primary-50)"
                      : "var(--color-gray-50)",
                  }}
                  onClick={() => setSelectedType(product.loan_type)}
                >
                  <div className="font-semibold mb-2">{product.loan_type}</div>
                  <div className="text-2xl font-bold" style={{ color: "var(--color-primary-600)" }}>
                    {product.min_interest_rate}% - {product.max_interest_rate}%
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {formatCurrency(product.min_amount)} - {formatCurrency(product.max_amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
