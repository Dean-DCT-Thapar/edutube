'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import frontendApi from '@/utils/frontendApiClient';
import toast from 'react-hot-toast';
import AdminLayout from '../../component/AdminLayout';
import UserTable from '../../component/UserTable';
import UserModal from '../../component/UserModal';
import BulkImportModal from '../../component/BulkImportModal';
import ConfirmDialog from '../../component/ConfirmDialog';
import {
    AddRounded,
    SearchRounded,
    FilterListRounded,
    UploadFileRounded
} from '@mui/icons-material';

const UsersPage = () => {
    const router = useRouter();
    // ?user=<id> (from the admin search): the table shows that person only.
    const personId = useSearchParams().get('user');
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({});
    const [filters, setFilters] = useState({
        page: 1,
        limit: 10,
        role: 'all',
        search: ''
    });
    const [searchInput, setSearchInput] = useState('');
    const [showUserModal, setShowUserModal] = useState(false);
    const [showBulkImportModal, setShowBulkImportModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deletingUser, setDeletingUser] = useState(null);
    const latestFetch = useRef(0);

    const fetchPerson = async () => {
        try {
            return { users: [await frontendApi.get(`/api/admin/users/${encodeURIComponent(personId)}`)] };
        } catch (error) {
            if (error?.status === 404) return { users: [] }; // Deleted since.
            throw error;
        }
    };

    const fetchUsers = async () => {
        // Only the last request counts: a slow full list must not replace the person asked for after it.
        const request = ++latestFetch.current;
        try {
            setLoading(true);
            const params = new URLSearchParams();
            
            Object.entries(filters).forEach(([key, value]) => {
                if (value && value !== 'all') {
                    params.append(key, value);
                }
            });

            const data = personId ? await fetchPerson() : await frontendApi.get(`/api/admin/users?${params}`);
            if (request !== latestFetch.current) return;

            setUsers(data?.users ?? []);
            setPagination(data?.pagination ?? {});
        } catch (error) {
            if (request !== latestFetch.current) return;
            const message = error?.message || 'Failed to fetch users';
            toast.error(message);
        } finally {
            if (request === latestFetch.current) setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [filters, personId]);

    const showList = () => {
        if (personId) router.replace('/admin-dashboard/users');
    };
    // After adding or deleting someone; leaving ?user= fetches the list by itself.
    const refreshList = () => (personId ? showList() : fetchUsers());

    const handleCreateUser = async (userData) => {
        try {
            await frontendApi.post('/api/admin/users', userData);
            toast.success('User created successfully');
            setShowUserModal(false);
            refreshList();
        } catch (error) {
            const message = error?.message || 'Failed to create user';
            toast.error(message);
        }
    };

    // Returns the import summary so the modal can render the per-row breakdown.
    const handleBulkImport = async (payload) => {
        try {
            const data = await frontendApi.post('/api/admin/users/bulk-import', payload);
            const created = data?.summary?.created ?? 0;
            if (created > 0) {
                toast.success(`Imported ${created} student${created === 1 ? '' : 's'}`);
                refreshList();
            } else {
                toast('No new students to add \u2014 they all exist already');
            }
            return data;
        } catch (error) {
            const message = error?.message || 'Failed to import students';
            toast.error(message);
            throw error;
        }
    };

    const handleUpdateUser = async (userData) => {
        try {
            await frontendApi.put(`/api/admin/users/${editingUser.id}`, userData);
            toast.success('User updated successfully');
            setShowUserModal(false);
            setEditingUser(null);
            fetchUsers();
        } catch (error) {
            const message = error?.message || 'Failed to update user';
            toast.error(message);
        }
    };

    const handleDeleteUser = async () => {
        try {
            await frontendApi.delete(`/api/admin/users/${deletingUser.id}`);
            toast.success('User deleted successfully');
            setShowDeleteDialog(false);
            setDeletingUser(null);
            refreshList();
        } catch (error) {
            const message = error?.message || 'Failed to delete user';
            toast.error(message);
        }
    };

    const handleEdit = (user) => {
        setEditingUser(user);
        setShowUserModal(true);
    };

    const handleDelete = (user) => {
        setDeletingUser(user);
        setShowDeleteDialog(true);
    };

    const handlePageChange = (newPage) => {
        setFilters(prev => ({ ...prev, page: newPage }));
    };

    const handleSearch = (searchTerm) => {
        const normalizedSearch = (searchTerm || '').trim();
        setFilters(prev => ({ ...prev, search: normalizedSearch, page: 1 }));
        showList();
    };

    const handleRoleFilter = (role) => {
        setFilters(prev => ({ ...prev, role, page: 1 }));
        showList();
    };

    return (
        <AdminLayout title="User Management">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
                        <p className="mt-1 text-sm text-gray-600">
                            Manage user accounts and permissions
                        </p>
                    </div>
                    <div className="mt-4 sm:mt-0 flex items-center gap-3">
                        <button
                            onClick={() => setShowBulkImportModal(true)}
                            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                        >
                            <UploadFileRounded className="mr-2" />
                            Import Excel
                        </button>
                        <button
                            onClick={() => setShowUserModal(true)}
                            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                        >
                            <AddRounded className="mr-2" />
                            Add User
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                    <div className="flex flex-col sm:flex-row gap-4">
                        {/* Search */}
                        <div className="flex-1">
                            <div className="relative">
                                <SearchRounded className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by name or email..."
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            handleSearch(searchInput);
                                        }
                                    }}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => handleSearch(searchInput)}
                            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center"
                        >
                            <SearchRounded className="mr-1" />
                            Search
                        </button>

                        {/* Role Filter */}
                        <div className="sm:w-48">
                            <select
                                value={filters.role}
                                onChange={(e) => handleRoleFilter(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            >
                                <option value="all">All Roles</option>
                                <option value="student">Students</option>
                                <option value="teacher">Teachers</option>
                                <option value="admin">Admins</option>
                            </select>
                        </div>
                    </div>
                </div>

                {personId && (
                    <p className="text-sm text-gray-600">
                        Showing one person from the search.{' '}
                        <button type="button" onClick={showList} className="font-medium text-primary-600 hover:text-primary-900">
                            Back to the list
                        </button>
                    </p>
                )}

                {/* Users Table */}
                <UserTable
                    users={users}
                    loading={loading}
                    pagination={pagination}
                    onPageChange={handlePageChange}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />

                {/* User Modal */}
                {showUserModal && (
                    <UserModal
                        user={editingUser}
                        isOpen={showUserModal}
                        onClose={() => {
                            setShowUserModal(false);
                            setEditingUser(null);
                        }}
                        onSubmit={editingUser ? handleUpdateUser : handleCreateUser}
                    />
                )}

                {/* Bulk Import Modal */}
                {showBulkImportModal && (
                    <BulkImportModal
                        isOpen={showBulkImportModal}
                        onClose={() => setShowBulkImportModal(false)}
                        onImported={handleBulkImport}
                    />
                )}

                {/* Delete Confirmation Dialog */}
                {showDeleteDialog && (
                    <ConfirmDialog
                        isOpen={showDeleteDialog}
                        title="Delete User"
                        message={`Are you sure you want to delete ${deletingUser?.name}? This action cannot be undone and will remove all associated data.`}
                        confirmLabel="Delete"
                        cancelLabel="Cancel"
                        onConfirm={handleDeleteUser}
                        onCancel={() => {
                            setShowDeleteDialog(false);
                            setDeletingUser(null);
                        }}
                        type="danger"
                    />
                )}
            </div>
        </AdminLayout>
    );
};

export default UsersPage;
