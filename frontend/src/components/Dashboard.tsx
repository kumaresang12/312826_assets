import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BASE, getTenantMetrics, listTenants, createTenant } from "../api-client";
import type { TenantMetrics, TenantListItem, TenantStatus } from "../types";

function StatusBadge({ status }: { status: TenantStatus }) {
  const getStatusClass = () => {
    switch (status) {
      case "Active":
        return "active";
      case "Ready for activation":
        return "ready";
      case "Drafting":
        return "drafting";
      case "Provisioning":
        return "provisioning";
      case "Suspended":
      case "Provisioning failed":
        return "failed";
      default:
        return "";
    }
  };

  return (
    <span className="status-badge">
      <span className={`status-dot ${getStatusClass()}`} />
      {status}
    </span>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<TenantMetrics | null>(null);
  const [tenants, setTenants] = useState<TenantListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const pageSize = 10;

  useEffect(() => {
    loadData();
  }, [page, search]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [metricsData, tenantsData] = await Promise.all([
        getTenantMetrics(),
        listTenants({ page, page_size: pageSize, search: search || undefined }),
      ]);
      setMetrics(metricsData);
      setTenants(tenantsData.items);
      setTotal(tenantsData.total);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTenant = async () => {
    try {
      const tenant = await createTenant({
        tenant_name: "New Tenant",
        organization_name: "Organization",
      });
      navigate(`/tenants/${tenant.id}/profile`);
    } catch (error) {
      console.error("Failed to create tenant:", error);
    }
  };

  const handleManage = (tenantId: string) => {
    navigate(`/tenants/${tenantId}/profile`);
  };

  const totalPages = Math.ceil(total / pageSize);

  const renderPaginationNumbers = () => {
    const numbers: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        numbers.push(i);
      }
    } else {
      numbers.push(1);
      if (page > 3) numbers.push("...");
      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
        numbers.push(i);
      }
      if (page < totalPages - 2) numbers.push("...");
      numbers.push(totalPages);
    }
    return numbers;
  };

  return (
    <>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 className="page-header-title">Tenant Management Dashboard</h1>
          <p className="page-header-subtitle">
            Manage and provision client environments across all Reinvention towers
          </p>
        </div>
        <button className="btn btn-gradient" onClick={handleCreateTenant}>
          <img
            src={`${BASE}/icons/users-plus.svg`}
            alt=""
            width={20}
            height={20}
          />
          Create New Tenant
        </button>
      </div>

      {/* Metrics */}
      {metrics && (
        <div className="metrics-grid">
          <div className="metric-card highlighted">
            <div className="metric-value">{metrics.total}</div>
            <div className="metric-label">R.AI tenants</div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{metrics.active}</div>
            <div className="metric-label">
              <span className="metric-dot active" />
              Active
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{metrics.ready_for_activation}</div>
            <div className="metric-label">
              <span className="metric-dot ready" />
              Ready for activation
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{metrics.drafting}</div>
            <div className="metric-label">
              <span className="metric-dot drafting" />
              Drafting
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{metrics.provisioning}</div>
            <div className="metric-label">
              <span className="metric-dot provisioning" />
              Provisioning
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{metrics.suspended}</div>
            <div className="metric-label">
              <span className="metric-dot suspended" />
              Suspended
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="input-with-icon" style={{ marginBottom: "var(--spacing-4)" }}>
        <img
          src={`${BASE}/icons/search-lg-1.svg`}
          alt=""
          className="input-icon"
          width={20}
          height={20}
        />
        <input
          type="text"
          className="input"
          placeholder="Search tenants"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Tenant Name</th>
              <th>Organisation Name</th>
              <th>Owners</th>
              <th>
                Tenant Status
                <img
                  src={`${BASE}/icons/chevron-down.svg`}
                  alt=""
                  width={16}
                  height={16}
                  style={{ marginLeft: "4px", verticalAlign: "middle" }}
                />
              </th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: "40px" }}>
                  Loading...
                </td>
              </tr>
            ) : tenants.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: "40px" }}>
                  No tenants found
                </td>
              </tr>
            ) : (
              tenants.map((tenant) => (
                <tr key={tenant.id}>
                  <td>{tenant.tenant_name}</td>
                  <td>{tenant.organization_name || "-"}</td>
                  <td>{tenant.owners.join(", ") || "-"}</td>
                  <td>
                    <StatusBadge status={tenant.status} />
                  </td>
                  <td>
                    <button
                      className="btn btn-outline-accent"
                      onClick={() => handleManage(tenant.id)}
                    >
                      <img
                        src={`${BASE}/icons/settings-04.svg`}
                        alt=""
                        className="btn-icon"
                        width={14}
                        height={14}
                      />
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <img
                src={`${BASE}/icons/arrow-left.svg`}
                alt=""
                width={20}
                height={20}
              />
              Previous
            </button>

            <div className="pagination-numbers">
              {renderPaginationNumbers().map((num, idx) => (
                <button
                  key={idx}
                  className={`pagination-number ${num === page ? "active" : ""}`}
                  onClick={() => typeof num === "number" && setPage(num)}
                  disabled={typeof num !== "number"}
                >
                  {num}
                </button>
              ))}
            </div>

            <button
              className="pagination-btn"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
              <img
                src={`${BASE}/icons/arrow-right.svg`}
                alt=""
                width={20}
                height={20}
              />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
