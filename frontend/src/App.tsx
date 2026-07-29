/**
 * Main App component with routing
 */
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import ApplicationsTable from "./components/ApplicationsTable";
import ApplicationForm from "./components/ApplicationForm";
import ApplicationDetail from "./components/ApplicationDetail";
import CustomerList from "./components/CustomerList";
import CustomerDetail from "./components/CustomerDetail";
import ActiveLoans from "./components/ActiveLoans";
import PaymentManagement from "./components/PaymentManagement";
import EMICalculator from "./components/EMICalculator";
import Reports from "./components/Reports";
import "./App.css";

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          {/* Dashboard */}
          <Route path="/" element={<Dashboard />} />

          {/* Loan Applications */}
          <Route path="/applications" element={<ApplicationsTable />} />
          <Route path="/applications/new" element={<ApplicationForm />} />
          <Route path="/applications/:id" element={<ApplicationDetail />} />

          {/* Customers */}
          <Route path="/customers" element={<CustomerList />} />
          <Route path="/customers/:id" element={<CustomerDetail />} />

          {/* Loans */}
          <Route path="/loans" element={<ActiveLoans />} />

          {/* Payments */}
          <Route path="/payments" element={<PaymentManagement />} />

          {/* Tools */}
          <Route path="/calculator" element={<EMICalculator />} />
          <Route path="/reports" element={<Reports />} />

          {/* Risk Assessment - redirect to applications for now */}
          <Route path="/risk" element={<Navigate to="/applications?status=RISK_ASSESSMENT_PENDING" replace />} />

          {/* Approvals - redirect to applications */}
          <Route path="/approvals" element={<Navigate to="/applications?status=APPROVAL_PENDING" replace />} />

          {/* Products - placeholder */}
          <Route
            path="/products"
            element={
              <div className="page-content">
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Loan Products</h3>
                  </div>
                  <div className="card-body">
                    <p className="text-gray-500">
                      Loan products are configured by the system administrator. View product details in the EMI Calculator.
                    </p>
                    <a href="/calculator" className="btn btn-primary mt-4">
                      Go to EMI Calculator
                    </a>
                  </div>
                </div>
              </div>
            }
          />

          {/* Settings - placeholder */}
          <Route
            path="/settings"
            element={
              <div className="page-content">
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Settings</h3>
                  </div>
                  <div className="card-body">
                    <p className="text-gray-500">
                      System settings are available to administrators only.
                    </p>
                  </div>
                </div>
              </div>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
