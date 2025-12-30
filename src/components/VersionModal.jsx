import React, { useEffect } from "react";
import { X } from "lucide-react";

const VersionModal = ({ versionData, onClose }) => {

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[10000] bg-black/50">
      <div className="min-h-screen flex items-center justify-center px-4">
        <div
          className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-xl
                     max-h-[calc(100vh-120px)] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-xl font-bold">{versionData.version}</h2>
              <p className="text-sm text-gray-500">
                Released on {versionData.date}
              </p>
            </div>
            <button onClick={onClose}>
              <X className="h-5 w-5 text-gray-500 hover:text-gray-700" />
            </button>
          </div>

          {/* Changes */}
          <ul className="space-y-2 text-sm text-gray-700">
            {(versionData.changes || []).map((change, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="text-green-500">✔</span>
                <span>{change}</span>
              </li>
            ))}
          </ul>

          {/* Footer */}
          <div className="mt-6 text-right">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VersionModal;
