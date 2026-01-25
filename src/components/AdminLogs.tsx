import { useState, useEffect } from 'react';
import { Activity, Trash2, Download, Filter } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Log {
  action?: string;
  type?: string; // New logs use 'type' instead of 'action'
  data?: any;
  description?: string;
  timestamp: string;
  admin?: string;
  user?: string;
}

interface AdminLogsProps {
  onBack: () => void;
}

export function AdminLogs({ onBack }: AdminLogsProps) {
  const [logs, setLogs] = useState<Log[]>([]);
  const [filterAction, setFilterAction] = useState<string>('');

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = () => {
    try {
      const savedLogs = JSON.parse(localStorage.getItem('adminLogs') || '[]');
      // Sort by newest first
      savedLogs.sort((a: Log, b: Log) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setLogs(savedLogs);
    } catch (error) {
      console.error('Error loading logs:', error);
      setLogs([]);
    }
  };

  const clearLogs = () => {
    if (confirm('Are you sure you want to clear all logs? This action cannot be undone.')) {
      localStorage.setItem('adminLogs', '[]');
      setLogs([]);
      toast.success('All logs cleared', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
      });
    }
  };

  const exportLogs = () => {
    const dataStr = JSON.stringify(logs, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `admin-logs-${new Date().toISOString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast.success('Logs exported successfully', {
      style: {
        background: '#00ff00',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
    });
  };

  // Helper function to get action type from log
  const getLogAction = (log: Log): string => {
    return log.type || log.action || 'unknown';
  };

  const filteredLogs = filterAction
    ? logs.filter(log => getLogAction(log) === filterAction)
    : logs;

  const uniqueActions = Array.from(
    new Set(logs.map(log => getLogAction(log)).filter(action => action))
  );

  const getActionColor = (action: string) => {
    if (action.includes('created') || action.includes('added') || action.includes('signup')) return 'text-green-400';
    if (action.includes('updated') || action.includes('toggled') || action.includes('login')) return 'text-blue-400';
    if (action.includes('deleted') || action.includes('removed')) return 'text-red-400';
    return 'text-cyan-400';
  };

  const getLogDescription = (log: Log): string => {
    if (log.description) return log.description;
    if (log.data) return JSON.stringify(log.data);
    return 'No description available';
  };

  const getLogUser = (log: Log): string => {
    return log.user || log.admin || 'system';
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="font-orbitron text-3xl sm:text-4xl text-white mb-2 flex items-center gap-3">
              <Activity className="w-10 h-10 text-teal-500" />
              Activity Logs
            </h1>
            <p className="text-gray-400 font-inter">Track all administrative actions and changes</p>
          </div>
          <button
            onClick={onBack}
            className="bg-gray-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-700 active:scale-95"
          >
            Back to Dashboard
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-teal-900/30 border border-teal-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Total Logs</p>
            <p className="font-rajdhani text-3xl text-teal-400">{logs.length}</p>
          </div>
          <div className="bg-blue-900/30 border border-blue-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Actions Tracked</p>
            <p className="font-rajdhani text-3xl text-blue-400">{uniqueActions.length}</p>
          </div>
          <div className="bg-purple-900/30 border border-purple-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Last Activity</p>
            <p className="font-rajdhani text-lg text-purple-400">
              {logs.length > 0 ? new Date(logs[0].timestamp).toLocaleTimeString() : 'N/A'}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <button
            onClick={exportLogs}
            className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-blue-700 active:scale-95 flex items-center justify-center gap-2"
          >
            <Download className="w-5 h-5" />
            Export Logs
          </button>
          <button
            onClick={clearLogs}
            className="flex-1 bg-red-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-red-700 active:scale-95 flex items-center justify-center gap-2"
          >
            <Trash2 className="w-5 h-5" />
            Clear All Logs
          </button>
        </div>

        {/* Filter */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 mb-6 border border-cyan-400">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <label className="font-rajdhani text-lg text-white flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filter by Action:
            </label>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="flex-1 p-2 bg-[#333] text-white border border-cyan-400 rounded-lg focus:border-cyan-400 focus:outline-none transition-all font-inter"
            >
              <option value="">All Actions</option>
              {uniqueActions.map(action => (
                <option key={action} value={action}>{action.replace(/_/g, ' ').toUpperCase()}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Logs List */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-red-600">
          <h2 className="font-rajdhani text-2xl text-red-400 mb-4">
            Activity Logs ({filteredLogs.length})
          </h2>

          {filteredLogs.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="w-16 h-16 mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 font-inter text-lg">No logs found</p>
              <p className="text-gray-500 font-inter text-sm mt-2">Administrative actions will be tracked here</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredLogs.map((log, index) => (
                <div
                  key={index}
                  className="bg-[#222] rounded-lg p-4 border border-gray-700 hover:border-cyan-400 transition-all"
                >
                  <div className="flex flex-col sm:flex-row justify-between gap-2">
                    <div className="flex-1">
                      <p className={`font-rajdhani text-lg ${getActionColor(getLogAction(log))} mb-1`}>
                        {getLogAction(log).replace(/_/g, ' ').toUpperCase()}
                      </p>
                      <p className="text-gray-400 font-inter text-sm">
                        {getLogDescription(log)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-500 font-inter text-xs">
                        {new Date(log.timestamp).toLocaleDateString()}
                      </p>
                      <p className="text-gray-500 font-inter text-xs">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </p>
                      <p className="text-cyan-400 font-inter text-xs mt-1">
                        by {getLogUser(log)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}