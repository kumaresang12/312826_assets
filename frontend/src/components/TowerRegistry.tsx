import { useState, useEffect, useCallback } from "react";
import {
  listTowers,
  getTower,
  listTowerVersions,
} from "../api-client";
import type {
  TowerResponse,
  TowerDetailResponse,
  TowerVersionResponse,
  TowerStatus,
} from "../types";

// Icons
const SearchIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9" cy="9" r="7" />
    <path d="M14 14L18 18" strokeLinecap="round" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M4 6L8 10L12 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const statusLabels: Record<TowerStatus, string> = {
  active: "Active",
  deprecated: "Deprecated",
};

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const day = date.getDate();
  const month = date.toLocaleString("en-US", { month: "short" });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

function formatShortDate(dateString: string): string {
  const date = new Date(dateString);
  const day = date.getDate();
  const month = date.toLocaleString("en-US", { month: "short" });
  return `${day} ${month}`;
}

interface TowerDetailPanelProps {
  tower: TowerDetailResponse;
  versions: TowerVersionResponse[];
  loading: boolean;
}

function TowerDetailPanel({ tower, versions, loading }: TowerDetailPanelProps) {
  if (loading) {
    return (
      <div className="tower-detail-panel">
        <div className="tower-detail-loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="tower-detail-panel">
      <h2 className="tower-detail-title">{tower.name}</h2>

      {/* Identity Section */}
      <div className="tower-detail-section">
        <div className="tower-detail-section-header">
          <span className="tower-detail-section-title">Identity</span>
        </div>
        <div className="tower-detail-divider" />

        <div className="tower-detail-row">
          <span className="tower-detail-label">Tower ID</span>
          <span className="tower-detail-value">{tower.name}</span>
        </div>
        <div className="tower-detail-divider" />

        <div className="tower-detail-row">
          <span className="tower-detail-label">Status</span>
          <span className={`tower-registry-status-tag ${tower.status}`}>
            <span className={`tower-registry-status-dot ${tower.status}`} />
            <span className="tower-registry-status-text">{statusLabels[tower.status]}</span>
          </span>
        </div>
        <div className="tower-detail-divider" />

        <div className="tower-detail-row">
          <span className="tower-detail-label">Schema version</span>
          <span className="tower-detail-value">{tower.schema_version}</span>
        </div>
        <div className="tower-detail-divider" />
      </div>

      {/* Current Version Section */}
      <div className="tower-detail-section">
        <div className="tower-detail-section-header">
          <span className="tower-detail-section-title">Current version</span>
        </div>
        <div className="tower-detail-divider" />

        <div className="tower-detail-row">
          <span className="tower-detail-label">App version</span>
          <span className="tower-detail-value">{tower.current_version}</span>
        </div>
        <div className="tower-detail-divider" />

        <div className="tower-detail-row">
          <span className="tower-detail-label">Last updated</span>
          <span className="tower-detail-value">{formatDate(tower.updated_at)}</span>
        </div>
        <div className="tower-detail-divider" />

        <div className="tower-detail-row">
          <span className="tower-detail-label">Configuration fields</span>
          <span className="tower-detail-value">{tower.config_fields_count} fields</span>
        </div>
        <div className="tower-detail-divider" />

        <div className="tower-detail-row">
          <span className="tower-detail-label">Entitlement fields</span>
          <span className="tower-detail-value">{tower.entitlement_fields_count} fields</span>
        </div>
        <div className="tower-detail-divider" />
      </div>

      {/* Version History Section */}
      <div className="tower-detail-versions">
        <div className="tower-versions-header">
          <span className="tower-versions-col version">Version</span>
          <span className="tower-versions-col registered">Registered</span>
          <span className="tower-versions-col tenants">Tenants</span>
          <span className="tower-versions-col status">Status</span>
        </div>
        <div className="tower-detail-divider" />

        {versions.map((version) => (
          <div key={version.id} className="tower-versions-row">
            <span className="tower-versions-cell version">{version.version}</span>
            <span className="tower-versions-cell registered">
              {formatShortDate(version.registered_at)}
            </span>
            <span className="tower-versions-cell tenants">{version.tenant_count}</span>
            <span className="tower-versions-cell status">
              <span className={`tower-registry-status-tag ${version.status}`}>
                <span className={`tower-registry-status-dot ${version.status}`} />
                <span className="tower-registry-status-text">{statusLabels[version.status]}</span>
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TowerRegistry() {
  const [towers, setTowers] = useState<TowerResponse[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(null);
  const [selectedTowerDetail, setSelectedTowerDetail] = useState<TowerDetailResponse | null>(null);
  const [towerVersions, setTowerVersions] = useState<TowerVersionResponse[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchTowers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await listTowers({ search: search || undefined });
      setTowers(response);
      
      // Auto-select first tower if none selected
      if (response.length > 0 && !selectedTowerId) {
        setSelectedTowerId(response[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch towers:", error);
    } finally {
      setLoading(false);
    }
  }, [search, selectedTowerId]);

  const fetchTowerDetail = useCallback(async (towerId: string) => {
    try {
      setDetailLoading(true);
      const [detail, versions] = await Promise.all([
        getTower(towerId),
        listTowerVersions(towerId),
      ]);
      setSelectedTowerDetail(detail);
      setTowerVersions(versions);
    } catch (error) {
      console.error("Failed to fetch tower detail:", error);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTowers();
  }, [fetchTowers]);

  useEffect(() => {
    if (selectedTowerId) {
      fetchTowerDetail(selectedTowerId);
    }
  }, [selectedTowerId, fetchTowerDetail]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchTowers();
    }, 300);
    return () => clearTimeout(debounceTimer);
  }, [search, fetchTowers]);

  const handleTowerClick = (towerId: string) => {
    setSelectedTowerId(towerId);
  };

  return (
    <div className="tower-registry">
      {/* Page Header */}
      <div className="tower-registry-header">
        <h1 className="tower-registry-title">Tower registry</h1>
        <p className="tower-registry-subtitle">All towers registered to this deployment.</p>
      </div>

      {/* Search Input */}
      <div className="tower-registry-search">
        <div className="search-input-wrapper">
          <SearchIcon />
          <input
            type="text"
            className="search-input"
            placeholder="Search towers"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Content Area */}
      <div className="tower-registry-content">
        {/* Tower Table */}
        <div className="tower-registry-table-container">
          {loading ? (
            <div className="tower-registry-loading">Loading...</div>
          ) : towers.length === 0 ? (
            <div className="tower-registry-empty">
              <p>No towers found</p>
            </div>
          ) : (
            <>
              <div className="tower-registry-table-header">
                <span className="tower-col name">Tower Name</span>
                <span className="tower-col app-version">App v.</span>
                <span className="tower-col schema-version">Schema v.</span>
                <span className="tower-col status">
                  Status
                  <ChevronDownIcon />
                </span>
                <span className="tower-col updated">Last updated</span>
              </div>
              <div className="tower-registry-divider" />

              {towers.map((tower) => (
                <div
                  key={tower.id}
                  className={`tower-registry-row ${selectedTowerId === tower.id ? "selected" : ""}`}
                  onClick={() => handleTowerClick(tower.id)}
                >
                  <span className="tower-cell name">{tower.name}</span>
                  <span className="tower-cell app-version">{tower.current_version}</span>
                  <span className="tower-cell schema-version">{tower.schema_version}</span>
                  <span className="tower-cell status">
                    <span className={`tower-registry-status-tag ${tower.status}`}>
                      <span className={`tower-registry-status-dot ${tower.status}`} />
                      <span className="tower-registry-status-text">{statusLabels[tower.status]}</span>
                    </span>
                  </span>
                  <span className="tower-cell updated">{formatDate(tower.updated_at)}</span>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Detail Panel */}
        {selectedTowerDetail && (
          <TowerDetailPanel
            tower={selectedTowerDetail}
            versions={towerVersions}
            loading={detailLoading}
          />
        )}
      </div>
    </div>
  );
}
