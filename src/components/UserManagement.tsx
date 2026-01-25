import { useState, useEffect } from 'react';
import { ArrowLeft, Search, UserCheck, UserX, Mail, Phone, Calendar, Shield, Trash2, Eye, MapPin, Home } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface UserManagementProps {
  onBack: () => void;
}

interface UserProfile {
  name: string;
  email: string;
  country: string;
  countryCode: string;
  dialCode: string;
  state: string;
  district: string;
  address: string;
  houseNumber: string;
  landmark: string;
  pincode: string;
  mobile: string;
}

interface User {
  id: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  createdAt: string;
  lastLogin: string;
  authMethod: string;
  profile?: UserProfile;
  lastUpdated?: string;
}

export function UserManagement({ onBack }: UserManagementProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserDetails, setShowUserDetails] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = () => {
    const storedUsers = JSON.parse(localStorage.getItem('users') || '[]');
    setUsers(storedUsers);
  };

  const handleDeleteUser = (userId: string) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      const updatedUsers = users.filter(u => u.id !== userId);
      localStorage.setItem('users', JSON.stringify(updatedUsers));
      setUsers(updatedUsers);

      // Log the activity
      const logs = JSON.parse(localStorage.getItem('adminLogs') || '[]');
      logs.push({
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        type: 'user_deleted',
        description: `Admin deleted user: ${users.find(u => u.id === userId)?.username}`,
        user: 'admin',
      });
      localStorage.setItem('adminLogs', JSON.stringify(logs));

      toast.success('User deleted successfully', {
        style: {
          background: '#00ff00',
          color: '#000',
          fontWeight: 'bold',
          border: 'none',
        },
      });
    }
  };

  const filteredUsers = users.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.phone && user.phone.includes(searchTerm))
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-8 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="bg-red-600 text-white p-3 rounded-lg hover:bg-red-700 transition-colors"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="font-orbitron text-3xl text-white">User Management</h1>
              <p className="text-gray-400 font-inter text-sm mt-1">
                Total Users: {users.length}
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-[#1a1a1a] rounded-xl p-6 mb-6 border border-cyan-600 shadow-[0_0_20px_rgba(0,255,255,0.2)]">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by username, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#333] text-white rounded-lg pl-12 pr-4 py-3 font-inter placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-600"
            />
          </div>
        </div>

        {/* Users Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.length === 0 ? (
            <div className="col-span-full bg-[#1a1a1a] rounded-xl p-12 text-center border border-gray-700">
              <UserX className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400 font-inter text-lg">
                {searchTerm ? 'No users found matching your search' : 'No users registered yet'}
              </p>
            </div>
          ) : (
            filteredUsers.map((user) => (
              <div
                key={user.id}
                className="bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] rounded-xl p-6 border border-cyan-600/30 shadow-[0_0_15px_rgba(0,255,255,0.1)] hover:shadow-[0_0_25px_rgba(0,255,255,0.3)] transition-all duration-300 group"
              >
                {/* User Avatar */}
                <div className="flex items-start justify-between mb-4">
                  <div className="bg-gradient-to-br from-cyan-600 to-blue-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                    <UserCheck className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedUser(user);
                        setShowUserDetails(true);
                      }}
                      className="bg-blue-600/20 text-blue-400 p-2 rounded-lg hover:bg-blue-600/40 transition-colors"
                      title="View Details"
                    >
                      <Eye size={18} />
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      className="bg-red-600/20 text-red-400 p-2 rounded-lg hover:bg-red-600/40 transition-colors"
                      title="Delete User"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* User Info */}
                <h3 className="font-orbitron text-xl text-white mb-3 truncate">
                  {user.username}
                </h3>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-gray-300">
                    <Mail className="w-4 h-4 text-cyan-400" />
                    <span className="font-inter text-sm truncate">{user.email}</span>
                  </div>

                  {user.phone && (
                    <div className="flex items-center gap-2 text-gray-300">
                      <Phone className="w-4 h-4 text-green-400" />
                      <span className="font-inter text-sm">{user.phone}</span>
                    </div>
                  )}

                  {user.profile && (
                    <>
                      <div className="flex items-center gap-2 text-gray-300">
                        <MapPin className="w-4 h-4 text-orange-400" />
                        <span className="font-inter text-sm truncate">
                          {user.profile.district}, {user.profile.state}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-gray-300">
                        <Home className="w-4 h-4 text-blue-400" />
                        <span className="font-inter text-sm">
                          {user.profile.pincode}
                        </span>
                      </div>
                    </>
                  )}

                  <div className="flex items-center gap-2 text-gray-300">
                    <Calendar className="w-4 h-4 text-yellow-400" />
                    <span className="font-inter text-sm">
                      Joined: {new Date(user.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-300">
                    <Shield className="w-4 h-4 text-purple-400" />
                    <span className="font-inter text-sm capitalize">
                      Auth: {user.authMethod}
                    </span>
                  </div>
                </div>

                {/* Profile Status Badge */}
                {user.profile && (
                  <div className="mt-3">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-600/20 text-green-400 font-inter text-xs">
                      <UserCheck size={12} />
                      Profile Complete
                    </span>
                  </div>
                )}

                {/* Last Login */}
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <p className="text-gray-400 font-inter text-xs">
                    Last login: {new Date(user.lastLogin).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* User Details Modal */}
        {showUserDetails && selectedUser && (
          <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
            <div className="bg-[#1a1a1a] rounded-xl border border-cyan-600 shadow-[0_0_30px_rgba(0,255,255,0.3)] w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-700 sticky top-0 bg-[#1a1a1a] z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-orbitron text-2xl text-white">User Details</h2>
                    {selectedUser.profile && (
                      <p className="text-green-400 font-inter text-sm mt-1">✓ Profile Complete</p>
                    )}
                  </div>
                  <button
                    onClick={() => setShowUserDetails(false)}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {/* Registration Data Section */}
                <div className="mb-4">
                  <h3 className="text-cyan-400 font-orbitron text-lg mb-3">Registration Data</h3>
                  
                  <div className="space-y-3">
                    <div className="bg-[#2a2a2a] rounded-lg p-4">
                      <p className="text-gray-400 font-inter text-sm mb-1">User ID</p>
                      <p className="text-white font-rajdhani text-lg">{selectedUser.id}</p>
                    </div>

                    <div className="bg-[#2a2a2a] rounded-lg p-4">
                      <p className="text-gray-400 font-inter text-sm mb-1">Username</p>
                      <p className="text-white font-rajdhani text-lg">{selectedUser.username}</p>
                    </div>

                    <div className="bg-[#2a2a2a] rounded-lg p-4">
                      <p className="text-gray-400 font-inter text-sm mb-1">Email Address</p>
                      <p className="text-white font-rajdhani text-lg">{selectedUser.email}</p>
                    </div>

                    {selectedUser.phone && (
                      <div className="bg-[#2a2a2a] rounded-lg p-4">
                        <p className="text-gray-400 font-inter text-sm mb-1">Phone Number (from Signup)</p>
                        <p className="text-white font-rajdhani text-lg">{selectedUser.phone}</p>
                      </div>
                    )}

                    <div className="bg-[#2a2a2a] rounded-lg p-4">
                      <p className="text-gray-400 font-inter text-sm mb-1">Authentication Method</p>
                      <p className="text-white font-rajdhani text-lg capitalize">{selectedUser.authMethod}</p>
                    </div>

                    <div className="bg-[#2a2a2a] rounded-lg p-4">
                      <p className="text-gray-400 font-inter text-sm mb-1">Account Created</p>
                      <p className="text-white font-rajdhani text-lg">{formatDate(selectedUser.createdAt)}</p>
                    </div>

                    <div className="bg-[#2a2a2a] rounded-lg p-4">
                      <p className="text-gray-400 font-inter text-sm mb-1">Last Login</p>
                      <p className="text-white font-rajdhani text-lg">{formatDate(selectedUser.lastLogin)}</p>
                    </div>
                  </div>
                </div>

                {/* Profile Data Section */}
                {selectedUser.profile ? (
                  <div className="mb-4">
                    <h3 className="text-green-400 font-orbitron text-lg mb-3">Profile Data</h3>
                    
                    <div className="space-y-3">
                      <div className="bg-[#2a2a2a] rounded-lg p-4">
                        <p className="text-gray-400 font-inter text-sm mb-1">Full Name</p>
                        <p className="text-white font-rajdhani text-lg">{selectedUser.profile.name}</p>
                      </div>

                      <div className="bg-[#2a2a2a] rounded-lg p-4">
                        <p className="text-gray-400 font-inter text-sm mb-1">Country</p>
                        <p className="text-white font-rajdhani text-lg">{selectedUser.profile.country}</p>
                      </div>

                      <div className="bg-[#2a2a2a] rounded-lg p-4">
                        <p className="text-gray-400 font-inter text-sm mb-1">State</p>
                        <p className="text-white font-rajdhani text-lg">{selectedUser.profile.state}</p>
                      </div>

                      <div className="bg-[#2a2a2a] rounded-lg p-4">
                        <p className="text-gray-400 font-inter text-sm mb-1">District</p>
                        <p className="text-white font-rajdhani text-lg">{selectedUser.profile.district}</p>
                      </div>

                      <div className="bg-[#2a2a2a] rounded-lg p-4">
                        <p className="text-gray-400 font-inter text-sm mb-1">Pincode</p>
                        <p className="text-white font-rajdhani text-lg">{selectedUser.profile.pincode}</p>
                      </div>

                      <div className="bg-[#2a2a2a] rounded-lg p-4">
                        <p className="text-gray-400 font-inter text-sm mb-1">Address</p>
                        <p className="text-white font-rajdhani text-lg">{selectedUser.profile.address}</p>
                      </div>

                      {selectedUser.profile.houseNumber && (
                        <div className="bg-[#2a2a2a] rounded-lg p-4">
                          <p className="text-gray-400 font-inter text-sm mb-1">House Number</p>
                          <p className="text-white font-rajdhani text-lg">{selectedUser.profile.houseNumber}</p>
                        </div>
                      )}

                      {selectedUser.profile.landmark && (
                        <div className="bg-[#2a2a2a] rounded-lg p-4">
                          <p className="text-gray-400 font-inter text-sm mb-1">Landmark</p>
                          <p className="text-white font-rajdhani text-lg">{selectedUser.profile.landmark}</p>
                        </div>
                      )}

                      <div className="bg-[#2a2a2a] rounded-lg p-4">
                        <p className="text-gray-400 font-inter text-sm mb-1">Mobile (from Profile)</p>
                        <p className="text-white font-rajdhani text-lg">{selectedUser.profile.mobile}</p>
                      </div>

                      {selectedUser.lastUpdated && (
                        <div className="bg-[#2a2a2a] rounded-lg p-4">
                          <p className="text-gray-400 font-inter text-sm mb-1">Profile Last Updated</p>
                          <p className="text-white font-rajdhani text-lg">{formatDate(selectedUser.lastUpdated)}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mb-4">
                    <div className="bg-yellow-600/10 border border-yellow-600/30 rounded-lg p-4">
                      <p className="text-yellow-400 font-inter text-sm">
                        ⚠️ User has not completed their profile yet
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-gray-700 sticky bottom-0 bg-[#1a1a1a]">
                <button
                  onClick={() => setShowUserDetails(false)}
                  className="w-full bg-cyan-600 text-white py-3 rounded-lg font-rajdhani font-semibold hover:bg-cyan-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}