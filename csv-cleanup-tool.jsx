import React, { useState, useCallback } from 'react';
import Papa from 'papaparse';
import { Upload, Download, Trash2, CheckCircle, AlertCircle } from 'lucide-react';

export default function CSVCleanupTool() {
  const [originalData, setOriginalData] = useState(null);
  const [cleanedData, setCleanedData] = useState(null);
  const [fileName, setFileName] = useState('');
  const [stats, setStats] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const cleanCSV = useCallback((data) => {
    const cleaned = [];
    let removedRows = 0;
    let trimmedCells = 0;
    let fixedHeaders = false;

    data.forEach((row, index) => {
      // Skip completely empty rows
      const hasData = Object.values(row).some(val => 
        val !== null && val !== undefined && String(val).trim() !== ''
      );
      
      if (!hasData) {
        removedRows++;
        return;
      }

      // Clean each cell
      const cleanedRow = {};
      Object.keys(row).forEach(key => {
        const originalValue = row[key];
        let cleanedValue = originalValue;
        
        if (typeof cleanedValue === 'string') {
          const trimmed = cleanedValue.trim();
          if (trimmed !== cleanedValue) trimmedCells++;
          cleanedValue = trimmed;
          
          // Remove multiple spaces
          cleanedValue = cleanedValue.replace(/\s+/g, ' ');
          
          // Fix common encoding issues
          cleanedValue = cleanedValue.replace(/â€™/g, "'")
                                     .replace(/â€œ/g, '"')
                                     .replace(/â€/g, '"');
        }
        
        // Clean header names (first row)
        let cleanedKey = key;
        if (index === 0) {
          const originalKey = key;
          cleanedKey = key.trim()
                         .replace(/\s+/g, '_')
                         .replace(/[^\w\s-]/g, '')
                         .toLowerCase();
          if (cleanedKey !== originalKey) fixedHeaders = true;
        }
        
        cleanedRow[cleanedKey] = cleanedValue;
      });

      cleaned.push(cleanedRow);
    });

    return {
      data: cleaned,
      stats: {
        removedRows,
        trimmedCells,
        fixedHeaders,
        originalRows: data.length,
        cleanedRows: cleaned.length
      }
    };
  }, []);

  const handleFile = useCallback((file) => {
    if (!file) return;
    
    setFileName(file.name);
    
    Papa.parse(file, {
      header: true,
      skipEmptyLines: false,
      complete: (results) => {
        setOriginalData(results.data);
        const { data, stats } = cleanCSV(results.data);
        setCleanedData(data);
        setStats(stats);
      },
      error: (error) => {
        alert('Error parsing CSV: ' + error.message);
      }
    });
  }, [cleanCSV]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'text/csv') {
      handleFile(file);
    }
  }, [handleFile]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const downloadClean = useCallback(() => {
    if (!cleanedData) return;
    
    const csv = Papa.unparse(cleanedData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.replace('.csv', '_cleaned.csv');
    a.click();
    URL.revokeObjectURL(url);
  }, [cleanedData, fileName]);

  const reset = useCallback(() => {
    setOriginalData(null);
    setCleanedData(null);
    setFileName('');
    setStats(null);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 p-8">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Outfit:wght@300;400;600;700&display=swap');
        
        * {
          font-family: 'Outfit', sans-serif;
        }
        
        .mono {
          font-family: 'Space Mono', monospace;
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.6;
          }
        }
        
        .animate-slideUp {
          animation: slideUp 0.5s ease-out forwards;
        }
        
        .animate-pulse-slow {
          animation: pulse 2s ease-in-out infinite;
        }
        
        .drag-active {
          background: linear-gradient(135deg, rgba(251, 146, 60, 0.1), rgba(239, 68, 68, 0.1));
          border-color: #f97316;
        }
        
        .table-container {
          background: rgba(255, 255, 255, 0.7);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(251, 146, 60, 0.2);
        }
        
        .stat-card {
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0.7));
          backdrop-filter: blur(10px);
          border: 1px solid rgba(251, 146, 60, 0.3);
          transition: all 0.3s ease;
        }
        
        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 30px rgba(251, 146, 60, 0.15);
        }
        
        .btn-primary {
          background: linear-gradient(135deg, #f97316, #ea580c);
          transition: all 0.3s ease;
        }
        
        .btn-primary:hover {
          background: linear-gradient(135deg, #ea580c, #c2410c);
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(249, 115, 22, 0.3);
        }
        
        .btn-secondary {
          background: rgba(255, 255, 255, 0.9);
          border: 2px solid #f97316;
          color: #f97316;
          transition: all 0.3s ease;
        }
        
        .btn-secondary:hover {
          background: #f97316;
          color: white;
          transform: translateY(-1px);
        }
      `}</style>

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 animate-slideUp">
          <h1 className="text-6xl font-bold mb-4 bg-gradient-to-r from-orange-600 via-red-600 to-orange-700 bg-clip-text text-transparent" style={{ fontWeight: 700 }}>
            CSV Cleanup
          </h1>
          <p className="text-xl text-gray-600 font-light">
            Drop your messy data. Get it clean.
          </p>
        </div>

        {!originalData ? (
          /* Upload Zone */
          <div 
            className={`border-4 border-dashed rounded-3xl p-16 text-center transition-all duration-300 animate-slideUp ${
              isDragging ? 'drag-active' : 'border-orange-300 bg-white/50 backdrop-blur-sm'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            style={{ animationDelay: '0.1s' }}
          >
            <Upload className="w-20 h-20 mx-auto mb-6 text-orange-500 animate-pulse-slow" />
            <h2 className="text-3xl font-semibold mb-4 text-gray-800">
              Drop CSV File Here
            </h2>
            <p className="text-gray-600 mb-8 text-lg">
              or click to browse
            </p>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => handleFile(e.target.files[0])}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="btn-primary text-white px-8 py-4 rounded-2xl cursor-pointer inline-block text-lg font-semibold"
            >
              Choose File
            </label>
          </div>
        ) : (
          /* Results */
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-slideUp">
              <div className="stat-card rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Trash2 className="w-6 h-6 text-red-500" />
                  <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Removed</p>
                </div>
                <p className="text-4xl font-bold text-gray-900 mono">{stats.removedRows}</p>
                <p className="text-sm text-gray-500 mt-1">empty rows</p>
              </div>

              <div className="stat-card rounded-2xl p-6" style={{ animationDelay: '0.1s' }}>
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle className="w-6 h-6 text-green-500" />
                  <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Trimmed</p>
                </div>
                <p className="text-4xl font-bold text-gray-900 mono">{stats.trimmedCells}</p>
                <p className="text-sm text-gray-500 mt-1">cells cleaned</p>
              </div>

              <div className="stat-card rounded-2xl p-6" style={{ animationDelay: '0.2s' }}>
                <div className="flex items-center gap-3 mb-2">
                  <AlertCircle className="w-6 h-6 text-orange-500" />
                  <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Headers</p>
                </div>
                <p className="text-4xl font-bold text-gray-900 mono">{stats.fixedHeaders ? 'Yes' : 'No'}</p>
                <p className="text-sm text-gray-500 mt-1">fixed format</p>
              </div>

              <div className="stat-card rounded-2xl p-6" style={{ animationDelay: '0.3s' }}>
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle className="w-6 h-6 text-blue-500" />
                  <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Result</p>
                </div>
                <p className="text-4xl font-bold text-gray-900 mono">{stats.cleanedRows}</p>
                <p className="text-sm text-gray-500 mt-1">clean rows</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 justify-center animate-slideUp" style={{ animationDelay: '0.4s' }}>
              <button
                onClick={downloadClean}
                className="btn-primary text-white px-8 py-4 rounded-2xl font-semibold text-lg flex items-center gap-3"
              >
                <Download className="w-5 h-5" />
                Download Clean CSV
              </button>
              <button
                onClick={reset}
                className="btn-secondary px-8 py-4 rounded-2xl font-semibold text-lg flex items-center gap-3"
              >
                <Upload className="w-5 h-5" />
                Upload New File
              </button>
            </div>

            {/* Data Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-slideUp" style={{ animationDelay: '0.5s' }}>
              {/* Original */}
              <div>
                <h3 className="text-2xl font-semibold mb-4 text-gray-800 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500"></span>
                  Original Data
                </h3>
                <div className="table-container rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-sm mono">
                      <thead className="bg-orange-100 sticky top-0">
                        <tr>
                          {originalData[0] && Object.keys(originalData[0]).map((key, i) => (
                            <th key={i} className="px-4 py-3 text-left font-bold text-gray-700 border-b-2 border-orange-300">
                              {key}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {originalData.slice(0, 10).map((row, i) => (
                          <tr key={i} className="border-b border-orange-100 hover:bg-orange-50/50 transition-colors">
                            {Object.values(row).map((val, j) => (
                              <td key={j} className="px-4 py-3 text-gray-700">
                                {String(val).substring(0, 50)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Cleaned */}
              <div>
                <h3 className="text-2xl font-semibold mb-4 text-gray-800 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-green-500"></span>
                  Cleaned Data
                </h3>
                <div className="table-container rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-sm mono">
                      <thead className="bg-green-100 sticky top-0">
                        <tr>
                          {cleanedData[0] && Object.keys(cleanedData[0]).map((key, i) => (
                            <th key={i} className="px-4 py-3 text-left font-bold text-gray-700 border-b-2 border-green-300">
                              {key}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {cleanedData.slice(0, 10).map((row, i) => (
                          <tr key={i} className="border-b border-green-100 hover:bg-green-50/50 transition-colors">
                            {Object.values(row).map((val, j) => (
                              <td key={j} className="px-4 py-3 text-gray-700">
                                {String(val).substring(0, 50)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-center text-gray-500 text-sm animate-slideUp mono" style={{ animationDelay: '0.6s' }}>
              Showing first 10 rows • {fileName}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
