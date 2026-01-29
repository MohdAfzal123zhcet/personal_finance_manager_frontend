import React, { useState, useEffect } from "react";
import { Clock } from "lucide-react";
import VersionModal from "./VersionModal";
import { versionAPI } from "../services/api";

const VersionDropdown = () => {
  const [open, setOpen] = useState(false);
  const [versions, setVersions] = useState([]);
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [loading, setLoading] = useState(false);

  // 🔥 Fetch versions from backend
  useEffect(() => {
    const fetchVersions = async () => {
      try {
        setLoading(true);
        const res = await versionAPI.getLatestVersions();

        const formatted = (res.data || []).map(v => {
          let parsedChanges = [];
          if (typeof v.changes === "string") {
            // Try to parse as JSON array if starts with [
            if (v.changes.trim().startsWith("[")) {
              try {
                parsedChanges = JSON.parse(v.changes);
              } catch (e) {
                parsedChanges = v.changes.split("\n").filter(line => line.trim());
              }
            } else {
              // Plain text - split by newlines
              parsedChanges = v.changes.split("\n").filter(line => line.trim());
            }
          } else if (Array.isArray(v.changes)) {
            parsedChanges = v.changes;
          }
          return { ...v, changes: parsedChanges };
        });

        setVersions(formatted);
      } catch (err) {
        console.error("Failed to fetch version history", err);
      } finally {
        setLoading(false);
      }
    };

    fetchVersions();
  }, []);

  const handleVersionClick = (v) => {
    setSelectedVersion({
      version: v.version,
      date: v.releaseDate,
      changes: v.changes || []
    });
    setOpen(false);
  };

  return (
    <div className="relative">
      {/* Icon Button */}
     <button
  onClick={() => setOpen(!open)}
  className="flex items-center gap-2 px-3 py-1.5
             rounded-lg bg-gray-100 hover:bg-gray-200
             text-xs font-semibold text-gray-700"
>
  <span className="bg-purple-600 text-white px-2 py-0.5 rounded">
    v1.3.0
  </span>
  <Clock className="h-4 w-4" />
</button>


      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-lg border z-50">
          <div className="px-3 py-2 text-xs text-gray-500 font-semibold">
            Latest Versions
          </div>

          {loading && (
            <div className="px-4 py-3 text-sm text-gray-400">
              Loading versions...
            </div>
          )}

          {!loading && versions.length === 0 && (
            <div className="px-4 py-3 text-sm text-gray-400">
              No versions available
            </div>
          )}

          {!loading &&
            versions.map((v) => (
              <button
                key={v.id}
                onClick={() => handleVersionClick(v)}
                className="w-full text-left px-4 py-2 hover:bg-purple-50 text-sm"
              >
                <div className="font-medium">{v.version}</div>
                <div className="text-xs text-gray-400">
                  {v.releaseDate}
                </div>
              </button>
            ))}
        </div>
      )}

      {/* Modal */}
      {selectedVersion && (
        <VersionModal
          versionData={selectedVersion}
          onClose={() => setSelectedVersion(null)}
        />
      )}
    </div>
  );
};

export default VersionDropdown;