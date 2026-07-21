import { useState, useEffect } from "react";
import { BASE, listTowers, getTower } from "../api-client";
import type { Tower, TowerDetail, TowerStatus } from "../types";

function TowerStatusBadge({ status }: { status: TowerStatus }) {
  const getStatusClass = () => {
    switch (status) {
      case "Active":
        return "active";
      case "Deprecated":
        return "failed";
      case "Maintenance":
        return "provisioning";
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

export default function TowerRegistry() {
  const [towers, setTowers] = useState<Tower[]>([]);
  const [selectedTower, setSelectedTower] = useState<TowerDetail | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTowers();
  }, [search]);

  const loadTowers = async () => {
    setLoading(true);
    try {
      const data = await listTowers(search || undefined);
      setTowers(data);
      if (data.length > 0 && !selectedTower) {
        loadTowerDetail(data[0].id);
      }
    } catch (error) {
      console.error("Failed to load towers:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadTowerDetail = async (towerId: string) => {
    try {
      const detail = await getTower(towerId);
      setSelectedTower(detail);
    } catch (error) {
      console.error("Failed to load tower detail:", error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-header-title">Tower registry</h1>
        <p className="page-header-subtitle">
          All towers registered to this deployment.
        </p>
      </div>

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
          placeholder="Search towers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="tower-registry-layout">
        {/* Tower List */}
        <div className="tower-list">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Tower Name</th>
                  <th>Status</th>
                  <th>
                    Last updated
                    <img
                      src={`${BASE}/icons/chevron-down.svg`}
                      alt=""
                      width={16}
                      height={16}
                      style={{ marginLeft: "4px", verticalAlign: "middle" }}
                    />
                  </th>
                  <th>App v.</th>
                  <th>Schema v.</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "40px" }}>
                      Loading...
                    </td>
                  </tr>
                ) : towers.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "40px" }}>
                      No towers found
                    </td>
                  </tr>
                ) : (
                  towers.map((tower) => (
                    <tr
                      key={tower.id}
                      onClick={() => loadTowerDetail(tower.id)}
                      style={{
                        cursor: "pointer",
                        background: selectedTower?.id === tower.id ? "var(--color-surface)" : undefined,
                      }}
                    >
                      <td>{tower.name}</td>
                      <td>
                        <TowerStatusBadge status={tower.status} />
                      </td>
                      <td>{formatDate(tower.last_updated)}</td>
                      <td>{tower.current_app_version}</td>
                      <td>{tower.current_schema_version}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tower Detail */}
        {selectedTower && (
          <div className="tower-detail">
            <div className="tower-detail-header">
              <div className="tower-detail-name">{selectedTower.name}</div>
              <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                Identity
              </div>
            </div>

            <div className="tower-detail-row">
              <span className="tower-detail-label">Tower ID</span>
              <span className="tower-detail-value">{selectedTower.tower_key}</span>
            </div>
            <div className="tower-detail-row">
              <span className="tower-detail-label">Status</span>
              <TowerStatusBadge status={selectedTower.status} />
            </div>

            <div style={{ marginTop: "var(--spacing-4)", paddingTop: "var(--spacing-4)", borderTop: "1px solid var(--color-border)" }}>
              <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "var(--spacing-2)" }}>
                Current version
              </div>
              <div className="tower-detail-row">
                <span className="tower-detail-label">Schema version</span>
                <span className="tower-detail-value">{selectedTower.current_schema_version}</span>
              </div>
              <div className="tower-detail-row">
                <span className="tower-detail-label">App version</span>
                <span className="tower-detail-value">{selectedTower.current_app_version}</span>
              </div>
              <div className="tower-detail-row">
                <span className="tower-detail-label">Last updated</span>
                <span className="tower-detail-value">{formatDate(selectedTower.last_updated)}</span>
              </div>
              <div className="tower-detail-row">
                <span className="tower-detail-label">Configuration fields</span>
                <span className="tower-detail-value">{selectedTower.configuration_fields} fields</span>
              </div>
              <div className="tower-detail-row">
                <span className="tower-detail-label">Entitlement fields</span>
                <span className="tower-detail-value">{selectedTower.entitlement_fields} fields</span>
              </div>
            </div>

            {selectedTower.versions.length > 0 && (
              <>
                <div className="tower-versions-title">Version history</div>
                <table className="table" style={{ fontSize: "12px" }}>
                  <thead>
                    <tr>
                      <th>Version</th>
                      <th>Status</th>
                      <th>Registered</th>
                      <th>Tenants</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedTower.versions.map((version, idx) => (
                      <tr key={version.id}>
                        <td>{version.app_version}</td>
                        <td>
                          <TowerStatusBadge
                            status={idx === 0 ? "Active" : "Deprecated"}
                          />
                        </td>
                        <td>
                          {new Date(version.registered_at).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                          })}
                        </td>
                        <td>{version.tenant_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
